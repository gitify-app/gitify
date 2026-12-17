import type {
  IGitHubCliAccountsResult,
  IGitHubCliTokenRequest,
  IGitHubCliTokenResult,
  ISafeStorageDecryptResult,
  TrayIconAppearance,
  UpdatePreferences,
} from '../../../shared/events';

import useSettingsStore from '../../stores/useSettingsStore';

import { type Link, OpenPreference } from '../../types';

/**
 * Open a URL in the user's default browser.
 *
 * Only opens `http://` and `https://` URLs. The `openLinks` setting controls whether
 * the link opens in the foreground or background.
 *
 * @param url - The URL to open.
 */
export function openExternalLink(url: Link): void {
  const openPreference = useSettingsStore.getState().openLinks;

  if (/^https?:\/\//i.test(url)) {
    window.gitify.openExternalLink(url, openPreference === OpenPreference.FOREGROUND);
  }
}

/**
 * Returns the current application version string.
 *
 * @returns The version prefixed with `v`, or `dev` in development.
 */
export async function getAppVersion(): Promise<string> {
  return await window.gitify.app.version();
}

/**
 * Encrypts a plaintext string using the native Electron encryption bridge.
 *
 * @param value - The plaintext string to encrypt.
 * @returns Promise resolving to the encrypted string.
 */
export async function encryptValue(value: string): Promise<string> {
  return await window.gitify.encryptValue(value);
}

/**
 * Decrypts a previously encrypted string using the native Electron decryption bridge.
 *
 * @param value - The encrypted string to decrypt.
 * @returns The decrypted token and, when the OS keychain rotated keys, the
 * re-encrypted ciphertext to persist.
 */
export async function decryptValue(value: string): Promise<ISafeStorageDecryptResult> {
  return await window.gitify.decryptValue(value);
}

/**
 * Asks the locally installed GitHub CLI for the token it holds for a host.
 *
 * @param request - The host to read a token for, and the identity to address.
 * @returns The CLI token, or a classified failure with an optional detail line.
 */
export async function readGitHubCliToken(
  request: IGitHubCliTokenRequest,
): Promise<IGitHubCliTokenResult> {
  return await window.gitify.githubCliToken(request);
}

/**
 * Lists the identities the locally installed GitHub CLI holds for a host.
 *
 * @param hostname - The host to list identities for.
 * @returns The usable identities, or a classified failure.
 */
export async function listGitHubCliAccounts(hostname: string): Promise<IGitHubCliAccountsResult> {
  return await window.gitify.githubCliAccounts(hostname);
}

/**
 * Quit the application.
 */
export function quitApp(): void {
  window.gitify.app.quit();
}

/**
 * Show the main application window.
 */
export function showWindow(): void {
  window.gitify.app.show();
}

/**
 * Hide the main application window.
 */
export function hideWindow(): void {
  window.gitify.app.hide();
}

const autoLaunchRequests = new EventTarget();

export function onAutoLaunchRequest(refresh: () => void) {
  autoLaunchRequests.addEventListener('request', refresh);
  return () => autoLaunchRequests.removeEventListener('request', refresh);
}

/**
 * Enables or disables auto-launch of the application on system startup.
 *
 * @param value - `true` to enable auto-launch, `false` to disable.
 */
export function setAutoLaunch(value: boolean): void {
  window.gitify.setAutoLaunch(value);
  // Queue the status read after this IPC message, including during startup recovery.
  autoLaunchRequests.dispatchEvent(new Event('request'));
}

/**
 * Enables or disables keeping the window open when it loses focus.
 *
 * @param value - `true` to keep the window open on blur, `false` to hide.
 */
export function setKeepWindowOnBlur(value: boolean): void {
  window.gitify.setKeepWindowOnBlur(value);
}

export function setUpdatePreferences(value: UpdatePreferences): void {
  window.gitify.setUpdatePreferences(value);
}

/**
 * Set the idle tray icon appearance independently of the app theme.
 */
export function setTrayIconAppearance(value: TrayIconAppearance): void {
  window.gitify.tray.setAppearance(value);
}

/**
 * Switch the tray icon to an "active" variant when there are unread notifications.
 *
 * @param value - `true` to use the unread-active icon, `false` for the default.
 */
export function setUseUnreadActiveIcon(value: boolean): void {
  window.gitify.tray.useUnreadActiveIcon(value);
}

/**
 * Apply the global keyboard shortcut for toggling the app window.
 *
 * @param payload - Whether the shortcut is enabled and the Electron accelerator string.
 */
export async function applyKeyboardShortcut(payload: {
  enabled: boolean;
  accelerator: string;
}): Promise<{ success: boolean }> {
  return await window.gitify.applyKeyboardShortcut({
    enabled: payload.enabled,
    keyboardShortcut: payload.accelerator,
  });
}

/**
 * Updates the tray icon color based on the number of unread notifications.
 *
 * Passing a negative number will set the error state color.
 *
 * @param notificationsLength The number of unread notifications
 * @param isOnline Whether the application is currently online
 */
export function updateTrayColor(notificationsLength: number, isOnline: boolean): void {
  window.gitify.tray.updateColor(notificationsLength, isOnline);
}

/**
 * Updates the tray icon title.
 *
 * @param title The title to set on the tray icon
 */
export function updateTrayTitle(title: string): void {
  window.gitify.tray.updateTitle(title);
}

/**
 * Copies the specified text to the system clipboard.
 *
 * @param text - The text to copy to the clipboard.
 */
export async function copyToClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}
