import { app, nativeTheme, shell } from 'electron';
import type { Menubar } from 'electron-menubar';

import { EVENTS } from '../../shared/events';
import { logWarn } from '../../shared/logger';
import { isLinux, isMacOS, isWindows } from '../../shared/platform';

import { applyKeepWindowOnBlur } from '../lifecycle/window';
import { linuxAutostart } from '../linux-autostart';
import { registerSystemHandlers } from './system';

vi.mock('../linux-autostart', () => ({ linuxAutostart: vi.fn() }));

vi.mock('../lifecycle/window', () => ({
  applyKeepWindowOnBlur: vi.fn(),
}));

vi.mock('../../shared/logger', () => ({
  logInfo: vi.fn(),
  logWarn: vi.fn(),
}));

vi.mock('../../shared/platform', () => ({
  isLinux: vi.fn(() => false),
  isMacOS: vi.fn(() => true),
  isWindows: vi.fn(() => false),
}));

const onMock = vi.fn();
const handleMock = vi.fn();

vi.mock('electron', () => ({
  ipcMain: {
    on: (...args: unknown[]) => onMock(...args),
    handle: (...args: unknown[]) => handleMock(...args),
  } satisfies Pick<Electron.IpcMain, 'on' | 'handle'>,
  app: {
    isPackaged: true,
    getAppPath: vi.fn(() => '/opt/Gitify/resources/app.asar'),
    setLoginItemSettings: vi.fn(),
    getLoginItemSettings: vi.fn(),
  } satisfies Pick<
    Electron.App,
    'isPackaged' | 'getAppPath' | 'setLoginItemSettings' | 'getLoginItemSettings'
  >,
  shell: {
    openExternal: vi.fn(async () => undefined),
  } satisfies Pick<Electron.Shell, 'openExternal'>,
  powerMonitor: {
    on: vi.fn(),
  } satisfies Pick<Electron.PowerMonitor, 'on'>,
  nativeTheme: {
    themeSource: 'system',
  } satisfies Pick<Electron.NativeTheme, 'themeSource'>,
}));

