import { EventEmitter } from 'node:events';

import type { Menubar } from 'electron-menubar';

import type MenuBuilder from '../menu';
import {
  __resetWindowLifecycleForTests,
  applyKeepWindowOnBlur,
  applyWindowVibrancy,
  configureWindowEvents,
} from './window';

const appOnMock = vi.fn();
const appQuitMock = vi.fn();
const nativeNotifications = new EventEmitter();

vi.mock('electron', () => ({
  systemPreferences: {
    subscribeLocalNotification: (name: string, callback: () => void) =>
      nativeNotifications.on(name, callback),
  },
  app: {
    on: (...args: unknown[]) => appOnMock(...args),
    quit: (...args: unknown[]) => appQuitMock(...args),
  },
}));

vi.mock('../config', () => ({
  WindowConfig: {
    width: 500,
    height: 400,
  },
}));

const ORIGINAL_PLATFORM = process.platform;

const setPlatform = (platform: NodeJS.Platform) => {
  Object.defineProperty(process, 'platform', {
    value: platform,
    configurable: true,
  });
};

const findAppHandler = (eventName: string): (() => void) | undefined => {
  const call = appOnMock.mock.calls.find(([name]) => name === eventName);
  return call?.[1] as (() => void) | undefined;
};

function createWindow() {
  return Object.assign(new EventEmitter(), {
    setSize: vi.fn(),
    center: vi.fn(),
    setVibrancy: vi.fn(),
    setBackgroundColor: vi.fn(),
    isDestroyed: vi.fn(() => false),
    isVisible: vi.fn(() => false),
    webContents: new EventEmitter(),
  });
}

