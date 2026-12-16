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
  reload: () => Promise<void>;
  reset: () => Promise<void>;
}

export const useConfigurationStore = create<ConfigurationStore>()(() => ({
  snapshot: null,
  reload: async () => {},
  reset: async () => {},
}));

function readLocal(key: string): unknown {
  try {
    const data = localStorage.getItem(key);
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
  const accounts = readLocal(ACCOUNT_FILTERS) ?? readLegacy(Constants.STORAGE.FILTERS).accounts;
  if (
    Array.isArray(accounts) &&
    accounts.every((item): item is AccountUUID => typeof item === 'string')
  ) {
    useFiltersStore.setState({ accounts });
  }

  let disposed = false;
  let applying = false;
  let pending = 0;
  let sequence = 0;
  let latest: ConfigSnapshot | null = null;

  function apply() {
    if (disposed || !latest || pending > 0) {
      return;
    }

    applying = true;
    try {
      const { config, language } = latest;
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
      useConfigurationStore.setState({ snapshot: latest });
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
      const response = await Promise.race([
        call(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('Configuration timed out')),
            REQUEST_TIMEOUT_MS,
          );
        }),
      ]);
      receive(response);
    } catch {
      // A stale request failure must not lock a newer healthy configuration.
      if (requestId !== sequence || startingRevision !== latest?.revision) {
        return;
      }
      receive({
        config: { version: 1 },
        revision: -1,
        path: '',
        language: loadLanguageLocale(),
        ...latest,
        readOnly: true,
        error: 'unavailable',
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
    void request(() => bridge.update({ [section]: patch }));
  }

  const unsubscribe = [bridge.onChange(receive)];
  useConfigurationStore.setState({
    snapshot: null,
    reload: () => request(() => bridge.reload()),
    reset: () => request(() => bridge.reset()),
  });

  const ready = Promise.all([
    languageReady,
    request(() => bridge.initialize(readLegacyPatch())),
  ]).then(() => {
    if (disposed || !latest) {
      return;
    }
    // A concurrent language read can finish after a more recent file change.
    apply();
    if (
      !latest.error &&
      !latest.preserveLegacy &&
      saveAccounts(useFiltersStore.getState().accounts)
    ) {
      removeLegacy();
    }
    unsubscribe.push(
      useSettingsStore.subscribe((next, prev) =>
        save('settings', fields(DEFAULT_SETTINGS_STATE, next, prev)),
      ),
      useFiltersStore.subscribe((next, prev) => {
        if (next.accounts !== prev.accounts) {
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
