import { app, systemPreferences } from 'electron';
import type { Menubar } from 'electron-menubar';

import { isMacOS } from '../../shared/platform';

import { WindowConfig } from '../config';
import type MenuBuilder from '../menu';
import { configureZoomShortcuts } from '../zoom';

let isQuitting = false;
let windowVibrancyEnabled = false;

/**
 * Reset module-level lifecycle flags. Module-level state is unavoidable
 * because `app.on(...)` listeners are registered once at startup; this
 * helper lets tests start each case from a clean slate.
 *
 * @internal
 */
export function __resetWindowLifecycleForTests(): void {
  isQuitting = false;
  windowVibrancyEnabled = false;
}

/**
 * Enable or disable the macOS window vibrancy material (the Glass design
 * language). No-op off macOS. The desired state is remembered so it can be
 * re-applied if `electron-menubar` rebuilds the window (see `configureWindowEvents`).
 */
export function applyWindowVibrancy(mb: Menubar, enabled: boolean): void {
  windowVibrancyEnabled = enabled;
  if (!isMacOS() || !mb.window || mb.window.isDestroyed()) {
    return;
  }
  mb.window.setVibrancy(enabled ? 'popover' : null);
  // Clear the window's own background so the vibrancy material can sample the
  // desktop; a prior Classic disable leaves it opaque, which would otherwise
  // block Glass on a runtime Classic → Glass switch. `#00000000` works without a
  // `transparent` window because the vibrancy view provides the translucency.
  // Restore an opaque backdrop for Classic once the material is removed.
  mb.window.setBackgroundColor(enabled ? '#00000000' : '#ffffff');
}

export function applyKeepWindowOnBlur(mb: Menubar, value: boolean): void {
  mb.setOption('hideOnBlur', !value);
}

/** Register once, before electron-menubar creates the preloaded window. */
export function configureWindowEvents(mb: Menubar, menuBuilder: MenuBuilder): void {
  // Native visibility changes and window destruction bypass electron-menubar's
  // automatic refresh of the cached Linux tray menu.
  const updateTray = (visible: boolean) => {
    menuBuilder.setWindowVisibility(visible);
    mb.refreshContextMenu();
  };

  mb.on('before-load', () => configurePopup(mb, updateTray));
  mb.on('after-close', () => updateTray(false));

  // macOS can skip BrowserWindow show/hide events for menubar popups.
  mb.on('after-show', () => {
    menuBuilder.setWindowVisibility(true);
    // Re-apply vibrancy in case the window was rebuilt since it was last set.
    applyWindowVibrancy(mb, windowVibrancyEnabled);
  });

  mb.on('after-hide', () => {
    menuBuilder.setWindowVisibility(false);
  });

  if (isMacOS()) {
    // AppKit sends these for the whole app, including unrelated windows.
    // Read the current popup rather than inferring its visibility from the event.
    const syncVisibility = () => {
      const win = mb.window;
      menuBuilder.setWindowVisibility(!!win && !win.isDestroyed() && win.isVisible());
    };
    for (const notification of [
      'NSApplicationDidHideNotification',
      'NSApplicationDidUnhideNotification',
      'NSWindowDidChangeOcclusionStateNotification',
    ]) {
      systemPreferences.subscribeLocalNotification(notification, syncVisibility);
    }
  }

  app.on('before-quit', () => {
    isQuitting = true;
  });

  /**
   * Safety net: if the WM tears down the window despite our `hideOnClose`
   * preventDefault (a known Wayland edge case), suppress the default
   * Electron quit so the tray icon stays put and `menubar` can recreate
   * the window on the next tray click.
   */
  app.on('window-all-closed', () => {
    if (!isQuitting) {
      return;
    }
    if (!isMacOS()) {
      app.quit();
    }
  });
}

/** WebContents and native window listeners belong to each replacement popup. */
function configurePopup(mb: Menubar, updateTray: (visible: boolean) => void): void {
  const win = mb.window;
  if (!win) {
    return;
  }

  win.on('show', () => updateTray(true));
  win.on('hide', () => updateTray(false));
  configureZoomShortcuts(mb);

  win.webContents.on('devtools-opened', () => {
    if (win.isDestroyed()) {
      return;
    }
    win.setSize(800, 600);
    win.center();
    win.resizable = true;
  });

  win.webContents.on('devtools-closed', () => {
    if (win.isDestroyed()) {
      return;
    }
    win.setSize(WindowConfig.width!, WindowConfig.height!);
    mb.recenterOnTray();
    win.resizable = false;
  });
}
