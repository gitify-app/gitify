import type { Language, LanguageState } from './i18n/types';

import type { ConfigPatch, ConfigSnapshot } from './configuration';
import { TRAY_APPEARANCES, UPDATE_MODES } from './configValues';

const P = 'gitify:' as const;

/**
 * IPC event name constants for all Electron main ↔ renderer communication channels.
 * Each value is prefixed with `gitify:` to prevent collisions.
 */
export const EVENTS = {
  CONFIG_INITIALIZE: `${P}config-initialize`,
  CONFIG_UPDATE: `${P}config-update`,
  CONFIG_RELOAD: `${P}config-reload`,
  CONFIG_RESET: `${P}config-reset`,
  CONFIG_OPEN: `${P}config-open`,
  CONFIG_REVEAL: `${P}config-reveal`,
  CONFIG_CHANGED: `${P}config-changed`,
  LANGUAGE_GET: `${P}language-get`,
  LANGUAGE_SET: `${P}language-set`,
  QUIT: `${P}quit`,
  WINDOW_SHOW: `${P}window-show`,
  WINDOW_HIDE: `${P}window-hide`,
  VERSION: `${P}version`,
  UPDATE_ICON_COLOR: `${P}update-icon-color`,
  UPDATE_ICON_TITLE: `${P}update-icon-title`,
  SET_TRAY_ICON_APPEARANCE: `${P}set-tray-icon-appearance`,
  USE_UNREAD_ACTIVE_ICON: `${P}use-unread-active-icon`,
  UPDATE_KEYBOARD_SHORTCUT: `${P}update-keyboard-shortcut`,
  UPDATE_AUTO_LAUNCH: `${P}update-auto-launch`,
  GET_LOGIN_ITEM_SETTINGS: `${P}get-login-item-settings`,
  OPEN_LOGIN_ITEM_SETTINGS: `${P}open-login-item-settings`,
  UPDATE_KEEP_WINDOW_ON_BLUR: `${P}update-keep-window-on-blur`,
  UPDATE_PREFERENCES: `${P}update-preferences`,
  UPDATE_MANAGER: `${P}update-manager`,
  SET_WINDOW_VIBRANCY: `${P}set-window-vibrancy`,
  SET_NATIVE_THEME: `${P}set-native-theme`,
  SAFE_STORAGE_ENCRYPT: `${P}safe-storage-encrypt`,
  SAFE_STORAGE_DECRYPT: `${P}safe-storage-decrypt`,
  GITHUB_CLI_TOKEN: `${P}github-cli-token`,
  GITHUB_CLI_ACCOUNTS: `${P}github-cli-accounts`,
  NOTIFICATION_SOUND_PATH: `${P}notification-sound-path`,
  OPEN_EXTERNAL: `${P}open-external`,
  RESET_APP: `${P}reset-app`,
  TWEMOJI_DIRECTORY: `${P}twemoji-directory`,
  SYSTEM_WAKE: `${P}system-wake`,
  SYSTEM_SLEEP: `${P}system-sleep`,
  NATIVE_NOTIFICATION_SHOW: `${P}native-notification-show`,
  NATIVE_NOTIFICATION_REMOVE: `${P}native-notification-remove`,
  NATIVE_NOTIFICATION_REMOVE_ALL: `${P}native-notification-remove-all`,
  NATIVE_NOTIFICATION_READY: `${P}native-notification-ready`,
  NATIVE_NOTIFICATION_ACTION: `${P}native-notification-action`,
  NATIVE_NOTIFICATION_CLICK: `${P}native-notification-click`,
  ZOOM: `${P}zoom`,
} as const;

/** Union type of all valid IPC event name strings. */
export type EventType = (typeof EVENTS)[keyof typeof EVENTS];

/** Native appearance source, mirrors Electron's `nativeTheme.themeSource`. */
export type NativeThemeSource = 'system' | 'light' | 'dark';

export type AutomaticUpdates = (typeof UPDATE_MODES)[number];

export interface UpdatePreferences {
  automaticUpdates: AutomaticUpdates;
  showUpdateNotifications: boolean;
}

/**
 * A package manager that owns updates for an installation. `packager` means a
 * package opted in through the resource marker or environment variable.
 */
export type UpdateManager = 'Scoop' | 'Flatpak' | 'Snap' | 'packager';

export function isAutomaticUpdates(value: unknown): value is AutomaticUpdates {
  return UPDATE_MODES.some((mode) => mode === value);
}

export type TrayIconAppearance = (typeof TRAY_APPEARANCES)[number];

/** Zoom direction triggered by an application keyboard shortcut. */
export type ZoomAction = 'in' | 'out' | 'reset';

export function isTrayIconAppearance(value: unknown): value is TrayIconAppearance {
  return TRAY_APPEARANCES.some((appearance) => appearance === value);
}

/** Payload for the `UPDATE_AUTO_LAUNCH` event. */
export interface IAutoLaunch {
  openAtLogin: boolean;
}

/** macOS login-item registration status reported by Electron. */
export type LoginItemStatus = 'not-registered' | 'enabled' | 'requires-approval' | 'not-found';

