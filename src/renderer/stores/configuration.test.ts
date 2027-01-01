import type { ConfigPatch, ConfigSnapshot } from '../../shared/configuration';

import { Constants } from '../constants';

import type { AccountUUID } from '../types';
import { DesignLanguage, Theme } from '../types';

import i18n from '../i18n';
import { connectConfiguration, useConfigurationStore } from './configuration';
import useFiltersStore from './useFiltersStore';
import useSettingsStore from './useSettingsStore';

function snapshot(revision: number, patch: ConfigPatch = {}): ConfigSnapshot {
  return {
    revision,
    config: { ...patch },
    language: patch.settings?.language ?? 'en',
    path: '/test/config.json',
    readOnly: false,
    error: null,
  };
}

function legacy(key: string, state: unknown, version = 0) {
  localStorage.setItem(key, JSON.stringify({ state, version }));
}

describe('renderer configuration', () => {
  let connection: ReturnType<typeof connectConfiguration>;
  const bridge = () => vi.mocked(window.gitify.configuration, true);
  const external = (value: ConfigSnapshot) => bridge().onChange.mock.calls[0][0](value);

  beforeEach(() => {
    localStorage.clear();
    bridge().initialize.mockImplementation(async (patch) => snapshot(1, patch));
  });

  afterEach(() => {
    connection?.dispose();
    localStorage.clear();
  });

  it('migrates only portable differences and keeps the selected accounts local', async () => {
    legacy(
      Constants.STORAGE.SETTINGS,
      {
        theme: Theme.DARK,
        openAtStartup: true,
        playSound: true,
        automaticUpdates: 'disabled',
        account: 'unrelated',
        updateSetting: 'bad',
      },
      1,
    );
    legacy(Constants.STORAGE.FILTERS, {
      accounts: ['local'],
      reasons: ['review_requested'],
      states: [],
      reset: 'bad',
    });
    connection = connectConfiguration();
    await connection.ready;
    expect(bridge().initialize).toHaveBeenCalledExactlyOnceWith({
      settings: { theme: Theme.DARK, automaticUpdates: 'disabled' },
      filters: { reasons: ['review_requested'] },
    });
    expect(useFiltersStore.getState().accounts).toEqual(['local']);
    expect(useFiltersStore.getState().reset).toBeTypeOf('function');
    expect(useSettingsStore.getState().updateSetting).toBeTypeOf('function');
    expect(localStorage.getItem(Constants.STORAGE.SETTINGS)).toBeNull();
    expect(localStorage.getItem(Constants.STORAGE.FILTERS)).toBeNull();
    expect(bridge().update).not.toHaveBeenCalled();

    useFiltersStore.getState().pruneAccounts([]);
    useFiltersStore.getState().updateFilter('accounts', 'else' as AccountUUID, true);
    expect(bridge().update).not.toHaveBeenCalled();
    connection.dispose();
    connection = connectConfiguration();
    await connection.ready;
    expect(bridge().initialize).toHaveBeenLastCalledWith({});
    expect(useFiltersStore.getState().accounts).toEqual(['else']);
  });

  it.each([
    [true, true, 'light'],
    [false, true, 'auto'],
    [true, false, 'light'],
    [false, false, 'dark'],
  ])('migrates alternate=%s on macOS=%s as %s', async (alternate, macOS, expected) => {
    vi.mocked(window.gitify.platform.isMacOS).mockReturnValue(macOS);
    legacy(Constants.STORAGE.SETTINGS, {
      useAlternateIdleIcon: alternate,
      theme: Theme.DARK_DIMMED,
      increaseContrast: true,
    });
    connection = connectConfiguration();
    await connection.ready;
    expect(useSettingsStore.getState()).toMatchObject({
      trayIconAppearance: expected,
      theme: Theme.DARK_DIMMED,
      increaseContrast: true,
      designLanguage: DesignLanguage.CLASSIC,
      automaticUpdates: 'default',
    });
    expect(useSettingsStore.getState()).not.toHaveProperty('useAlternateIdleIcon');
  });

  it.each(['enabled', 'disabled', 'default'] as const)(
    'hydrates automatic updates set to %s',
    async (automaticUpdates) => {
      bridge().initialize.mockResolvedValue(
        snapshot(1, { settings: { automaticUpdates, trayIconAppearance: 'dark' } }),
      );
      connection = connectConfiguration();
      await connection.ready;
      expect(useSettingsStore.getState()).toMatchObject({
        automaticUpdates,
        trayIconAppearance: 'dark',
      });
    },
  );

  it('enables startup effects when another writer creates a valid file during initialization', async () => {
    bridge().initialize.mockResolvedValueOnce({
      ...snapshot(1, { settings: { playSound: false } }),
      error: 'changed',
    });
    connection = connectConfiguration();
    await connection.ready;
    expect(useConfigurationStore.getState().hasValidConfig).toBe(true);
    expect(useSettingsStore.getState().playSound).toBe(false);
    expect(bridge().update).not.toHaveBeenCalled();
  });

  it('persists the inbox SSO warning preference across configuration connections', async () => {
    connection = connectConfiguration();
    await connection.ready;
    expect(useSettingsStore.getState().hideInboxSsoWarning).toBe(false);

    const patch = { settings: { hideInboxSsoWarning: true } };
    const saved = snapshot(2, patch);
    bridge().update.mockResolvedValueOnce(saved);
    useSettingsStore.getState().toggleSetting('hideInboxSsoWarning');
    expect(bridge().update).toHaveBeenCalledExactlyOnceWith(patch, { settings: {} });
    await vi.waitFor(() => expect(useConfigurationStore.getState().snapshot).toEqual(saved));

    connection.dispose();
    useSettingsStore.getState().reset();
    expect(useSettingsStore.getState().hideInboxSsoWarning).toBe(false);
    bridge().initialize.mockResolvedValueOnce(saved);
    connection = connectConfiguration();
    await connection.ready;
    expect(useSettingsStore.getState().hideInboxSsoWarning).toBe(true);
  });

  it('does not discard the legacy state when using a custom path or on a failed migration', async () => {
    legacy(Constants.STORAGE.SETTINGS, { playSound: false });
    legacy(Constants.STORAGE.FILTERS, { states: ['open'] });
    bridge().initialize.mockResolvedValueOnce({ ...snapshot(1), preserveLegacy: true });
    connection = connectConfiguration();
    await connection.ready;
    expect(useSettingsStore.getState().playSound).toBe(true);
    expect(localStorage.getItem(Constants.STORAGE.SETTINGS)).not.toBeNull();
    connection.dispose();
    bridge().initialize.mockResolvedValueOnce({ ...snapshot(1), error: 'write' });
    connection = connectConfiguration();
    await connection.ready;
    expect(useConfigurationStore.getState().hasValidConfig).toBe(false);
    expect(localStorage.getItem(Constants.STORAGE.SETTINGS)).not.toBeNull();
    expect(localStorage.getItem(Constants.STORAGE.FILTERS)).not.toBeNull();
  });

  it('retries transient storage failures before importing legacy settings', async () => {
    legacy(Constants.STORAGE.SETTINGS, { playSound: false });
    const read = localStorage.getItem.bind(localStorage);
    let fail = true;
    const spy = vi.spyOn(localStorage, 'getItem').mockImplementation((key) => {
      if (key === Constants.STORAGE.SETTINGS && fail) {
        fail = false;
        throw new Error('Storage unavailable');
      }
      return read(key);
    });
    try {
      connection = connectConfiguration();
      await connection.ready;
      expect(bridge().initialize).toHaveBeenCalledExactlyOnceWith({
        settings: { playSound: false },
      });
    } finally {
      spy.mockRestore();
    }
  });

  it('leaves legacy state unmodified when reads fail and retries initialization on reload', async () => {
    legacy(Constants.STORAGE.SETTINGS, { playSound: false });
    localStorage.setItem('gitify-filter-accounts', JSON.stringify(['A']));
    const spy = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });
    try {
      connection = connectConfiguration();
      await connection.ready;
      expect(bridge().initialize).not.toHaveBeenCalled();
      expect(useConfigurationStore.getState().snapshot?.error).toBe('unavailable');
    } finally {
      spy.mockRestore();
    }
    expect(localStorage.getItem(Constants.STORAGE.SETTINGS)).not.toBeNull();
    useFiltersStore.getState().updateFilter('accounts', 'B' as AccountUUID, true);
    expect(localStorage.getItem('gitify-filter-accounts')).toBe(JSON.stringify(['A']));
    await useConfigurationStore.getState().reload();
    expect(useFiltersStore.getState().accounts).toEqual(['A']);
    expect(bridge().initialize).toHaveBeenCalledExactlyOnceWith({ settings: { playSound: false } });
    expect(useSettingsStore.getState().playSound).toBe(false);
  });

  it('skips malformed legacy fields and does not send arbitrary data to main', async () => {
    localStorage.setItem(Constants.STORAGE.SETTINGS, '{');
    legacy(Constants.STORAGE.FILTERS, {
      accounts: [{ id: 'local' }],
      includeSearchTokens: [{ id: 'local' }],
      reasons: ['mention'],
      subjectTypes: 'Issue',
      states: [null],
    });
    connection = connectConfiguration();
    await connection.ready;
    expect(bridge().initialize).toHaveBeenCalledExactlyOnceWith({
      filters: { reasons: ['mention'] },
    });
    expect(useFiltersStore.getState().accounts).toEqual([]);
  });

  it('keeps the previous filters when local account storage fails', async () => {
    legacy(Constants.STORAGE.FILTERS, { accounts: ['mine'], reasons: ['mention'] });
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
      throw new Error('Storage unavailable');
    });
    try {
      connection = connectConfiguration();
      await connection.ready;
      expect(setItem).toHaveBeenCalledOnce();
      expect(useFiltersStore.getState().reasons).toEqual(['mention']);
      expect(localStorage.getItem(Constants.STORAGE.FILTERS)).not.toBeNull();
    } finally {
      setItem.mockRestore();
    }
  });

  it('applies complete external snapshots without echoing, pruning local accounts or keeping deleted fields', async () => {
    bridge().initialize.mockResolvedValue(
      snapshot(1, { settings: { playSound: false }, filters: { states: ['draft'] } }),
    );
    connection = connectConfiguration();
    await connection.ready;
    useFiltersStore.getState().updateFilter('accounts', 'mine' as AccountUUID, true);
    external(snapshot(2, { settings: { language: 'zh-Hans' }, filters: { reasons: ['mention'] } }));
    expect(i18n.language).toBe('zh-Hans');
    expect(useSettingsStore.getState().playSound).toBe(true);
    expect(useSettingsStore.getState()).not.toHaveProperty('language');
    expect(useFiltersStore.getState()).toMatchObject({
      accounts: ['mine'],
      states: [],
      reasons: ['mention'],
    });
    expect(bridge().update).not.toHaveBeenCalled();
  });

  it('sends only changed fields and ignores late replies while multiple edits are pending', async () => {
    connection = connectConfiguration();
    await connection.ready;
    const first = Promise.withResolvers<ConfigSnapshot>();
    const second = Promise.withResolvers<ConfigSnapshot>();
    bridge().update.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    useSettingsStore.getState().toggleSetting('playSound');
    useFiltersStore.getState().updateFilter('states', 'open', true);
    expect(bridge().update.mock.calls).toEqual([
      [{ settings: { playSound: false } }, { settings: {} }],
      [{ filters: { states: ['open'] } }, { filters: {} }],
    ]);
    second.resolve(snapshot(3, { settings: { playSound: false }, filters: { states: ['open'] } }));
    external(
      snapshot(4, {
        settings: { playSound: false, theme: Theme.DARK },
        filters: { states: ['open'] },
      }),
    );
    first.resolve(snapshot(2, { settings: { playSound: false } }));
    await vi.waitFor(() => expect(useSettingsStore.getState().theme).toBe(Theme.DARK));
    expect(useFiltersStore.getState().states).toEqual(['open']);
    expect(bridge().update).toHaveBeenCalledTimes(2);
  });

  it('sends the visible previous values for rapid edits while external updates are pending', async () => {
    bridge().initialize.mockResolvedValue(snapshot(1, { filters: { reasons: ['mention'] } }));
    connection = connectConfiguration();
    await connection.ready;
    const pending = Promise.withResolvers<ConfigSnapshot>();
    bridge().update.mockReturnValue(pending.promise);
    useSettingsStore.getState().toggleSetting('playSound');
    external(snapshot(2, { filters: { reasons: ['author'] } }));
    useFiltersStore.getState().updateFilter('reasons', 'assign', true);
    expect(bridge().update).toHaveBeenLastCalledWith(
      { filters: { reasons: ['mention', 'assign'] } },
      { filters: { reasons: ['mention'] } },
    );
    useFiltersStore.getState().updateFilter('reasons', 'assign', false);
    expect(bridge().update).toHaveBeenLastCalledWith(
      { filters: { reasons: ['mention'] } },
      { filters: { reasons: ['mention', 'assign'] } },
    );
    pending.resolve({ ...snapshot(3, { filters: { reasons: ['author'] } }), error: 'changed' });
    await vi.waitFor(() => expect(useFiltersStore.getState().reasons).toEqual(['author']));
  });

  it('ignores a timed-out edit after a subsequent write succeeds', async () => {
    vi.useFakeTimers();
    connection = connectConfiguration();
    await connection.ready;
    bridge()
      .update.mockReturnValueOnce(new Promise(() => {}))
      .mockResolvedValueOnce(snapshot(2, { settings: { theme: Theme.LIGHT } }));
    useSettingsStore.getState().toggleSetting('playSound');
    useSettingsStore.getState().updateSetting('theme', Theme.LIGHT);
    await vi.advanceTimersByTimeAsync(2000);
    expect(useConfigurationStore.getState().snapshot?.error).toBeNull();
    expect(useSettingsStore.getState()).toMatchObject({ theme: Theme.LIGHT, playSound: true });
  });

  it('restores the defaults on a settings reset and leaves the filters intact', async () => {
    const filters: ConfigPatch['filters'] = { states: ['open'] };
    bridge().initialize.mockResolvedValue(snapshot(1, { settings: { playSound: false }, filters }));
    connection = connectConfiguration();
    await connection.ready;
    expect(useSettingsStore.getState().playSound).toBe(false);
    bridge().resetSettings.mockResolvedValue(snapshot(2, { filters }));
    await useConfigurationStore.getState().resetSettings();
    expect(useSettingsStore.getState().playSound).toBe(true);
    expect(useFiltersStore.getState().states).toEqual(['open']);
    expect(bridge().update).not.toHaveBeenCalled();
  });

  it('clears stale schema advice when a reload fails and recovers on retry', async () => {
    connection = connectConfiguration();
    await connection.ready;
    external({
      ...snapshot(2),
      readOnly: true,
      newerSchema: true,
      error: 'invalid',
      detail: '/settings/theme',
    });
    bridge().reload.mockRejectedValueOnce(new Error('bridge unavailable'));
    await useConfigurationStore.getState().reload();
    const failed = useConfigurationStore.getState().snapshot;
    expect(failed).toMatchObject({ readOnly: true, error: 'unavailable' });
    expect(failed?.newerSchema).toBeUndefined();
    expect(failed?.detail).toBeUndefined();

    bridge().reload.mockResolvedValueOnce(snapshot(3));
    await useConfigurationStore.getState().reload();
    expect(useConfigurationStore.getState().snapshot).toEqual(snapshot(3));
  });

  it('recovers from a failed write with reload and protects a read-only file', async () => {
    connection = connectConfiguration();
    await connection.ready;
    bridge().update.mockRejectedValueOnce(new Error('bridge unavailable'));
    useSettingsStore.getState().toggleSetting('playSound');
    await vi.waitFor(() =>
      expect(useConfigurationStore.getState().snapshot?.error).toBe('unavailable'),
    );
    expect(useSettingsStore.getState().playSound).toBe(true);
    bridge().reload.mockResolvedValue({
      ...snapshot(2, { settings: { theme: Theme.LIGHT } }),
      readOnly: true,
    });
    await useConfigurationStore.getState().reload();
    useSettingsStore.getState().updateSetting('theme', Theme.DARK);
    expect(useSettingsStore.getState().theme).toBe(Theme.LIGHT);
    expect(bridge().update).toHaveBeenCalledTimes(1);
  });

  it('does not allow a stale initialization or reload response to replace a newer snapshot', async () => {
    const initial = Promise.withResolvers<ConfigSnapshot>();
    bridge().initialize.mockReturnValueOnce(initial.promise);
    connection = connectConfiguration();
    external(snapshot(2, { settings: { theme: Theme.DARK } }));
    initial.resolve(snapshot(1));
    await connection.ready;
    expect(useSettingsStore.getState().theme).toBe(Theme.DARK);
    bridge().reload.mockResolvedValue(snapshot(3));
    await useConfigurationStore.getState().reload();
    expect(useSettingsStore.getState().theme).toBe(Theme.SYSTEM);
    external(snapshot(2, { settings: { theme: Theme.DARK } }));
    expect(useSettingsStore.getState().theme).toBe(Theme.SYSTEM);
  });
});
