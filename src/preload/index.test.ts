import { EVENTS } from '../shared/events';

import { api } from './index';

// Mocks shared modules used inside preload
const {
  sendMainEventMock,
  invokeMainEventMock,
  onRendererEventMock,
  logErrorMock,
  exposeInMainWorldMock,
  getZoomLevelMock,
  setZoomLevelMock,
} = vi.hoisted(() => ({
  sendMainEventMock: vi.fn(),
  invokeMainEventMock: vi.fn(),
  onRendererEventMock: vi.fn(),
  logErrorMock: vi.fn(),
  exposeInMainWorldMock: vi.fn(),
  getZoomLevelMock: vi.fn(() => 1),
  setZoomLevelMock: vi.fn((_level: number) => undefined),
}));

vi.mock('./utils', () => ({
  sendMainEvent: (...args: unknown[]) => sendMainEventMock(...args),
  invokeMainEvent: (...args: unknown[]) => invokeMainEventMock(...args),
  invokeMainEventWithData: (...args: unknown[]) => invokeMainEventMock(...args),
  onRendererEvent: (...args: unknown[]) => onRendererEventMock(...args),
}));

vi.mock('../shared/logger', () => ({
  logError: (...args: unknown[]) => logErrorMock(...args),
}));

vi.mock('electron', () => ({
  contextBridge: {
    exposeInMainWorld: (key: string, value: unknown) => exposeInMainWorldMock(key, value),
  } satisfies Pick<Electron.ContextBridge, 'exposeInMainWorld'>,
  webFrame: {
    getZoomLevel: () => getZoomLevelMock(),
    setZoomLevel: (level: number) => setZoomLevelMock(level),
  } satisfies Pick<Electron.WebFrame, 'getZoomLevel' | 'setZoomLevel'>,
}));

interface TestApi {
  tray: { updateColor: (n?: number, isOnline?: boolean) => void };
  openExternalLink: (u: string, f: boolean) => void;
  getLoginItemSettings: typeof api.getLoginItemSettings;
  setAutoLaunch: (value: boolean) => void;
  setUpdatePreferences: (value: {
    automaticUpdates: 'default';
    showUpdateNotifications: boolean;
  }) => void;
  githubCliToken: (request: {
    hostname: string;
    identity?: { kind: 'environment' } | { kind: 'account'; login: string };
  }) => Promise<unknown>;
  githubCliAccounts: (hostname: string) => Promise<unknown>;
  app: { version: () => Promise<string>; show?: () => void; hide?: () => void };
  nativeNotifications: {
    show: (payload: { id: string; title: string; body: string; actionLabel?: string }) => void;
    remove: (payload: { ids: string[] }) => void;
    removeAll: () => void;
    notifyReady: () => void;
    onAction: (callback: (payload: { id: string }) => void) => () => void;
    onClick: (callback: (payload: { id: string }) => void) => () => void;
  };
  onZoom: (callback: (action: 'in' | 'out' | 'reset') => void) => () => void;
  onSystemSleep: (callback: () => void) => () => void;
}