/**
 * Platform-neutral snapshot of the operating system's login-item state.
 *
 * `status` is populated on macOS and `executableWillLaunchAtLogin` on Windows.
 */
export interface ILoginItemSettings {
  openAtLogin: boolean;
  status?: LoginItemStatus;
  executableWillLaunchAtLogin?: boolean;
}

/** Payload for the `UPDATE_KEYBOARD_SHORTCUT` event. */
export interface IKeyboardShortcut {
  enabled: boolean;
  keyboardShortcut: string;
}

/** Result of applying the global open/close Gitify shortcut in the main process. */
export interface IKeyboardShortcutResult {
  success: boolean;
}

/** Payload for the `OPEN_EXTERNAL` event. */
export interface IOpenExternal {
  url: string;
  activate: boolean;
}

/** Payload for the `UPDATE_ICON_COLOR` event. */
export interface ITrayColorUpdate {
  notificationsCount: number;
  isOnline: boolean;
}

/**
 * Result of decrypting a value via Electron's safe storage.
 *
 * `reEncryptedToken` is set when the OS keychain rotated keys during decrypt
 * (signaled by `safeStorage.decryptStringAsync`'s `shouldReEncrypt` flag).
 * Callers that persist the original ciphertext should overwrite it with the
 * new value so future sessions stay aligned with the active keychain key.
 */
export interface ISafeStorageDecryptResult {
  token: string;
  reEncryptedToken?: string;
}

/** Why the GitHub CLI could not provide a token. */
export type GitHubCliTokenError =
  | 'GH_NOT_FOUND'
  | 'GH_NOT_AUTHENTICATED'
  | 'GH_TIMED_OUT'
  | 'GH_FAILED';

/**
 * Result of asking the locally installed GitHub CLI for the token it holds for
 * a host. `detail` carries the CLI's own first line of stderr, when it has one.
 */
export type IGitHubCliTokenResult =
  | { token: string; error?: never; detail?: never }
  | { token?: never; error: GitHubCliTokenError; detail?: string };

/**
 * An identity the GitHub CLI can resolve a credential for: a stored account
 * addressed by login, or the credential supplied through the CLI's environment.
 */
export type GitHubCliIdentity = { kind: 'account'; login: string } | { kind: 'environment' };

/**
 * One identity the GitHub CLI reports for a host. `active` mirrors the CLI's
 * own notion of the account it currently treats as active.
 */
export interface IGitHubCliAccount {
  identity: GitHubCliIdentity;
  active: boolean;
}

/** Why the GitHub CLI could not list its identities for a host. */
export type GitHubCliAccountsError =
  | 'GH_NOT_FOUND'
  | 'GH_NOT_AUTHENTICATED'
  | 'GH_ACCOUNTS_UNSUPPORTED'
  | 'GH_TIMED_OUT'
  | 'GH_FAILED';

/**
 * Result of listing the identities the GitHub CLI holds for a host. An empty
 * list is a normal answer, not an error; `detail` carries the CLI's own first
 * line of stderr when it has one.
 */
export type IGitHubCliAccountsResult =
  | { accounts: IGitHubCliAccount[]; error?: never; detail?: never }
  | { accounts?: never; error: GitHubCliAccountsError; detail?: string };

/**
 * Request for one of the GitHub CLI's credentials. Omitting `identity` asks for
 * the CLI's active account, which is how pre-pinning accounts keep working.
 */
export interface IGitHubCliTokenRequest {
  hostname: string;
  identity?: GitHubCliIdentity;
}

/** A structured request to publish an operating-system notification. */
export interface INativeNotificationPayload {
  /** Short, opaque identity for this notification. */
  id: string;
  title: string;
  /** macOS subtitle. Other platforms append it to the body. */
  subtitle?: string;
  body: string;
  /** Translated label for the single Mark as read action, when offered. */
  actionLabel?: string;
}

/** Payload for removing published notifications. */
export interface INativeNotificationRemovePayload {
  ids: string[];
}

/** An action was activated on an operating-system notification. */
export interface INativeNotificationActionEvent {
  id: string;
}

/** A notification body click. An empty identity is a generic app activation. */
export interface INativeNotificationClickEvent {
  id: string;
}

/** Shape of a single event contract: a request payload and a response payload. */
type Contract = { request: unknown; response: unknown };

/**
 * Type-level guard that forces every event in `EVENTS` to have a contract entry.
 * If a key is missing, this constraint fails at compile time.
 */
type AssertEventCoverage<T extends Record<EventType, Contract>> = T;

/**
 * Compile-time contract for every IPC event: request payload type and response type.
 *
 * - For `handle`/`invoke` pairs, `response` is the return type the renderer awaits.
 * - For fire-and-forget events (`send`/`on`), `response` is `undefined`.
 * - For events with no payload, `request` is `undefined`.
 */
