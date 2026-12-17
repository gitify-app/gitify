import { app } from 'electron';

import { logInfo } from '../shared/logger';

/**
 * Force the X11 Ozone backend when the user has opted in.
 *
 * Must run before the app is ready. Electron 38+ defaults the platform hint to
 * `auto`, so a Wayland session gets a native Wayland client, where the
 * compositor owns window placement and the tray reports no coordinates. The
 * popup then opens centre-screen instead of under the tray icon. Running under
 * XWayland restores tray-anchored positioning at the cost of native Wayland
 * scaling, so it stays opt-in.
 */
export function applyOzonePlatform(enabled: boolean): void {
  if (process.platform !== 'linux' || !enabled) {
    return;
  }

  app.commandLine.appendSwitch('ozone-platform', 'x11');
  // Chromium skips Vulkan under Wayland because the two are incompatible, then
  // initialises it once X11 is in play. On the NVIDIA proprietary driver that
  // segfaults the GPU process, leaving the tray icon clickable but no window
  // painted. Disabling Vulkan keeps the rest of GPU acceleration intact, which
  // `--disable-gpu` would not.
  app.commandLine.appendSwitch('disable-features', 'Vulkan');
  logInfo(
    'applyOzonePlatform',
    'X11 backend enabled, forcing --ozone-platform=x11 --disable-features=Vulkan',
  );
}
