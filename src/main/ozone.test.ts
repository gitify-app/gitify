import { applyOzonePlatform } from './ozone';
const appendSwitchMock = vi.fn();
vi.mock('electron', () => ({
  app: { commandLine: { appendSwitch: (...a: unknown[]) => appendSwitchMock(...a) } },
}));
vi.mock('../shared/logger', () => ({ logInfo: vi.fn() }));

/** Swap `process.platform`, which is read-only on the real process object. */
function setPlatform(platform: NodeJS.Platform): void {
  Object.defineProperty(process, 'platform', { value: platform, configurable: true });
}

describe('main/ozone.ts', () => {
  const realPlatform = process.platform;

  afterEach(() => setPlatform(realPlatform));

  describe('applyOzonePlatform', () => {
    it('forces x11 on Linux when enabled', () => {
      setPlatform('linux');
      applyOzonePlatform(true);

      expect(appendSwitchMock).toHaveBeenCalledWith('ozone-platform', 'x11');
    });

    it('disables Vulkan alongside x11', () => {
      setPlatform('linux');
      applyOzonePlatform(true);

      // Vulkan on X11 segfaults the GPU process on the NVIDIA proprietary
      // driver, so the popup never paints. Both switches have to travel
      // together or the setting trades a misplaced window for no window.
      expect(appendSwitchMock).toHaveBeenCalledWith('disable-features', 'Vulkan');
    });

    it('leaves the platform alone on Linux when disabled', () => {
      setPlatform('linux');

      applyOzonePlatform(false);

      // Wayland users keep Vulkan; the switch is only a companion to X11.
      expect(appendSwitchMock).not.toHaveBeenCalled();
    });

    it('never forces x11 off Linux, even with a shared preference', () => {
      // A preference copied between machines, or left by a previous Linux install
      // sharing a synced profile, must not affect macOS or Windows.
      setPlatform('darwin');
      applyOzonePlatform(true);

      expect(appendSwitchMock).not.toHaveBeenCalled();
    });
  });
});
