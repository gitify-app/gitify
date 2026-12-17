import { contextBridge, webFrame } from 'electron';

import type { ConfigPatch, ConfigSnapshot } from '../shared/configuration';
import type {
  IGitHubCliTokenRequest,
  IKeyboardShortcut,
  INativeNotificationActionEvent,
  INativeNotificationClickEvent,
  INativeNotificationPayload,
  INativeNotificationRemovePayload,
  NativeThemeSource,
  TrayIconAppearance,
  UpdatePreferences,
  ZoomAction,
} from '../shared/events';
import { EVENTS } from '../shared/events';
import type { Language } from '../shared/i18n/types';
import { isLinux, isMacOS, isWindows } from '../shared/platform';

import { invokeMainEvent, onRendererEvent, sendMainEvent } from './utils';

/**
 * The Gitify Bridge API exposed to the renderer via `contextBridge`.
 *
 * Provides a safe, sandboxed interface for IPC communication between renderer and main.
 * Accessible as `window.gitify` in the renderer.
 */
export const api = {
  configuration: {
    initialize: (legacy: ConfigPatch) => invokeMainEvent(EVENTS.CONFIG_INITIALIZE, legacy),
    update: (patch: ConfigPatch, previous: ConfigPatch) =>
      invokeMainEvent(EVENTS.CONFIG_UPDATE, { patch, previous }),
    reload: () => invokeMainEvent(EVENTS.CONFIG_RELOAD),
    reset: () => invokeMainEvent(EVENTS.CONFIG_RESET),
    open: () => invokeMainEvent(EVENTS.CONFIG_OPEN),
    reveal: () => invokeMainEvent(EVENTS.CONFIG_REVEAL),
    onChange: (listener: (snapshot: ConfigSnapshot) => void) =>
      onRendererEvent(EVENTS.CONFIG_CHANGED, (_, snapshot) => listener(snapshot)),
  },
  language: {
    get: () => invokeMainEvent(EVENTS.LANGUAGE_GET),
    set: (language: Language) => invokeMainEvent(EVENTS.LANGUAGE_SET, language),
  },
  /**
   * Open a URL in the user's default browser.
   *
   * @param url - The URL to open.
   * @param openInForeground - When `true`, brings the browser to the foreground.
   */
  openExternalLink: (url: string, openInForeground: boolean) => {
    sendMainEvent(EVENTS.OPEN_EXTERNAL, {
      url: url,
      activate: openInForeground,
    });
  },

  /**
   * Encrypt a plaintext string using Electron's safe storage.
   *
   * @param value - The plaintext string to encrypt.
   * @returns A promise resolving to the encrypted string.
   */
  encryptValue: (value: string) => invokeMainEvent(EVENTS.SAFE_STORAGE_ENCRYPT, value),

  /**
   * Decrypt an encrypted string using Electron's safe storage.
   *
   * @param value - The encrypted string to decrypt.
   * @returns The decrypted token and, when the OS keychain rotated keys, the
   * re-encrypted ciphertext to persist.
   */
  decryptValue: (value: string) => invokeMainEvent(EVENTS.SAFE_STORAGE_DECRYPT, value),

  /**
   * Read the token the locally installed GitHub CLI holds for a host.
   *
   * @param request - Host to read the token for, and the identity to address.
   * @returns The CLI token, or a classified failure with an optional detail line.
   */
  githubCliToken: (request: IGitHubCliTokenRequest) =>
    invokeMainEvent(EVENTS.GITHUB_CLI_TOKEN, request),

  /**
   * List the identities the locally installed GitHub CLI holds for a host.
   *
   * @param hostname - Host to list identities for (e.g. `github.com`).
   * @returns The usable identities, or a classified failure.
   */
  githubCliAccounts: (hostname: string) => invokeMainEvent(EVENTS.GITHUB_CLI_ACCOUNTS, hostname),

  /**
   * Enable or disable launching the application at system login.
   *
   * @param value - `true` to enable auto-launch, `false` to disable.
   */
  setAutoLaunch: (value: boolean) =>
    sendMainEvent(EVENTS.UPDATE_AUTO_LAUNCH, {
      openAtLogin: value,
    }),

  /**
   * Read the operating system's actual login-item state.
   *
   * @returns The OS registration status, or null in development or on unsupported installations.
   */
  getLoginItemSettings: () => invokeMainEvent(EVENTS.GET_LOGIN_ITEM_SETTINGS),
  openLoginItemSettings: () => invokeMainEvent(EVENTS.OPEN_LOGIN_ITEM_SETTINGS),

  /**
   * Enable or disable keeping the window open when it loses focus.
   *
   * Implemented by setting the menubar `hideOnBlur` option to the inverse of
   * `value` (`mb.setOption('hideOnBlur', !value)`).
   *
   * @param value - `true` to keep the window open on blur, `false` to hide.
   */
  setKeepWindowOnBlur: (value: boolean) => sendMainEvent(EVENTS.UPDATE_KEEP_WINDOW_ON_BLUR, value),

  setUpdatePreferences: (value: UpdatePreferences) =>
    sendMainEvent(EVENTS.UPDATE_PREFERENCES, value),
  getUpdateManager: () => invokeMainEvent(EVENTS.UPDATE_MANAGER),

  /**
   * Enable or disable the macOS window vibrancy material for Glass. Resolves once
   * the material has been applied so the renderer can order the visual switch.
   *
   * @param enabled - `true` to enable the vibrancy material, `false` to remove it.
   */
  setWindowVibrancy: (enabled: boolean) => invokeMainEvent(EVENTS.SET_WINDOW_VIBRANCY, enabled),

  /**
   * Sync the native window appearance (`nativeTheme.themeSource`) with the app's
   * color mode, so the macOS vibrancy material renders light/dark to match —
   * otherwise dark Glass gets a light material and its light text washes out.
   *
   * @param source - The native appearance to apply.
   */
  setNativeTheme: (source: NativeThemeSource) => invokeMainEvent(EVENTS.SET_NATIVE_THEME, source),

  /**
   * Apply the global keyboard shortcut for toggling the app window visibility.
   *
   * @param payload - Whether the shortcut is enabled and the Electron accelerator string.
   * @returns Whether registration succeeded (when enabled).
   */
  applyKeyboardShortcut: (payload: IKeyboardShortcut) =>
    invokeMainEvent(EVENTS.UPDATE_KEYBOARD_SHORTCUT, payload),

  /** Tray icon controls. */
  tray: {
    /**
     * Update the tray icon color based on unread notification count.
     *
     * Pass a negative number to set the error state color.
     *
     * @param notificationsCount - Number of unread notifications.
     * @param isOnline - Whether the application is currently online.
     */
    updateColor: (notificationsCount = 0, isOnline = true) => {
      sendMainEvent(EVENTS.UPDATE_ICON_COLOR, { notificationsCount, isOnline });
    },

    /**
     * Update the tray icon title (the text shown next to the icon).
     *
     * @param title - The title string to display. Pass an empty string to clear it.
     */
    updateTitle: (title = '') => sendMainEvent(EVENTS.UPDATE_ICON_TITLE, title),

    /**
     * Set the idle tray icon appearance independently of the app theme.
     *
     * @param value - The idle icon appearance to use.
     */
    setAppearance: (value: TrayIconAppearance) =>
      sendMainEvent(EVENTS.SET_TRAY_ICON_APPEARANCE, value),

    /**
     * Switch the tray icon to an "active" variant when there are unread notifications.
     *
     * @param value - `true` to use the unread-active icon, `false` for the default.
     */
    useUnreadActiveIcon: (value: boolean) => sendMainEvent(EVENTS.USE_UNREAD_ACTIVE_ICON, value),
  },

  /**
   * Resolve the absolute file path of the notification sound asset.
   *
   * @returns A promise resolving to the sound file path.
   */
  notificationSoundPath: () => invokeMainEvent(EVENTS.NOTIFICATION_SOUND_PATH),

  /**
   * Resolve the absolute directory path of the bundled Twemoji assets.
   *
   * @returns A promise resolving to the Twemoji directory path.
   */
  twemojiDirectory: () => invokeMainEvent(EVENTS.TWEMOJI_DIRECTORY),

  /** Platform detection helpers. */
  platform: {
    /** Returns `true` when running on Linux. */
    isLinux: () => isLinux(),

    /** Returns `true` when running on macOS. */
    isMacOS: () => isMacOS(),

    /** Returns `true` when running on Windows. */
    isWindows: () => isWindows(),
  },

  /** Application window and lifecycle controls. */
  app: {
    /** Hide the application window. */
    hide: () => sendMainEvent(EVENTS.WINDOW_HIDE),

    /** Show and focus the application window. */
    show: () => sendMainEvent(EVENTS.WINDOW_SHOW),

    /** Quit the application. */
    quit: () => sendMainEvent(EVENTS.QUIT),

    /**
     * Return the application version string.
     *
     * Returns `"dev"` in development mode; otherwise returns `"v<semver>"`
     * retrieved from the main process.
     *
     * @returns A promise resolving to the version string.
     */
    version: async () => {
      if (process.env.NODE_ENV === 'development') {
        return 'dev';
      }

      const version = await invokeMainEvent(EVENTS.VERSION);

      return `v${version}`;
    },
  },

  /** Electron `webFrame` zoom controls. */
  zoom: {
    /**
     * Return the current Electron zoom level.
     *
     * @returns The current zoom level (0 = 100%).
     */
    getLevel: () => webFrame.getZoomLevel(),

    /**
     * Set the Electron zoom level.
     *
     * @param zoomLevel - The zoom level to apply (0 = 100%).
     */
    setLevel: (zoomLevel: number) => webFrame.setZoomLevel(zoomLevel),
  },

  /**
   * Register a callback invoked when the main process requests an app reset.
   *
   * @param callback - Called when the reset event is received.
   * @returns A function that removes the listener.
   */
  onResetApp: (callback: () => void) => {
    return onRendererEvent(EVENTS.RESET_APP, () => callback());
  },

  /**
   * Register a callback invoked when the system wakes from sleep or the user
   * unlocks their screen.
   *
   * Use this to refetch stale data and re-sync online/offline state without
   * waiting for the next scheduled poll interval.
   *
   * @param callback - Called with no arguments on every wake event.
   * @returns A function that removes the listener.
   */
  onSystemWake: (callback: () => void) => {
    return onRendererEvent(EVENTS.SYSTEM_WAKE, () => callback());
  },

  /**
   * Register a callback invoked when the system is about to sleep or the screen
   * locks.
   *
   * Use this to pause polling until the matching wake/unlock event.
   *
   * @param callback - Called with no arguments on every sleep event.
   * @returns A function that removes the listener.
   */
  onSystemSleep: (callback: () => void) => {
    return onRendererEvent(EVENTS.SYSTEM_SLEEP, () => callback());
  },

  /**
   * Register a callback invoked when a native zoom shortcut is pressed.
   *
   * The main process intercepts `Cmd/Ctrl` + `+`, `-` and `0` so the renderer
   * can apply the configured zoom step and minimum / maximum bounds.
   *
   * @param callback - Called with the requested zoom action.
   * @returns A function that removes the listener.
   */
  onZoom: (callback: (action: ZoomAction) => void) => {
    return onRendererEvent(EVENTS.ZOOM, (_event, action) => callback(action));
  },

  /**
   * Operating-system notification controls.
   */
  nativeNotifications: {
    /**
     * Publish one structured notification through the main process.
     *
     * @param payload - The notification to publish.
     */
    show: (payload: INativeNotificationPayload) =>
      sendMainEvent(EVENTS.NATIVE_NOTIFICATION_SHOW, payload),

    /**
     * Remove published notifications by identity.
     *
     * @param payload - The identities to remove.
     */
    remove: (payload: INativeNotificationRemovePayload) =>
      sendMainEvent(EVENTS.NATIVE_NOTIFICATION_REMOVE, payload),

    /** Remove every notification published by this app. */
    removeAll: () => sendMainEvent(EVENTS.NATIVE_NOTIFICATION_REMOVE_ALL),

    /** Tell the main process the renderer action/click listeners are mounted. */
    notifyReady: () => sendMainEvent(EVENTS.NATIVE_NOTIFICATION_READY),

    /**
     * Register a callback for an activated notification action.
     *
     * @param callback - Called with the activated action.
     * @returns A function that removes the listener.
     */
    onAction: (callback: (payload: INativeNotificationActionEvent) => void) => {
      return onRendererEvent(EVENTS.NATIVE_NOTIFICATION_ACTION, (_, payload) => callback(payload));
    },

    /**
     * Register a callback for a notification body click.
     *
     * @param callback - Called with the clicked notification.
     * @returns A function that removes the listener.
     */
    onClick: (callback: (payload: INativeNotificationClickEvent) => void) => {
      return onRendererEvent(EVENTS.NATIVE_NOTIFICATION_CLICK, (_, payload) => callback(payload));
    },
  },
};

/**
 * Use `contextBridge` APIs to expose Electron APIs to renderer.
 * Context isolation is always enabled in this app
 */
try {
  contextBridge.exposeInMainWorld('gitify', api);
} catch (error) {
  // oxlint-disable-next-line no-console -- preload environment is strictly sandboxed
  console.error('[preload] Failed to expose Gitify Bridge API to renderer', error);
}
