import { create } from 'zustand';

import type { ConfigPatch, ConfigSnapshot } from '../../shared/configuration';

import { Constants } from '../constants';

import type { AccountUUID } from '../types';

import i18n, { loadLanguageLocale } from '../i18n';
import { rendererLogWarn } from '../utils/core/logger';
import { DEFAULT_FILTERS_STATE, DEFAULT_SETTINGS_STATE } from './defaults';
import useFiltersStore from './useFiltersStore';
import useSettingsStore from './useSettingsStore';

const REQUEST_TIMEOUT_MS = 2000;
const ACCOUNT_FILTERS = 'gitify-filter-accounts';
const { accounts: _accounts, ...portableFilters } = DEFAULT_FILTERS_STATE;

interface ConfigurationStore {
  snapshot: ConfigSnapshot | null;
  hasValidConfig: boolean;
  accountFiltersReady: boolean;
  reload: () => Promise<void>;
  resetSettings: () => Promise<void>;
}

export const useConfigurationStore = create<ConfigurationStore>()(() => ({
  snapshot: null,
  hasValidConfig: false,
  accountFiltersReady: true,
  reload: async () => {},
  resetSettings: async () => {},
}));

// A conflicting write returns the validated document that won on disk.
function isValidConfigSnapshot(snapshot: ConfigSnapshot): boolean {
  return snapshot.error === null || snapshot.error === 'changed';
}

function readLocal(key: string): unknown {
  const data = localStorage.getItem(key);
  try {
    return data === null ? undefined : JSON.parse(data);
  } catch {
    return undefined;
  }
}

function readLegacy(key: string): Record<string, unknown> {
  const blob = readLocal(key);
  if (
    !blob ||
    typeof blob !== 'object' ||
    !('state' in blob) ||
    !blob.state ||
    typeof blob.state !== 'object'
  ) {
    return {};
  }

  const state = blob.state as Record<string, unknown>;
  if (key === Constants.STORAGE.SETTINGS && 'version' in blob && blob.version === 0) {
    if (state.useAlternateIdleIcon === true) {
      state.trayIconAppearance = 'light';
    } else if (state.useAlternateIdleIcon === false && !window.gitify.platform.isMacOS()) {
      state.trayIconAppearance = 'dark';
    }
  }
  return state;
}

// The defaults define the portable keys. Never serialize store actions, account
// identifiers, or extra fields that happened to be present in local storage.
function fields<T extends object>(defaults: T, source: object, previous: T = defaults): Partial<T> {
  const result: Partial<T> = {};
  for (const key of Object.keys(defaults) as Array<keyof T>) {
    const value = Object.hasOwn(source, key) ? (source as T)[key] : defaults[key];
    const before = previous[key];
    if (value === before || typeof value !== typeof defaults[key]) {
      continue;
    }
    if (Array.isArray(defaults[key])) {
      if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
        continue;
      }
      if (
        Array.isArray(before) &&
        value.length === before.length &&
        value.every((item, index) => item === before[index])
      ) {
        continue;
      }
    }
    result[key] = value;
  }
  return result;
}

function readLegacyPatch(): ConfigPatch {
  const settings = fields(DEFAULT_SETTINGS_STATE, readLegacy(Constants.STORAGE.SETTINGS));
  const filters = fields(portableFilters, readLegacy(Constants.STORAGE.FILTERS));
  return {
    ...(Object.keys(settings).length && { settings }),
    ...(Object.keys(filters).length && { filters }),
  };
}

function removeLegacy() {
  try {
    localStorage.removeItem(Constants.STORAGE.SETTINGS);
    localStorage.removeItem(Constants.STORAGE.FILTERS);
  } catch {
    // The configuration file already takes precedence on the next launch.
    rendererLogWarn('configuration', 'Unable to remove previous preferences');
  }
}

function saveAccounts(accounts: AccountUUID[]): boolean {
  try {
    localStorage.setItem(ACCOUNT_FILTERS, JSON.stringify(accounts));
    return true;
  } catch {
    rendererLogWarn('configuration', 'Unable to persist account filters');
    return false;
  }
}