export type EventContracts = AssertEventCoverage<{
  [EVENTS.CONFIG_INITIALIZE]: { request: ConfigPatch; response: ConfigSnapshot };
  [EVENTS.CONFIG_UPDATE]: {
    request: { patch: ConfigPatch; previous: ConfigPatch };
    response: ConfigSnapshot;
  };
  [EVENTS.CONFIG_RELOAD]: { request: undefined; response: ConfigSnapshot };
  [EVENTS.CONFIG_RESET]: { request: undefined; response: ConfigSnapshot };
  [EVENTS.CONFIG_OPEN]: { request: undefined; response: boolean };
  [EVENTS.CONFIG_REVEAL]: { request: undefined; response: boolean };
  [EVENTS.CONFIG_CHANGED]: { request: ConfigSnapshot; response: undefined };
  [EVENTS.LANGUAGE_GET]: { request: undefined; response: LanguageState };
  [EVENTS.LANGUAGE_SET]: { request: Language; response: LanguageState };
  [EVENTS.QUIT]: { request: undefined; response: undefined };
  [EVENTS.WINDOW_SHOW]: { request: undefined; response: undefined };
  [EVENTS.WINDOW_HIDE]: { request: undefined; response: undefined };
  [EVENTS.VERSION]: { request: undefined; response: string };
  [EVENTS.UPDATE_ICON_COLOR]: { request: ITrayColorUpdate; response: undefined };
  [EVENTS.UPDATE_ICON_TITLE]: { request: string; response: undefined };
  [EVENTS.SET_TRAY_ICON_APPEARANCE]: { request: TrayIconAppearance; response: undefined };
  [EVENTS.USE_UNREAD_ACTIVE_ICON]: { request: boolean; response: undefined };
  [EVENTS.UPDATE_KEYBOARD_SHORTCUT]: {
    request: IKeyboardShortcut;
    response: IKeyboardShortcutResult;
  };
  [EVENTS.UPDATE_AUTO_LAUNCH]: { request: IAutoLaunch; response: undefined };
  [EVENTS.GET_LOGIN_ITEM_SETTINGS]: {
    request: undefined;
    response: ILoginItemSettings | null;
  };
  [EVENTS.OPEN_LOGIN_ITEM_SETTINGS]: { request: undefined; response: boolean };
  [EVENTS.UPDATE_KEEP_WINDOW_ON_BLUR]: {
    request: boolean;
    response: undefined;
  };
  [EVENTS.UPDATE_MANAGER]: { request: undefined; response: UpdateManager | null };
  [EVENTS.UPDATE_PREFERENCES]: {
    request: UpdatePreferences;
    response: undefined;
  };
  [EVENTS.SET_WINDOW_VIBRANCY]: { request: boolean; response: undefined };
  [EVENTS.SET_NATIVE_THEME]: { request: NativeThemeSource; response: undefined };
  [EVENTS.SAFE_STORAGE_ENCRYPT]: { request: string; response: string };
  [EVENTS.SAFE_STORAGE_DECRYPT]: {
    request: string;
    response: ISafeStorageDecryptResult;
  };
  [EVENTS.GITHUB_CLI_TOKEN]: {
    request: IGitHubCliTokenRequest;
    response: IGitHubCliTokenResult;
  };
  [EVENTS.GITHUB_CLI_ACCOUNTS]: {
    request: string;
    response: IGitHubCliAccountsResult;
  };
  [EVENTS.NOTIFICATION_SOUND_PATH]: { request: undefined; response: string };
  [EVENTS.OPEN_EXTERNAL]: { request: IOpenExternal; response: undefined };
  [EVENTS.RESET_APP]: { request: undefined; response: undefined };
  [EVENTS.TWEMOJI_DIRECTORY]: { request: undefined; response: string };
  [EVENTS.SYSTEM_WAKE]: { request: undefined; response: undefined };
  [EVENTS.SYSTEM_SLEEP]: { request: undefined; response: undefined };
  [EVENTS.NATIVE_NOTIFICATION_SHOW]: {
    request: INativeNotificationPayload;
    response: undefined;
  };
  [EVENTS.NATIVE_NOTIFICATION_REMOVE]: {
    request: INativeNotificationRemovePayload;
    response: undefined;
  };
  [EVENTS.NATIVE_NOTIFICATION_REMOVE_ALL]: { request: undefined; response: undefined };
  [EVENTS.NATIVE_NOTIFICATION_READY]: { request: undefined; response: undefined };
  [EVENTS.NATIVE_NOTIFICATION_ACTION]: {
    request: INativeNotificationActionEvent;
    response: undefined;
  };
  [EVENTS.NATIVE_NOTIFICATION_CLICK]: {
    request: INativeNotificationClickEvent;
    response: undefined;
  };
  [EVENTS.ZOOM]: { request: ZoomAction; response: undefined };
}>;

/** Request payload type for a given event. */
export type EventRequest<E extends EventType> = EventContracts[E]['request'];

/** Response payload type for a given event. */
export type EventResponse<E extends EventType> = EventContracts[E]['response'];

/**
 * Variadic args helper: yields `[]` when the event has no request payload,
 * otherwise `[request]`. Lets callers write `send(EVENTS.QUIT)` instead of
 * `send(EVENTS.QUIT, undefined)`.
 */
export type EventArgs<E extends EventType> = [EventRequest<E>] extends [undefined]
  ? []
  : [EventRequest<E>];
