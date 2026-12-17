import { mockGitHubCloudAccount } from '../__mocks__/account-mocks';

import type { AccountUUID, Percentage } from '../types';

import { getAccountUUID } from '../utils/auth/utils';
import * as comms from '../utils/system/comms';
import * as zoom from '../utils/ui/zoom';
import { useConfigurationStore } from './configuration';
import { initializeStoreSubscriptions } from './subscriptions';
import useAccountsStore from './useAccountsStore';
import useFiltersStore from './useFiltersStore';
import useSettingsStore from './useSettingsStore';

describe('renderer/stores/subscriptions.ts', () => {
  const setAutoLaunchSpy = vi.spyOn(comms, 'setAutoLaunch').mockImplementation(vi.fn());
  const setKeepWindowOnBlurSpy = vi.spyOn(comms, 'setKeepWindowOnBlur').mockImplementation(vi.fn());
  const setUpdatePreferencesSpy = vi
    .spyOn(comms, 'setUpdatePreferences')
    .mockImplementation(vi.fn());
  const setUseUnreadActiveIconSpy = vi
    .spyOn(comms, 'setUseUnreadActiveIcon')
    .mockImplementation(vi.fn());
  const setTrayIconAppearanceSpy = vi
    .spyOn(comms, 'setTrayIconAppearance')
    .mockImplementation(vi.fn());

  let cleanup: (() => void) | null = null;

  afterEach(() => {
    cleanup?.();
    cleanup = null;
    useConfigurationStore.setState({ snapshot: null });
    localStorage.clear();
  });

  it('applies startup values on initialization', () => {
    cleanup = initializeStoreSubscriptions();

    expect(setAutoLaunchSpy).not.toHaveBeenCalled();
    expect(setKeepWindowOnBlurSpy).toHaveBeenCalledWith(
      useSettingsStore.getState().keepWindowOnBlur,
    );
    expect(setUpdatePreferencesSpy).toHaveBeenCalledWith({
      automaticUpdates: 'default',
      showUpdateNotifications: useSettingsStore.getState().showUpdateNotifications,
    });
    expect(setUseUnreadActiveIconSpy).toHaveBeenCalledWith(
      useSettingsStore.getState().useUnreadActiveIcon,
    );
    expect(setTrayIconAppearanceSpy).toHaveBeenCalledWith(
      useSettingsStore.getState().trayIconAppearance,
    );
    expect(window.gitify.zoom.setLevel).toHaveBeenCalled();
  });

  it('applies new file values once and respects OS changes across restarts', async () => {
    const initial = await window.gitify.configuration.initialize({});
    const publish = (value?: boolean) =>
      useConfigurationStore.setState({
        snapshot: {
          ...initial,
          config: { settings: value === undefined ? {} : { openAtStartup: value } },
        },
      });
    publish(true);
    cleanup = initializeStoreSubscriptions();
    expect(setAutoLaunchSpy).toHaveBeenCalledExactlyOnceWith(true);
    cleanup();
    cleanup = initializeStoreSubscriptions();
    publish(true);
    expect(setAutoLaunchSpy).toHaveBeenCalledOnce();
    cleanup();
    publish(false);
    cleanup = initializeStoreSubscriptions();
    expect(setAutoLaunchSpy).toHaveBeenNthCalledWith(2, false);
    publish(true);
    expect(setAutoLaunchSpy).toHaveBeenNthCalledWith(3, true);
    publish();
    expect(setAutoLaunchSpy).toHaveBeenNthCalledWith(4, false);
  });

  it('keeps the existing OS choice when legacy startup settings migrate', async () => {
    const snapshot = await window.gitify.configuration.initialize({});
    const config = { settings: { openAtStartup: true } };
    useConfigurationStore.setState({ snapshot: { ...snapshot, config, migratedLoginItem: true } });
    cleanup = initializeStoreSubscriptions();
    cleanup();
    useConfigurationStore.setState({ snapshot: { ...snapshot, config } });
    cleanup = initializeStoreSubscriptions();
    expect(setAutoLaunchSpy).not.toHaveBeenCalled();
  });

  it('uses the validated disk value after a conflicting save', async () => {
    const snapshot = await window.gitify.configuration.initialize({});
    useConfigurationStore.setState({ snapshot });
    cleanup = initializeStoreSubscriptions();
    useConfigurationStore.setState({
      snapshot: { ...snapshot, error: 'changed', config: { settings: { openAtStartup: true } } },
    });
    expect(setAutoLaunchSpy).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('ignores invalid snapshots and applies an explicit false even if the default is false', async () => {
    const snapshot = await window.gitify.configuration.initialize({});
    useConfigurationStore.setState({ snapshot });
    cleanup = initializeStoreSubscriptions();
    const config = { settings: { openAtStartup: false } };
    useConfigurationStore.setState({ snapshot: { ...snapshot, error: 'invalid', config } });
    expect(setAutoLaunchSpy).not.toHaveBeenCalled();
    useConfigurationStore.setState({ snapshot: { ...snapshot, config } });
    expect(setAutoLaunchSpy).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('preserves OS state when storage is blocked and still applies later changes once', async () => {
    const snapshot = await window.gitify.configuration.initialize({});
    useConfigurationStore.setState({ snapshot });
    const fail = () => {
      throw new Error('blocked');
    };
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(fail);
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(fail);
    try {
      cleanup = initializeStoreSubscriptions();
      expect(setAutoLaunchSpy).not.toHaveBeenCalled();
      const config = { settings: { openAtStartup: true } };
      useConfigurationStore.setState({ snapshot: { ...snapshot, config } });
      useConfigurationStore.setState({ snapshot: { ...snapshot, config } });
      expect(setAutoLaunchSpy).toHaveBeenCalledExactlyOnceWith(true);
    } finally {
      get.mockRestore();
      set.mockRestore();
    }
  });

  it('propagates settings changes to the main process', () => {
    cleanup = initializeStoreSubscriptions();
    vi.clearAllMocks();

    useSettingsStore.getState().updateSetting('openAtStartup', true);
    expect(setAutoLaunchSpy).not.toHaveBeenCalled();

    useSettingsStore.getState().updateSetting('keepWindowOnBlur', true);
    expect(setKeepWindowOnBlurSpy).toHaveBeenCalledWith(true);

    useSettingsStore.getState().updateSetting('showUpdateNotifications', false);
    expect(setUpdatePreferencesSpy).toHaveBeenCalledWith({
      automaticUpdates: 'default',
      showUpdateNotifications: false,
    });

    useSettingsStore.getState().updateSetting('useUnreadActiveIcon', false);
    expect(setUseUnreadActiveIconSpy).toHaveBeenCalledWith(false);

    useSettingsStore.getState().updateSetting('trayIconAppearance', 'light');
    expect(setTrayIconAppearanceSpy).toHaveBeenCalledWith('light');
  });

  it('prunes account filters that no longer match an account', () => {
    useAccountsStore.setState({ accounts: [mockGitHubCloudAccount] });
    useFiltersStore.setState({
      accounts: [getAccountUUID(mockGitHubCloudAccount), 'stale' as AccountUUID],
    });

    cleanup = initializeStoreSubscriptions();
    expect(useFiltersStore.getState().accounts).toEqual([getAccountUUID(mockGitHubCloudAccount)]);

    useAccountsStore.setState({ accounts: [] });
    expect(useFiltersStore.getState().accounts).toEqual([]);
  });

  it('forwards automatic update overrides after initialization', () => {
    cleanup = initializeStoreSubscriptions();
    vi.clearAllMocks();
    useSettingsStore.getState().updateSetting('automaticUpdates', 'disabled');
    expect(setUpdatePreferencesSpy).toHaveBeenCalledExactlyOnceWith({
      automaticUpdates: 'disabled',
      showUpdateNotifications: useSettingsStore.getState().showUpdateNotifications,
    });
  });

  it('applies zoom level when zoom percentage changes', () => {
    cleanup = initializeStoreSubscriptions();
    vi.clearAllMocks();

    useSettingsStore.getState().updateSetting('zoomPercentage', 120 as Percentage);

    expect(window.gitify.zoom.setLevel).toHaveBeenCalledWith(
      zoom.zoomPercentageToLevel(120 as Percentage),
    );
  });

  it('syncs zoom percentage back into settings on window resize', () => {
    vi.useFakeTimers();
    cleanup = initializeStoreSubscriptions();

    vi.mocked(window.gitify.zoom.getLevel).mockReturnValue(
      zoom.zoomPercentageToLevel(80 as Percentage),
    );

    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(250);

    expect(useSettingsStore.getState().zoomPercentage).toBe(80);
    vi.useRealTimers();
  });

  it('clamps an out-of-range saved zoom percentage on startup', () => {
    useSettingsStore.getState().updateSetting('zoomPercentage', 150 as Percentage);

    cleanup = initializeStoreSubscriptions();

    expect(useSettingsStore.getState().zoomPercentage).toBe(120);
    expect(window.gitify.zoom.setLevel).toHaveBeenCalledWith(
      zoom.zoomPercentageToLevel(120 as Percentage),
    );
  });

  it('snaps a native zoom outside the supported range back within bounds', () => {
    vi.useFakeTimers();
    useSettingsStore.getState().updateSetting('zoomPercentage', 100 as Percentage);
    cleanup = initializeStoreSubscriptions();
    vi.clearAllMocks();

    vi.mocked(window.gitify.zoom.getLevel).mockReturnValue(
      zoom.zoomPercentageToLevel(125 as Percentage),
    );

    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(250);

    expect(window.gitify.zoom.setLevel).toHaveBeenCalledWith(
      zoom.zoomPercentageToLevel(120 as Percentage),
    );
    expect(useSettingsStore.getState().zoomPercentage).toBe(120);
    vi.useRealTimers();
  });

  it('keeps the configured zoom when a managed file is read-only', () => {
    vi.useFakeTimers();
    try {
      useConfigurationStore.setState({
        snapshot: {
          config: {},
          language: 'en',
          revision: 1,
          readOnly: true,
          error: null,
          path: '/test/config.json',
        },
      });
      cleanup = initializeStoreSubscriptions();
      vi.mocked(window.gitify.onZoom).mock.calls.at(-1)![0]('in');
      expect(useSettingsStore.getState().zoomPercentage).toBe(100);
      vi.mocked(window.gitify.zoom.getLevel).mockReturnValue(
        zoom.zoomPercentageToLevel(80 as Percentage),
      );
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(250);
      expect(window.gitify.zoom.setLevel).toHaveBeenLastCalledWith(0);
      expect(useSettingsStore.getState().zoomPercentage).toBe(100);
    } finally {
      useConfigurationStore.setState({ snapshot: null });
      vi.useRealTimers();
    }
  });

  it('applies zoom shortcuts using the configured step and bounds', () => {
    useSettingsStore.getState().updateSetting('zoomPercentage', 100 as Percentage);
    cleanup = initializeStoreSubscriptions();

    const onZoom = vi.mocked(window.gitify.onZoom).mock.calls.at(-1)?.[0] as (
      action: 'in' | 'out' | 'reset',
    ) => void;

    onZoom('in');
    expect(useSettingsStore.getState().zoomPercentage).toBe(110);

    onZoom('in');
    expect(useSettingsStore.getState().zoomPercentage).toBe(120);

    onZoom('in');
    expect(useSettingsStore.getState().zoomPercentage).toBe(120);

    onZoom('out');
    expect(useSettingsStore.getState().zoomPercentage).toBe(110);

    onZoom('reset');
    expect(useSettingsStore.getState().zoomPercentage).toBe(100);
  });

  it('stops reacting to changes after cleanup', async () => {
    cleanup = initializeStoreSubscriptions();
    cleanup();
    cleanup = null;
    vi.clearAllMocks();

    const snapshot = await window.gitify.configuration.initialize({});
    useConfigurationStore.setState({
      snapshot: { ...snapshot, config: { settings: { openAtStartup: true } } },
    });
    window.dispatchEvent(new Event('resize'));

    expect(setAutoLaunchSpy).not.toHaveBeenCalled();
  });
});