describe('main/handlers/system.ts', () => {
  let menubar: Menubar;
  let setGlobalShortcutMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    setGlobalShortcutMock = vi.fn().mockReturnValue(true);
    vi.mocked(isMacOS).mockReturnValue(true);
    vi.mocked(isLinux).mockReturnValue(false);
    vi.mocked(isWindows).mockReturnValue(false);

    menubar = {
      showWindow: vi.fn(),
      hideWindow: vi.fn(),
      setGlobalShortcut: setGlobalShortcutMock,
      window: {
        isVisible: vi.fn().mockReturnValue(false),
        webContents: {
          send: vi.fn(),
        },
      },
    } as unknown as Menubar;
  });

  function getKeyboardShortcutHandler() {
    registerSystemHandlers(menubar);
    const handleCall = handleMock.mock.calls.find((c) => c[0] === EVENTS.UPDATE_KEYBOARD_SHORTCUT);
    if (!handleCall) {
      throw new Error('UPDATE_KEYBOARD_SHORTCUT handler not registered');
    }
    return handleCall[1] as (
      event: Electron.IpcMainInvokeEvent,
      data: { enabled: boolean; keyboardShortcut: string },
    ) => { success: boolean };
  }

  describe('registerSystemHandlers', () => {
    it('registers handlers without throwing', () => {
      expect(() => registerSystemHandlers(menubar)).not.toThrow();
    });

    it('registers expected system IPC event handlers', () => {
      registerSystemHandlers(menubar);

      const onEvents = onMock.mock.calls.map((call: unknown[]) => call[0]);
      const handleEvents = handleMock.mock.calls.map((call: unknown[]) => call[0]);

      expect(onEvents).toContain(EVENTS.OPEN_EXTERNAL);
      expect(onEvents).toContain(EVENTS.UPDATE_AUTO_LAUNCH);
      expect(onEvents).toContain(EVENTS.UPDATE_KEEP_WINDOW_ON_BLUR);
      expect(handleEvents).toContain(EVENTS.UPDATE_KEYBOARD_SHORTCUT);
    });
  });

  describe('SYSTEM_WAKE', () => {
    it('registers powerMonitor listeners for resume, unlock-screen, suspend, and lock-screen', async () => {
      const { powerMonitor } = await import('electron');
      registerSystemHandlers(menubar);

      const registeredEvents = vi
        .mocked(powerMonitor.on)
        .mock.calls.map((call) => call[0] as string);

      expect(registeredEvents).toContain('resume');
      expect(registeredEvents).toContain('unlock-screen');
      expect(registeredEvents).toContain('suspend');
      expect(registeredEvents).toContain('lock-screen');
    });

    it('both powerMonitor events send a SYSTEM_WAKE renderer event', async () => {
      const { powerMonitor } = await import('electron');
      registerSystemHandlers(menubar);

      const calls = vi.mocked(powerMonitor.on).mock.calls as unknown as Array<[string, () => void]>;
      const resumeHandler = calls.find((c) => c[0] === 'resume')?.[1];
      const unlockHandler = calls.find((c) => c[0] === 'unlock-screen')?.[1];
      const webContentsSend = (
        menubar.window as unknown as { webContents: { send: ReturnType<typeof vi.fn> } }
      ).webContents.send;

      resumeHandler?.();
      expect(webContentsSend).toHaveBeenCalledWith(EVENTS.SYSTEM_WAKE);

      webContentsSend.mockClear();
      unlockHandler?.();
      expect(webContentsSend).toHaveBeenCalledWith(EVENTS.SYSTEM_WAKE);
    });

    it('invoking the wake handler sends SYSTEM_WAKE to the renderer', async () => {
      const { powerMonitor } = await import('electron');
      registerSystemHandlers(menubar);

      const calls = vi.mocked(powerMonitor.on).mock.calls as unknown as Array<[string, () => void]>;
      const resumeHandler = calls.find((c) => c[0] === 'resume')?.[1];
      resumeHandler?.();

      expect(
        (menubar.window as unknown as { webContents: { send: ReturnType<typeof vi.fn> } })
          .webContents.send,
      ).toHaveBeenCalledWith(EVENTS.SYSTEM_WAKE);
    });

    it('suspend and lock-screen send SYSTEM_SLEEP to the renderer', async () => {
      const { powerMonitor } = await import('electron');
      registerSystemHandlers(menubar);

      const calls = vi.mocked(powerMonitor.on).mock.calls as unknown as Array<[string, () => void]>;
      const suspendHandler = calls.find((c) => c[0] === 'suspend')?.[1];
      const lockHandler = calls.find((c) => c[0] === 'lock-screen')?.[1];
      const webContentsSend = (
        menubar.window as unknown as { webContents: { send: ReturnType<typeof vi.fn> } }
      ).webContents.send;

      suspendHandler?.();
      expect(webContentsSend).toHaveBeenCalledWith(EVENTS.SYSTEM_SLEEP);

      webContentsSend.mockClear();
      lockHandler?.();
      expect(webContentsSend).toHaveBeenCalledWith(EVENTS.SYSTEM_SLEEP);
    });
  });

  describe('OPEN_EXTERNAL', () => {
    function openExternal(payload: unknown) {
      registerSystemHandlers(menubar);
      const call = onMock.mock.calls.find(([event]) => event === EVENTS.OPEN_EXTERNAL);
      if (!call) {
        throw new Error('OPEN_EXTERNAL handler not registered');
      }
      call[1]({}, payload);
    }

    it.each([
      ['HTTPS://GitHub.com/gitify-app/gitify', 'https://github.com/gitify-app/gitify', true],
      ['http://git.internal:3000/issues/42', 'http://git.internal:3000/issues/42', false],
    ])('opens %s in the default browser', (url, expected, activate) => {
      openExternal({ url, activate });

      expect(shell.openExternal).toHaveBeenCalledExactlyOnceWith(expected, { activate });
    });

    it.each([
      'file:///example.txt',
      'gitify:example',
      '//example.com',
      '/issues/42',
      'https://',
      'https://user:password@example.com',
    ])('does not open unsupported or malformed URL %s', (url) => {
      openExternal({ url, activate: true });

      expect(shell.openExternal).not.toHaveBeenCalled();
    });

    it('ignores malformed IPC payloads', () => {
      openExternal(undefined);
      openExternal(null);
      openExternal({ url: 42, activate: true });
      openExternal({ url: 'https://example.com', activate: 'true' });

      expect(shell.openExternal).not.toHaveBeenCalled();
    });

    it('handles failures to open the default browser', async () => {
      vi.mocked(shell.openExternal).mockRejectedValueOnce(new Error('no browser'));

      openExternal({ url: 'https://example.com', activate: true });
      await Promise.resolve();

      expect(logWarn).toHaveBeenCalledWith('main:open-external', 'Failed to open external link');
    });
  });

  describe('UPDATE_AUTO_LAUNCH', () => {
    function updateLoginItem(payload: unknown) {
      registerSystemHandlers(menubar);
      const handler = onMock.mock.calls.find(
        (call: unknown[]) => call[0] === EVENTS.UPDATE_AUTO_LAUNCH,
      )![1];
      handler({}, payload);
    }

    it('forwards only the supported openAtLogin option to the OS', () => {
      updateLoginItem({ openAtLogin: true, path: 'ignored' });
      expect(app.setLoginItemSettings).toHaveBeenCalledExactlyOnceWith({ openAtLogin: true });
    });

    it('ignores malformed and unsupported login item updates', () => {
      updateLoginItem(null);
      updateLoginItem({ openAtLogin: 'true' });
      vi.mocked(isMacOS).mockReturnValue(false);
      updateLoginItem({ openAtLogin: true });
      expect(app.setLoginItemSettings).not.toHaveBeenCalled();
    });

    it('handles a refused registration and allows the next request', () => {
      vi.mocked(app.setLoginItemSettings).mockImplementationOnce(() => {
        throw new Error('denied');
      });
      updateLoginItem({ openAtLogin: true });
      expect(logWarn).toHaveBeenCalledWith('main:login-item', 'Could not change the login item');
      updateLoginItem({ openAtLogin: false });
      expect(app.setLoginItemSettings).toHaveBeenLastCalledWith({ openAtLogin: false });
    });
  });

  it.each([
    [true, false, 'x-apple.systempreferences:com.apple.LoginItems-Settings.extension'],
    [false, true, 'ms-settings:startupapps'],
  ] as const)('opens only the native login settings page %s %s', async (mac, windows, url) => {
    vi.mocked(isMacOS).mockReturnValue(mac);
    vi.mocked(isWindows).mockReturnValue(windows);
    registerSystemHandlers(menubar);
    const open = handleMock.mock.calls.find(
      ([event]) => event === EVENTS.OPEN_LOGIN_ITEM_SETTINGS,
    )![1];
    expect(await open({}, 'ignored')).toBe(true);
    expect(shell.openExternal).toHaveBeenCalledExactlyOnceWith(url);
    vi.mocked(shell.openExternal).mockRejectedValueOnce(new Error('unavailable'));
    expect(await open()).toBe(false);
  });

  it('orders Linux confirmation reads after writes and recovers from refused writes', async () => {
    vi.mocked(isMacOS).mockReturnValue(false);
    vi.mocked(isLinux).mockReturnValue(true);
    const pending = Promise.withResolvers<void>();
    const set = vi
      .fn()
      .mockReturnValueOnce(pending.promise)
      .mockRejectedValueOnce(new Error('denied'));
    const read = vi.fn().mockResolvedValue({ openAtLogin: true });
    vi.mocked(linuxAutostart).mockResolvedValue({ read, set });
    registerSystemHandlers(menubar);
    const update = onMock.mock.calls.find(([event]) => event === EVENTS.UPDATE_AUTO_LAUNCH)![1];
    const get = handleMock.mock.calls.find(
      ([event]) => event === EVENTS.GET_LOGIN_ITEM_SETTINGS,
    )![1];

    update({}, { openAtLogin: true, path: 'ignored' });
    const confirming = get();
    await vi.waitFor(() => expect(set).toHaveBeenCalledExactlyOnceWith(true));
    expect(read).not.toHaveBeenCalled();
    pending.resolve();
    expect(await confirming).toEqual({ openAtLogin: true });
    update({}, { openAtLogin: false });
    expect(await get()).toEqual({ openAtLogin: true });
    expect(logWarn).toHaveBeenCalledOnce();
    update({}, { openAtLogin: false });
    await get();
    expect(set).toHaveBeenCalledTimes(3);
    expect(app.setLoginItemSettings).not.toHaveBeenCalled();
    expect(app.getLoginItemSettings).not.toHaveBeenCalled();
  });

  describe('GET_LOGIN_ITEM_SETTINGS', () => {
    function getLoginItemHandler() {
      registerSystemHandlers(menubar);
      return handleMock.mock.calls.find(
        (call: unknown[]) => call[0] === EVENTS.GET_LOGIN_ITEM_SETTINGS,
      )?.[1] as () => {
        openAtLogin: boolean;
        status?: string;
        executableWillLaunchAtLogin?: boolean;
      };
    }

    it.each(['not-registered', 'enabled', 'requires-approval', 'not-found'] as const)(
      'reports the macOS status %s',
      (status) => {
        vi.mocked(app.getLoginItemSettings).mockReturnValue({
          openAtLogin: true,
          status,
        } as Electron.LoginItemSettings);

        expect(getLoginItemHandler()()).toEqual({ openAtLogin: true, status });
      },
    );

    it('reports the Windows launch state', () => {
      vi.mocked(isMacOS).mockReturnValue(false);
      vi.mocked(isWindows).mockReturnValue(true);
      vi.mocked(app.getLoginItemSettings).mockReturnValue({
        openAtLogin: true,
        executableWillLaunchAtLogin: false,
      } as Electron.LoginItemSettings);

      expect(getLoginItemHandler()()).toEqual({
        openAtLogin: true,
        executableWillLaunchAtLogin: false,
      });
    });

    it('skips the read in development', () => {
      const mutableApp = app as unknown as { isPackaged: boolean };
      const original = mutableApp.isPackaged;
      mutableApp.isPackaged = false;

      try {
        expect(getLoginItemHandler()()).toBeNull();
        expect(app.getLoginItemSettings).not.toHaveBeenCalled();
      } finally {
        mutableApp.isPackaged = original;
      }
    });

    it('skips the read on platforms without a login item', () => {
      vi.mocked(isMacOS).mockReturnValue(false);
      vi.mocked(isWindows).mockReturnValue(false);

      expect(getLoginItemHandler()()).toBeNull();
      expect(app.getLoginItemSettings).not.toHaveBeenCalled();
    });
  });

  describe('SET_NATIVE_THEME', () => {
    it('syncs nativeTheme.themeSource with the requested source', () => {
      registerSystemHandlers(menubar);

      const handler = handleMock.mock.calls.find(
        (call: unknown[]) => call[0] === EVENTS.SET_NATIVE_THEME,
      )?.[1];
      handler?.({}, 'dark');

      expect(nativeTheme.themeSource).toBe('dark');
    });
  });

  describe('UPDATE_KEEP_WINDOW_ON_BLUR', () => {
    it('forwards the value to applyKeepWindowOnBlur', () => {
      registerSystemHandlers(menubar);

      const handler = onMock.mock.calls.find(
        (call: unknown[]) => call[0] === EVENTS.UPDATE_KEEP_WINDOW_ON_BLUR,
      )?.[1];
      handler?.({}, true);

      expect(applyKeepWindowOnBlur).toHaveBeenCalledWith(menubar, true);
    });
  });

  describe('UPDATE_KEYBOARD_SHORTCUT', () => {
    it('delegates registration to mb.setGlobalShortcut when enabled', () => {
      const handler = getKeyboardShortcutHandler();

      const result = handler({} as Electron.IpcMainInvokeEvent, {
        enabled: true,
        keyboardShortcut: 'CommandOrControl+Shift+G',
      });

      expect(result).toEqual({ success: true });
      expect(setGlobalShortcutMock).toHaveBeenCalledWith('CommandOrControl+Shift+G');
    });

    it('clears the shortcut when disabled', () => {
      const handler = getKeyboardShortcutHandler();

      handler({} as Electron.IpcMainInvokeEvent, {
        enabled: true,
        keyboardShortcut: 'CommandOrControl+Shift+A',
      });
      setGlobalShortcutMock.mockClear();

      const result = handler({} as Electron.IpcMainInvokeEvent, {
        enabled: false,
        keyboardShortcut: 'CommandOrControl+Shift+A',
      });

      expect(result).toEqual({ success: true });
      expect(setGlobalShortcutMock).toHaveBeenCalledWith(undefined);
    });

    it('returns success false and rolls back to the previous shortcut when the new registration fails', () => {
      const handler = getKeyboardShortcutHandler();

      handler({} as Electron.IpcMainInvokeEvent, {
        enabled: true,
        keyboardShortcut: 'CommandOrControl+Shift+A',
      });
      setGlobalShortcutMock.mockClear();
      setGlobalShortcutMock.mockReturnValueOnce(false).mockReturnValue(true);

      const result = handler({} as Electron.IpcMainInvokeEvent, {
        enabled: true,
        keyboardShortcut: 'CommandOrControl+Shift+B',
      });

      expect(result).toEqual({ success: false });
      expect(setGlobalShortcutMock).toHaveBeenNthCalledWith(1, 'CommandOrControl+Shift+B');
      expect(setGlobalShortcutMock).toHaveBeenNthCalledWith(2, 'CommandOrControl+Shift+A');
    });
  });
});