/** Connect both stores once, before React mounts or native settings effects run. */
export function connectConfiguration(languageReady = Promise.resolve()) {
  const bridge = window.gitify.configuration;
  let initialized = false;
  function readMigration() {
    const patch = readLegacyPatch();
    const accounts = readLocal(ACCOUNT_FILTERS) ?? readLegacy(Constants.STORAGE.FILTERS).accounts;
    if (
      Array.isArray(accounts) &&
      accounts.every((item): item is AccountUUID => typeof item === 'string')
    ) {
      useFiltersStore.setState({ accounts });
    }
    useConfigurationStore.setState({ accountFiltersReady: true });
    return patch;
  }

  async function initialize() {
    let patch: ConfigPatch;
    try {
      patch = readMigration();
    } catch {
      // A refused storage read is not an empty profile. Retry once, then
      // leave both stores untouched until the user can reload.
      patch = readMigration();
    }
    const result = await bridge.initialize(patch);
    if (!disposed) {
      initialized = true;
      if (
        !result.error &&
        !result.preserveLegacy &&
        saveAccounts(useFiltersStore.getState().accounts)
      ) {
        removeLegacy();
      }
    }
    return result;
  }

  let disposed = false;
  let applying = false;
  let pending = 0;
  let sequence = 0;
  let latest: ConfigSnapshot | null = null;
  // The renderer can be several edits ahead of the last acknowledgement or
  // behind the file watcher. Track exactly which sparse values the user saw.
  let draft: ConfigPatch = {};

  function apply() {
    if (disposed || !latest || pending > 0) {
      return;
    }

    applying = true;
    try {
      const { config, language } = latest;
      draft = { settings: config.settings, filters: config.filters };
      const settings = fields(
        DEFAULT_SETTINGS_STATE,
        config.settings ?? {},
        useSettingsStore.getState(),
      );
      const filters = fields(portableFilters, config.filters ?? {}, useFiltersStore.getState());
      if (Object.keys(settings).length) {
        useSettingsStore.setState(settings);
      }
      if (Object.keys(filters).length) {
        useFiltersStore.setState(filters);
      }
      if (i18n.language !== language) {
        void i18n.changeLanguage(language);
      }
      // A revision orders replies, including errors. Only a valid read can
      // authorize startup effects. Later errors retain the last valid values.
      useConfigurationStore.setState({
        snapshot: latest,
        hasValidConfig:
          useConfigurationStore.getState().hasValidConfig || isValidConfigSnapshot(latest),
      });
    } finally {
      applying = false;
    }
  }

  function receive(snapshot: ConfigSnapshot) {
    if (!disposed && (!latest || snapshot.revision >= latest.revision)) {
      latest = snapshot;
      apply();
    }
  }

  // Send per-key changes immediately. Main serializes them. Wait for the last
  // acknowledgement before reconciling so an earlier reply cannot undo a later edit.
  async function request(call: () => Promise<ConfigSnapshot>) {
    if (disposed) {
      return;
    }

    pending++;
    const requestId = ++sequence;
    const startingRevision = latest?.revision;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        // The timeout releases startup. A late reply can still recover it,
        // provided no newer revision has superseded the response.
        call().then(receive),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('Configuration timed out')),
            REQUEST_TIMEOUT_MS,
          );
        }),
      ]);
    } catch {
      // A stale request failure must not lock a newer healthy configuration.
      if (requestId !== sequence || startingRevision !== latest?.revision) {
        return;
      }
      receive({
        config: {},
        revision: -1,
        path: '',
        language: loadLanguageLocale(),
        ...latest,
        readOnly: true,
        error: 'unavailable',
        newerSchema: undefined,
        detail: undefined,
      });
    } finally {
      clearTimeout(timer);
      pending--;
      apply();
    }
  }

  function save(section: keyof ConfigPatch, patch: object) {
    if (applying || Object.keys(patch).length === 0) {
      return;
    }
    if (latest?.readOnly) {
      apply();
      return;
    }
    const previous = Object.fromEntries(
      Object.entries(draft[section] ?? {}).filter(([key]) => Object.hasOwn(patch, key)),
    );
    draft = { ...draft, [section]: { ...draft[section], ...patch } };
    void request(() => bridge.update({ [section]: patch }, { [section]: previous }));
  }

  const unsubscribe = [bridge.onChange(receive)];
  useConfigurationStore.setState({
    snapshot: null,
    hasValidConfig: false,
    accountFiltersReady: false,
    reload: () => request(() => (initialized ? bridge.reload() : initialize())),
    resetSettings: () => request(() => bridge.resetSettings()),
  });

  const ready = Promise.all([languageReady, request(initialize)]).then(() => {
    if (disposed || !latest) {
      return;
    }
    // A concurrent language read can finish after a more recent file change.
    apply();
    unsubscribe.push(
      useSettingsStore.subscribe((next, prev) =>
        save('settings', fields(DEFAULT_SETTINGS_STATE, next, prev)),
      ),
      useFiltersStore.subscribe((next, prev) => {
        if (
          next.accounts !== prev.accounts &&
          useConfigurationStore.getState().accountFiltersReady
        ) {
          saveAccounts(next.accounts);
        }
        save('filters', fields(portableFilters, next, prev));
      }),
    );
  });

  function dispose({ reset = false } = {}) {
    disposed = true;
    for (const stop of unsubscribe) {
      stop();
    }
    if (reset) {
      saveAccounts([]);
      if (latest && !latest.preserveLegacy) {
        removeLegacy();
      }
    }
  }

  return { ready, dispose };
}