describe('preload/index', () => {
  beforeEach(() => {
    exposeInMainWorldMock('gitify', api);
  });

  const getExposedApi = (): TestApi => {
    // API is always exposed via contextBridge
    const [, api] = exposeInMainWorldMock.mock.calls[0];
    return api as TestApi;
  };

  it('exposes api via contextBridge', async () => {
    expect(exposeInMainWorldMock).toHaveBeenCalledTimes(1);
    const [key, api] = exposeInMainWorldMock.mock.calls[0];
    expect(key).toBe('gitify');
    expect(api).toHaveProperty('openExternalLink');
    expect(api).toHaveProperty('app');
    expect(api).toHaveProperty('tray');
  });

  it('gets and sets authoritative language state through typed IPC', async () => {
    const state = { language: 'zh-Hans', preference: 'zh-Hans' };
    invokeMainEventMock.mockResolvedValueOnce(state).mockResolvedValueOnce(state);
    await expect(api.language.get()).resolves.toEqual(state);
    expect(invokeMainEventMock).toHaveBeenNthCalledWith(1, EVENTS.LANGUAGE_GET);
    await expect(api.language.set('zh-Hans')).resolves.toEqual(state);
    expect(invokeMainEventMock).toHaveBeenNthCalledWith(2, EVENTS.LANGUAGE_SET, 'zh-Hans');
  });

  it('tray.updateColor sends correct events', async () => {
    const api = getExposedApi();

    api.tray.updateColor(-1);

    expect(sendMainEventMock).toHaveBeenNthCalledWith(1, EVENTS.UPDATE_ICON_COLOR, {
      isOnline: true,
      notificationsCount: -1,
    });
  });

  it('exposes config operations without accepting a file path', async () => {
    const patch = { settings: { playSound: false } };
    await api.configuration.initialize({});
    await api.configuration.update(patch, {});
    await api.configuration.reload();
    await api.configuration.reset();
    await api.configuration.open();
    await api.configuration.reveal();
    expect(invokeMainEventMock.mock.calls).toEqual([
      [EVENTS.CONFIG_INITIALIZE, {}],
      [EVENTS.CONFIG_UPDATE, { patch, previous: {} }],
      [EVENTS.CONFIG_RELOAD],
      [EVENTS.CONFIG_RESET],
      [EVENTS.CONFIG_OPEN],
      [EVENTS.CONFIG_REVEAL],
    ]);
    const listener = vi.fn();
    const off = vi.fn();
    onRendererEventMock.mockReturnValueOnce(off);
    expect(api.configuration.onChange(listener)).toBe(off);
    const [channel, handler] = onRendererEventMock.mock.calls[0];
    expect(channel).toBe(EVENTS.CONFIG_CHANGED);
    handler({}, { revision: 2 });
    expect(listener).toHaveBeenCalledWith({ revision: 2 });
  });

  it('setAutoLaunch sends only the supported openAtLogin option', () => {
    const api = getExposedApi();

    api.setAutoLaunch(true);

    expect(sendMainEventMock).toHaveBeenCalledWith(EVENTS.UPDATE_AUTO_LAUNCH, {
      openAtLogin: true,
    });
  });

  it('githubCliToken forwards the identity-aware request', () => {
    const api = getExposedApi();
    const request = {
      hostname: 'github.com',
      identity: { kind: 'account' as const, login: 'alice' },
    };

    void api.githubCliToken(request);

    expect(invokeMainEventMock).toHaveBeenCalledWith(EVENTS.GITHUB_CLI_TOKEN, request);
  });

  it('githubCliAccounts forwards the hostname', () => {
    const api = getExposedApi();

    void api.githubCliAccounts('github.example.com');

    expect(invokeMainEventMock).toHaveBeenCalledWith(
      EVENTS.GITHUB_CLI_ACCOUNTS,
      'github.example.com',
    );
  });

  it('getLoginItemSettings invokes main and returns the OS snapshot', async () => {
    const api = getExposedApi();
    invokeMainEventMock.mockResolvedValueOnce({
      openAtLogin: true,
      status: 'requires-approval',
    });

    await expect(api.getLoginItemSettings()).resolves.toEqual({
      openAtLogin: true,
      status: 'requires-approval',
    });
    expect(invokeMainEventMock).toHaveBeenCalledWith(EVENTS.GET_LOGIN_ITEM_SETTINGS);
  });

  it('openExternalLink sends event with payload', async () => {
    const api = getExposedApi();

    api.openExternalLink('https://example.com', true);

    expect(sendMainEventMock).toHaveBeenCalledWith(EVENTS.OPEN_EXTERNAL, {
      url: 'https://example.com',
      activate: true,
    });
  });

  it('setUpdatePreferences sends the preference to main', () => {
    const api = getExposedApi();

    api.setUpdatePreferences({ automaticUpdates: 'default', showUpdateNotifications: false });

    expect(sendMainEventMock).toHaveBeenCalledWith(EVENTS.UPDATE_PREFERENCES, {
      automaticUpdates: 'default',
      showUpdateNotifications: false,
    });
  });

  it('app.version returns dev in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const api = getExposedApi();

    await expect(api.app.version()).resolves.toBe('dev');
  });

  it('app.version prefixes production version', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    invokeMainEventMock.mockResolvedValueOnce('1.2.3');
    const api = getExposedApi();

    await expect(api.app.version()).resolves.toBe('v1.2.3');
  });

  it('onZoom forwards the requested zoom action', () => {
    const api = getExposedApi();
    const callback = vi.fn();

    api.onZoom(callback);

    expect(onRendererEventMock).toHaveBeenCalledWith(EVENTS.ZOOM, expect.any(Function));

    const listener = onRendererEventMock.mock.calls.at(-1)?.[1] as (
      event: unknown,
      action: 'in' | 'out' | 'reset',
    ) => void;

    listener({}, 'out');

    expect(callback).toHaveBeenCalledWith('out');
  });

  it('nativeNotifications.show sends a structured payload', () => {
    const api = getExposedApi();
    const payload = { id: 'n1', title: 'owner/repo', body: 'Title', actionLabel: 'Mark as read' };

    api.nativeNotifications.show(payload);

    expect(sendMainEventMock).toHaveBeenCalledWith(EVENTS.NATIVE_NOTIFICATION_SHOW, payload);
  });

  it('nativeNotifications.remove sends identities', () => {
    const api = getExposedApi();

    api.nativeNotifications.remove({ ids: ['n1'] });

    expect(sendMainEventMock).toHaveBeenCalledWith(EVENTS.NATIVE_NOTIFICATION_REMOVE, {
      ids: ['n1'],
    });
  });

  it('nativeNotifications removeAll and notifyReady send commands', () => {
    const api = getExposedApi();

    api.nativeNotifications.removeAll();
    api.nativeNotifications.notifyReady();

    expect(sendMainEventMock).toHaveBeenCalledWith(EVENTS.NATIVE_NOTIFICATION_REMOVE_ALL);
    expect(sendMainEventMock).toHaveBeenCalledWith(EVENTS.NATIVE_NOTIFICATION_READY);
  });

  it('nativeNotifications.onAction forwards actions and cleans up', () => {
    const api = getExposedApi();
    const callback = vi.fn();
    const unsubscribe = vi.fn();
    onRendererEventMock.mockReturnValueOnce(unsubscribe);

    const result = api.nativeNotifications.onAction(callback);
    const listener = onRendererEventMock.mock.calls.at(-1)?.[1] as (
      event: unknown,
      payload: { id: string },
    ) => void;
    listener({}, { id: 'n1' });

    expect(onRendererEventMock).toHaveBeenCalledWith(
      EVENTS.NATIVE_NOTIFICATION_ACTION,
      expect.any(Function),
    );
    expect(callback).toHaveBeenCalledWith({ id: 'n1' });

    result();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('nativeNotifications.onClick forwards clicks and cleans up', () => {
    const api = getExposedApi();
    const callback = vi.fn();
    const unsubscribe = vi.fn();
    onRendererEventMock.mockReturnValueOnce(unsubscribe);

    const result = api.nativeNotifications.onClick(callback);
    const listener = onRendererEventMock.mock.calls.at(-1)?.[1] as (
      event: unknown,
      payload: { id: string },
    ) => void;
    listener({}, { id: 'summary' });

    expect(onRendererEventMock).toHaveBeenCalledWith(
      EVENTS.NATIVE_NOTIFICATION_CLICK,
      expect.any(Function),
    );
    expect(callback).toHaveBeenCalledWith({ id: 'summary' });

    result();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('onSystemSleep forwards sleep events and cleans up', () => {
    const api = getExposedApi();
    const callback = vi.fn();
    const unsubscribe = vi.fn();
    onRendererEventMock.mockReturnValueOnce(unsubscribe);

    const result = api.onSystemSleep(callback);
    const listener = onRendererEventMock.mock.calls.at(-1)?.[1] as (event: unknown) => void;
    listener({});

    expect(onRendererEventMock).toHaveBeenCalledWith(EVENTS.SYSTEM_SLEEP, expect.any(Function));
    expect(callback).toHaveBeenCalled();

    result();
    expect(unsubscribe).toHaveBeenCalled();
  });
});
