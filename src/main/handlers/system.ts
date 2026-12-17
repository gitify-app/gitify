import { app, nativeTheme, powerMonitor, shell } from 'electron';
import type { Menubar } from 'electron-menubar';

import { EVENTS } from '../../shared/events';
import { logInfo, logWarn } from '../../shared/logger';
import { isLinux, isMacOS, isWindows } from '../../shared/platform';

import { handleMainEvent, onMainEvent, sendRendererEvent } from '../events';
import { applyKeepWindowOnBlur, applyWindowVibrancy } from '../lifecycle/window';
import { linuxAutostart } from '../linux-autostart';
import { isDevMode, sanitizeExternalUrl } from '../utils';

/**
 * Register IPC handlers for OS-level system operations.
 *
 * @param mb - The menubar instance used for show/hide on keyboard shortcut activation.
 */
export function registerSystemHandlers(mb: Menubar): void {
  /**
   * Last accelerator the user successfully bound, so a failed change can
   * roll back to the previous working one rather than leave the user with
   * no shortcut at all.
   */
  let lastRegisteredAccelerator: string | null = null;

  /**
   * Register or unregister a global keyboard shortcut that toggles the menubar window visibility.
   *
   * `mb.setGlobalShortcut` handles unregister-then-register and the callback
   * (`mb.toggleWindow()`); we layer rollback on top because the library
   * does not retain a failed registration.
   */
  handleMainEvent(EVENTS.UPDATE_KEYBOARD_SHORTCUT, (_, { enabled, keyboardShortcut }) => {
    const previous = lastRegisteredAccelerator;

    if (!enabled) {
      mb.setGlobalShortcut(undefined);
      lastRegisteredAccelerator = null;
      return { success: true };
    }

    if (mb.setGlobalShortcut(keyboardShortcut)) {
      lastRegisteredAccelerator = keyboardShortcut;
      return { success: true };
    }

    if (previous) {
      mb.setGlobalShortcut(previous);
      lastRegisteredAccelerator = previous;
    }
    return { success: false };
  });

  /**
   * Handle system wake from sleep/hibernate
   */
  powerMonitor.on('resume', () => {
    sendRendererEvent(mb, EVENTS.SYSTEM_WAKE);
    logInfo('power-monitor', 'resume event triggered, will refetch data');
  });

  /**
   * Handle screen unlock (user returned to device)
   */
  powerMonitor.on('unlock-screen', () => {
    sendRendererEvent(mb, EVENTS.SYSTEM_WAKE);
    logInfo('power-monitor', 'unlock-screen event triggered, will refetch data');
  });

  /**
   * Handle system suspend and screen lock: pause polling until wake/unlock.
   */
  powerMonitor.on('suspend', () => {
    sendRendererEvent(mb, EVENTS.SYSTEM_SLEEP);
    logInfo('power-monitor', 'suspend event triggered, pausing polling');
  });

  powerMonitor.on('lock-screen', () => {
    sendRendererEvent(mb, EVENTS.SYSTEM_SLEEP);
    logInfo('power-monitor', 'lock-screen event triggered, pausing polling');
  });

  /**
   * Open the given URL in the user's default browser, with an option to activate the app.
   */
  onMainEvent(EVENTS.OPEN_EXTERNAL, (_, payload) => {
    const { url, activate } = payload ?? {};
    if (typeof url !== 'string' || typeof activate !== 'boolean') {
      return;
    }

    // Validate at the IPC boundary; the renderer's link filter is not a security boundary.
    const safeUrl = sanitizeExternalUrl(url);
    if (!safeUrl) {
      return;
    }

    void shell.openExternal(safeUrl, { activate }).catch(() => {
      logWarn('main:open-external', 'Failed to open external link');
    });
  });

  // The renderer sends a write and immediately requests confirmation. Wait for the
  // Linux filesystem operation before reading, even if it failed.
  let linuxWrite = Promise.resolve();

  /**
   * Change the OS login item only when the user toggles it in Settings.
   *
   * Skipped in development: the unsigned dev Electron binary cannot register as a
   * macOS login item, so calling this would only emit a Chromium error log.
   */
  onMainEvent(EVENTS.UPDATE_AUTO_LAUNCH, (_, payload) => {
    if (isDevMode() || typeof payload?.openAtLogin !== 'boolean') {
      return;
    }
    if (isLinux()) {
      linuxWrite = linuxWrite
        .then(async () => {
          const startup = await linuxAutostart(app.getAppPath());
          await startup?.set(payload.openAtLogin);
        })
        .catch(() => logWarn('main:login-item', 'Could not change the login item'));
      return;
    }
    if (!(isMacOS() || isWindows())) {
      return;
    }
    try {
      app.setLoginItemSettings({ openAtLogin: payload.openAtLogin });
    } catch {
      logWarn('main:login-item', 'Could not change the login item');
    }
  });

  /**
   * Report the operating system's actual login-item state.
   *
   * An unsupported read is distinct from a disabled item.
   */
  handleMainEvent(EVENTS.GET_LOGIN_ITEM_SETTINGS, () => {
    if (isDevMode()) {
      return null;
    }
    if (isLinux()) {
      return linuxWrite.then(async () => {
        const startup = await linuxAutostart(app.getAppPath());
        return startup ? startup.read() : null;
      });
    }
    if (!(isMacOS() || isWindows())) {
      return null;
    }

    const settings = app.getLoginItemSettings();

    if (isMacOS()) {
      return { openAtLogin: settings.openAtLogin, status: settings.status };
    }

    return {
      openAtLogin: settings.openAtLogin,
      executableWillLaunchAtLogin: settings.executableWillLaunchAtLogin,
    };
  });

  // Only the main process selects a native settings URL. External links stay HTTP(S)-only.
  handleMainEvent(EVENTS.OPEN_LOGIN_ITEM_SETTINGS, async () => {
    if (isDevMode() || !(isMacOS() || isWindows())) {
      return false;
    }
    const url = isMacOS()
      ? 'x-apple.systempreferences:com.apple.LoginItems-Settings.extension'
      : 'ms-settings:startupapps';
    try {
      await shell.openExternal(url);
      return true;
    } catch {
      return false;
    }
  });

  /**
   * Toggle whether the window stays open when it loses focus.
   */
  onMainEvent(EVENTS.UPDATE_KEEP_WINDOW_ON_BLUR, (_, value: boolean) => {
    applyKeepWindowOnBlur(mb, value);
  });

  /**
   * Toggle the macOS window vibrancy material for the Glass design language.
   * Request/response so the renderer can await the material before clearing the
   * window's own background (avoids a black frame during the switch).
   */
  handleMainEvent(EVENTS.SET_WINDOW_VIBRANCY, (_, enabled: boolean) => {
    applyWindowVibrancy(mb, enabled);
    return undefined;
  });

  /**
   * Sync the native appearance with the app's color mode so the macOS vibrancy
   * material renders light/dark to match; without this, dark Glass gets a light
   * material and its light text becomes illegible.
   */
  handleMainEvent(EVENTS.SET_NATIVE_THEME, (_, source) => {
    nativeTheme.themeSource = source;
    return undefined;
  });
}