describe('main/lifecycle/window.ts', () => {
  let menubar: Menubar;
  let win: ReturnType<typeof createWindow>;
  let menuBuilder: MenuBuilder;

  beforeEach(() => {
    appOnMock.mockClear();
    appQuitMock.mockClear();
    __resetWindowLifecycleForTests();
    setPlatform('linux');

    nativeNotifications.removeAllListeners();
    win = createWindow();
    menubar = Object.assign(new EventEmitter(), {
      window: win,
      setOption: vi.fn(),
      recenterOnTray: vi.fn(),
      refreshContextMenu: vi.fn(),
    }) as unknown as Menubar;
    menuBuilder = {
      setWindowVisibility: vi.fn(),
    } as unknown as MenuBuilder;
  });

  afterEach(() => {
    setPlatform(ORIGINAL_PLATFORM);
  });

  it('wires each new window once and keeps one set of app and menubar listeners', () => {
    Object.assign(menubar, { window: undefined });
    configureWindowEvents(menubar, menuBuilder);

    for (const window of [win, createWindow()]) {
      Object.assign(menubar, { window });
      menubar.emit('before-load');
      expect(window.listenerCount('close')).toBe(0);
      expect(window.webContents.listenerCount('before-input-event')).toBe(1);
      expect(window.webContents.listenerCount('devtools-opened')).toBe(1);
      expect(window.webContents.listenerCount('devtools-closed')).toBe(1);
      window.webContents.emit('devtools-opened');
      expect(window.setSize).toHaveBeenCalledWith(800, 600);
      window.webContents.emit('devtools-closed');
      expect(window.setSize).toHaveBeenCalledWith(500, 400);
      Object.assign(menubar, { window: undefined });
      menubar.emit('after-close');
    }

    expect(menubar.recenterOnTray).toHaveBeenCalledTimes(2);
    for (const event of ['before-quit', 'window-all-closed']) {
      expect(appOnMock.mock.calls.filter(([name]) => name === event)).toHaveLength(1);
    }
    for (const event of ['after-show', 'after-hide', 'after-close']) {
      expect(menubar.listenerCount(event)).toBe(1);
    }
  });

  it('updates the tray for menubar operations without BrowserWindow events', () => {
    configureWindowEvents(menubar, menuBuilder);
    menubar.emit('after-show');
    expect(menuBuilder.setWindowVisibility).toHaveBeenLastCalledWith(true);
    menubar.emit('after-hide');
    expect(menuBuilder.setWindowVisibility).toHaveBeenLastCalledWith(false);
  });

  it('tracks native visibility changes and republishes the Linux menu after destruction', () => {
    configureWindowEvents(menubar, menuBuilder);
    menubar.emit('before-load');
    win.emit('show');
    expect(menuBuilder.setWindowVisibility).toHaveBeenLastCalledWith(true);
    win.emit('hide');
    expect(menuBuilder.setWindowVisibility).toHaveBeenLastCalledWith(false);
    win.emit('show');
    vi.mocked(menubar.refreshContextMenu).mockClear();
    Object.assign(menubar, { window: undefined });
    menubar.emit('after-close');
    expect(menuBuilder.setWindowVisibility).toHaveBeenLastCalledWith(false);
    expect(menubar.refreshContextMenu).toHaveBeenCalledOnce();
  });

  it('reads the current popup visibility when macOS hides or restores the app', () => {
    setPlatform('darwin');
    configureWindowEvents(menubar, menuBuilder);
    menubar.emit('before-load');
    menubar.emit('after-show');
    nativeNotifications.emit('NSApplicationDidHideNotification');
    expect(menuBuilder.setWindowVisibility).toHaveBeenLastCalledWith(false);

    win.isVisible.mockReturnValue(true);
    nativeNotifications.emit('NSApplicationDidUnhideNotification');
    expect(menuBuilder.setWindowVisibility).toHaveBeenLastCalledWith(true);

    win.isVisible.mockReturnValue(false);
    nativeNotifications.emit('NSWindowDidChangeOcclusionStateNotification');
    expect(menuBuilder.setWindowVisibility).toHaveBeenLastCalledWith(false);
    win.isVisible.mockClear();
    nativeNotifications.emit('NSApplicationDidUnhideNotification');
    expect(win.isVisible).toHaveBeenCalledOnce();
    expect(menuBuilder.setWindowVisibility).toHaveBeenLastCalledWith(false);

    win.isDestroyed.mockReturnValue(true);
    nativeNotifications.emit('NSWindowDidChangeOcclusionStateNotification');
    expect(win.isVisible).toHaveBeenCalledOnce();
  });

  describe('applyKeepWindowOnBlur', () => {
    it.each([false, true])('forwards the keep-open preference %s to menubar', (keepOpen) => {
      applyKeepWindowOnBlur(menubar, keepOpen);
      expect(menubar.setOption).toHaveBeenCalledWith('hideOnBlur', !keepOpen);
    });

    it('remembers the preference through menubar before a window exists', () => {
      Object.defineProperty(menubar, 'window', { value: undefined });
      applyKeepWindowOnBlur(menubar, true);
      expect(menubar.setOption).toHaveBeenCalledWith('hideOnBlur', false);
    });
  });

  describe('applyWindowVibrancy', () => {
    it('applies the material on macOS when enabled', () => {
      setPlatform('darwin');

      applyWindowVibrancy(menubar, true);

      expect(menubar.window?.setVibrancy).toHaveBeenCalledWith('popover');
    });

    it('removes the material on macOS when disabled', () => {
      setPlatform('darwin');

      applyWindowVibrancy(menubar, false);

      expect(menubar.window?.setVibrancy).toHaveBeenCalledWith(null);
    });

    it('is a no-op off macOS', () => {
      applyWindowVibrancy(menubar, true);

      expect(menubar.window?.setVibrancy).not.toHaveBeenCalled();
    });

    it('skips the call when the window is destroyed', () => {
      setPlatform('darwin');
      win.isDestroyed.mockReturnValue(true);

      applyWindowVibrancy(menubar, true);

      expect(menubar.window?.setVibrancy).not.toHaveBeenCalled();
    });

    it('re-applies the remembered material when the window is shown', () => {
      setPlatform('darwin');
      configureWindowEvents(menubar, menuBuilder);
      applyWindowVibrancy(menubar, true);
      win.setVibrancy.mockClear();

      menubar.emit('after-show');

      expect(menubar.window?.setVibrancy).toHaveBeenCalledWith('popover');
    });

    it('clears the window background when enabled so the material can show', () => {
      setPlatform('darwin');

      applyWindowVibrancy(menubar, true);

      // Regression: a runtime Classic -> Glass switch must clear the opaque
      // backdrop left by Classic, otherwise vibrancy cannot sample the desktop.
      expect(menubar.window?.setBackgroundColor).toHaveBeenCalledWith('#00000000');
    });

    it('restores an opaque backdrop when disabled', () => {
      setPlatform('darwin');

      applyWindowVibrancy(menubar, false);

      expect(menubar.window?.setBackgroundColor).toHaveBeenCalledWith('#ffffff');
    });
  });

  describe('window-all-closed handler', () => {
    it('keeps the app alive when not quitting', () => {
      configureWindowEvents(menubar, menuBuilder);

      findAppHandler('window-all-closed')?.();

      expect(appQuitMock).not.toHaveBeenCalled();
    });

    it('quits on linux when the user is quitting', () => {
      configureWindowEvents(menubar, menuBuilder);

      findAppHandler('before-quit')?.();
      findAppHandler('window-all-closed')?.();

      expect(appQuitMock).toHaveBeenCalled();
    });

    it('does not quit on macOS', () => {
      setPlatform('darwin');
      configureWindowEvents(menubar, menuBuilder);

      findAppHandler('before-quit')?.();
      findAppHandler('window-all-closed')?.();

      expect(appQuitMock).not.toHaveBeenCalled();
    });
  });
});
