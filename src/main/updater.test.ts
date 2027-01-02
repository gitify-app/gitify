import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { dialog, shell } from 'electron';
import type { Menubar } from 'electron-menubar';

import { APPLICATION } from '../shared/constants';
import { logError, logInfo } from '../shared/logger';
import { isMacOS } from '../shared/platform';

vi.mock('../shared/platform', () => ({ isMacOS: vi.fn() }));

vi.mock('../shared/logger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../shared/logger')>();
  return {
    ...actual,
    logInfo: vi.fn(),
    logError: vi.fn(),
  };
});

import { i18n } from './language';
import { linuxAutostart } from './linux-autostart';
import MenuBuilder from './menu';
import AppUpdater from './updater';

// Mock electron-updater with an EventEmitter-like interface
type UpdateDownloadedEvent = {
  releaseName?: string | null;
  version?: string;
  releaseNotes?: string | null;
};
type ListenerArgs = UpdateDownloadedEvent | object | string | undefined;
type Listener = (arg: ListenerArgs) => void;
type ListenerMap = Record<string, Listener[]>;
const listeners: ListenerMap = {};
const notify = vi.fn();
const notificationOptions = vi.fn();
let beforeQuit: (event: { preventDefault: () => void }) => void;

vi.mock('electron-updater', () => ({
  autoUpdater: {
    on: vi.fn((event: string, cb: Listener) => {
      if (!listeners[event]) {
        listeners[event] = [];
      }
      listeners[event].push(cb);
      return this;
    }),
    checkForUpdates: vi.fn().mockResolvedValue(undefined),
    quitAndInstall: vi.fn(),
  },
}));

// Mock electron (dialog + basic Menu API used by MenuBuilder constructor)
vi.mock('electron', () => {
  class MenuItem {
    constructor(opts: unknown) {
      Object.assign(this, opts);
    }
  }
  return {
    dialog: {
      showMessageBox: vi.fn(),
    } satisfies Pick<Electron.Dialog, 'showMessageBox'>,
    Notification: class {
      constructor(options: Electron.NotificationConstructorOptions) {
        notificationOptions(options);
      }
      show = notify;
    },
    MenuItem,
    Menu: {
      buildFromTemplate: vi.fn(),
    } satisfies Pick<typeof Electron.Menu, 'buildFromTemplate'>,
    shell: {
      openExternal: vi.fn(),
    } satisfies Pick<Electron.Shell, 'openExternal'>,
  };
});

// Utility to emit mocked autoUpdater events
const emit = (event: string, arg?: ListenerArgs) => {
  (listeners[event] || []).forEach((cb) => {
    cb(arg);
  });
};

// Re-import autoUpdater after mocking
import { autoUpdater } from 'electron-updater';

import { CancellationToken } from 'electron-updater/out/types';

describe('main/updater.ts', () => {
  let menubar: Menubar;
  class TestMenuBuilder extends MenuBuilder {
    public override setAutomaticUpdatesEnabled = vi.fn();
    public override setCheckForUpdatesMenuEnabled = vi.fn();
    public override setNoUpdateAvailableMenuVisibility = vi.fn();
    public override setDownloadingUpdateMenuVisibility = vi.fn();
    public override setUpdateReadyForInstallMenuVisibility = vi.fn();
  }

  let menuBuilder: TestMenuBuilder;
  let updater: AppUpdater;

  beforeEach(async () => {
    i18n.off('languageChanged');
    await i18n.changeLanguage('en');
    vi.mocked(isMacOS).mockReturnValue(false);
    for (const k of Object.keys(listeners)) {
      delete listeners[k];
    }

    menubar = {
      app: {
        isPackaged: true,
        on: vi.fn((_event: string, callback: typeof beforeQuit) => {
          beforeQuit = callback;
        }),
      },
      tray: { setToolTip: vi.fn() },
    } as unknown as Menubar;

    menuBuilder = new TestMenuBuilder(menubar);
    updater = new AppUpdater(menubar, menuBuilder);
  });

  it('keeps an enabled startup entry through a versioned AppImage update', async ({
    onTestFinished,
  }) => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'gitify-update-'));
    onTestFinished(async () => {
      vi.unstubAllEnvs();
      await rm(directory, { recursive: true, force: true });
    });
    const previous = path.join(directory, 'Gitify-8.3.0.AppImage');
    const next = path.join(directory, 'Gitify-8.4.0.AppImage');
    vi.stubEnv('APPIMAGE', previous);
    vi.stubEnv('XDG_CONFIG_HOME', directory);
    const file = path.join(directory, 'autostart', 'gitify.desktop');
    const startup = (await linuxAutostart(process.execPath, process.execPath, {
      APPIMAGE: previous,
      XDG_CONFIG_HOME: directory,
    }))!;
    await updater.setAutomaticUpdatesEnabled(true);
    await startup.set(true);
    const original = await readFile(file, 'utf8');
    emit('appimage-filename-updated', next);
    expect(await readFile(file, 'utf8')).toBe(original.replace('8.3.0', '8.4.0'));
    for (const untouched of [
      original + 'Hidden=true\n',
      original.replace('8.3.0', '8.2.0'),
      original.replace('X-Gitify-Autostart=true', ''),
    ]) {
      await writeFile(file, untouched);
      emit('appimage-filename-updated', next);
      expect(await readFile(file, 'utf8')).toBe(untouched);
    }
  });

  it('refreshes pending progress on language events without repeating an existing prompt', async () => {
    vi.mocked(dialog.showMessageBox).mockResolvedValue({ response: 1, checkboxChecked: false });
    await updater.setAutomaticUpdatesEnabled(true);
    emit('download-progress', { percent: 37.25 });
    expect(menubar.tray.setToolTip).toHaveBeenLastCalledWith('Gitify\nDownloading update: 37.25%');
    vi.mocked(menubar.tray.setToolTip).mockClear();
    await i18n.changeLanguage('en');
    expect(menubar.tray.setToolTip).toHaveBeenLastCalledWith('Gitify\nDownloading update: 37.25%');
    emit('update-downloaded', { version: '1.2.3' });
    expect(notificationOptions).toHaveBeenLastCalledWith({
      title: 'A new update is ready to install',
      body: 'Gitify 1.2.3 has been downloaded and will be installed on exit.',
    });
    expect(dialog.showMessageBox).toHaveBeenLastCalledWith(
      expect.objectContaining({
        buttons: ['Restart', 'Later', 'Release notes'],
        title: 'Application Update',
      }),
    );
    await i18n.changeLanguage('en');
    emit('update-downloaded', { version: '1.2.3' });
    expect(dialog.showMessageBox).toHaveBeenCalledTimes(1);
    expect(autoUpdater.quitAndInstall).not.toHaveBeenCalled();
  });

  it('retranslates pending progress and new dialogs without repeating an existing prompt in Simplified Chinese', async () => {
    vi.mocked(dialog.showMessageBox).mockResolvedValue({ response: 1, checkboxChecked: false });
    await updater.setAutomaticUpdatesEnabled(true);
    emit('download-progress', { percent: 37.25 });
    expect(menubar.tray.setToolTip).toHaveBeenLastCalledWith('Gitify\nDownloading update: 37.25%');
    await i18n.changeLanguage('zh-Hans');
    expect(menubar.tray.setToolTip).toHaveBeenLastCalledWith('Gitify\n正在下载更新：37.25%');
    emit('update-downloaded', { version: '1.2.3' });
    expect(notificationOptions).toHaveBeenLastCalledWith({
      title: '更新已准备就绪',
      body: 'Gitify 1.2.3 已下载，将在退出时安装。',
    });
    expect(dialog.showMessageBox).toHaveBeenLastCalledWith(
      expect.objectContaining({ buttons: ['重启', '稍后', '发布说明'], title: '应用更新' }),
    );
    await i18n.changeLanguage('en');
    emit('update-downloaded', { version: '1.2.3' });
    expect(dialog.showMessageBox).toHaveBeenCalledTimes(1);
    expect(autoUpdater.quitAndInstall).not.toHaveBeenCalled();
  });

  it('retranslates pending progress and new dialogs without repeating an existing prompt in Japanese', async () => {
    vi.mocked(dialog.showMessageBox).mockResolvedValue({ response: 1, checkboxChecked: false });
    await updater.setAutomaticUpdatesEnabled(true);
    emit('download-progress', { percent: 37.25 });
    expect(menubar.tray.setToolTip).toHaveBeenLastCalledWith('Gitify\nDownloading update: 37.25%');
    await i18n.changeLanguage('ja');
    expect(menubar.tray.setToolTip).toHaveBeenLastCalledWith(
      'Gitify\nアップデートをダウンロード中: 37.25%',
    );
    emit('update-downloaded', { version: '1.2.3' });
    expect(notificationOptions).toHaveBeenLastCalledWith({
      title: '新しいアップデートのインストール準備ができました',
      body: 'Gitify 1.2.3 をダウンロードしました。終了時にインストールされます。',
    });
    expect(dialog.showMessageBox).toHaveBeenLastCalledWith(
      expect.objectContaining({
        buttons: ['再起動', '後で', 'リリースノート'],
        title: 'アプリのアップデート',
      }),
    );
    await i18n.changeLanguage('en');
    emit('update-downloaded', { version: '1.2.3' });
    expect(dialog.showMessageBox).toHaveBeenCalledTimes(1);
    expect(autoUpdater.quitAndInstall).not.toHaveBeenCalled();
  });

  it('does not restore disabled update progress after changing language', async () => {
    await updater.setAutomaticUpdatesEnabled(true);
    emit('download-progress', { percent: 37.25 });
    await updater.setAutomaticUpdatesEnabled(false);
    await i18n.changeLanguage('en');
    emit('download-progress', { percent: 50 });
    emit('update-downloaded', { version: '1.2.3' });
    expect(menubar.tray.setToolTip).toHaveBeenLastCalledWith('Gitify');
    expect(notify).not.toHaveBeenCalled();
    expect(dialog.showMessageBox).not.toHaveBeenCalled();
  });

  it('does not restore disabled update progress after changing language in Simplified Chinese', async () => {
    await updater.setAutomaticUpdatesEnabled(true);
    emit('download-progress', { percent: 37.25 });
    await updater.setAutomaticUpdatesEnabled(false);
    await i18n.changeLanguage('zh-Hans');
    emit('download-progress', { percent: 50 });
    emit('update-downloaded', { version: '1.2.3' });
    expect(menubar.tray.setToolTip).toHaveBeenLastCalledWith('Gitify');
    expect(notify).not.toHaveBeenCalled();
    expect(dialog.showMessageBox).not.toHaveBeenCalled();
  });

  afterEach(async () => {
    await updater.setAutomaticUpdatesEnabled(false);
  });

  it('keeps updating disabled until preferences arrive', () => {
    expect(autoUpdater.autoDownload).toBe(false);
    expect(autoUpdater.autoInstallOnAppQuit).toBe(false);
    expect(autoUpdater.checkForUpdates).not.toHaveBeenCalled();
  });

  it('defers macOS native installation until quitting while updates are enabled', async () => {
    vi.mocked(isMacOS).mockReturnValue(true);
    updater.setNotificationsEnabled(false);
    await updater.setAutomaticUpdatesEnabled(true);
    expect(autoUpdater.autoInstallOnAppQuit).toBe(false);
    emit('update-downloaded', { version: '9.9.9' });
    expect(autoUpdater.quitAndInstall).not.toHaveBeenCalled();
    const event = { preventDefault: vi.fn() };
    beforeQuit(event);
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(autoUpdater.quitAndInstall).toHaveBeenCalledOnce();
    expect(autoUpdater.autoRunAppAfterInstall).toBe(false);
    beforeQuit(event);
    expect(autoUpdater.quitAndInstall).toHaveBeenCalledOnce();
  });

  it('allows quitting macOS without installing an already downloaded update when disabled', async () => {
    vi.mocked(isMacOS).mockReturnValue(true);
    updater.setNotificationsEnabled(false);
    await updater.setAutomaticUpdatesEnabled(true);
    emit('update-downloaded', { version: '9.9.9' });
    await updater.setAutomaticUpdatesEnabled(false);
    const event = { preventDefault: vi.fn() };
    beforeQuit(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(autoUpdater.quitAndInstall).not.toHaveBeenCalled();
  });

  it('allows macOS to quit after a native installation failure', async () => {
    vi.mocked(isMacOS).mockReturnValue(true);
    updater.setNotificationsEnabled(false);
    await updater.setAutomaticUpdatesEnabled(true);
    emit('update-downloaded', { version: '9.9.9' });
    beforeQuit({ preventDefault: vi.fn() });
    emit('error', new Error('Native install failed'));
    const retryQuit = { preventDefault: vi.fn() };
    beforeQuit(retryQuit);
    expect(retryQuit.preventDefault).not.toHaveBeenCalled();
    expect(autoUpdater.quitAndInstall).toHaveBeenCalledOnce();
  });

  it('keeps a downloaded macOS update installable after a later check fails', async () => {
    vi.mocked(isMacOS).mockReturnValue(true);
    updater.setNotificationsEnabled(false);
    await updater.setAutomaticUpdatesEnabled(true);
    emit('update-downloaded', { version: '9.9.9' });
    emit('error', new Error('Network unavailable'));
    expect(menuBuilder.setUpdateReadyForInstallMenuVisibility).toHaveBeenLastCalledWith(true);
    const event = { preventDefault: vi.fn() };
    beforeQuit(event);
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(autoUpdater.quitAndInstall).toHaveBeenCalledOnce();
  });

  it('drops the ready state when a replacement download fails', async () => {
    vi.mocked(isMacOS).mockReturnValue(true);
    updater.setNotificationsEnabled(false);
    await updater.setAutomaticUpdatesEnabled(true);
    emit('update-downloaded', { version: '9.9.9' });
    emit('update-available', { version: '10.0.0' });
    emit('error', new Error('Download failed'));
    const event = { preventDefault: vi.fn() };
    beforeQuit(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(autoUpdater.quitAndInstall).not.toHaveBeenCalled();
  });

  it('keeps the ready state when a check reuses the cached download', async () => {
    vi.mocked(isMacOS).mockReturnValue(true);
    updater.setNotificationsEnabled(false);
    await updater.setAutomaticUpdatesEnabled(true);
    emit('update-downloaded', { version: '9.9.9' });
    emit('update-available', { version: '9.9.9' });
    emit('update-downloaded', { version: '9.9.9' });
    beforeQuit({ preventDefault: vi.fn() });
    expect(autoUpdater.quitAndInstall).toHaveBeenCalledOnce();
  });

  describe('update available dialog', () => {
    it('shows dialog with expected message and does NOT install when user chooses Later', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1, // "Later" button index
        checkboxChecked: false,
      });

      await updater.setAutomaticUpdatesEnabled(true);

      // Simulate update downloaded event
      const releaseName = 'v1.2.3';
      emit('update-downloaded', { releaseName });

      expect(dialog.showMessageBox).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining(
            `${APPLICATION.NAME} ${releaseName} has been downloaded`,
          ),
          buttons: ['Restart', 'Later'],
        }),
      );
      expect(autoUpdater.quitAndInstall).not.toHaveBeenCalled();
      expect(menuBuilder.setDownloadingUpdateMenuVisibility).toHaveBeenCalledWith(false);
      expect(menuBuilder.setUpdateReadyForInstallMenuVisibility).toHaveBeenCalledWith(true);
    });

    it('falls back to the version when the release has no name', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1, // "Later" button index
        checkboxChecked: false,
      });

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: null, version: '1.2.3' });

      expect(dialog.showMessageBox).toHaveBeenCalledWith(
        expect.objectContaining({
          message: `${APPLICATION.NAME} 1.2.3 has been downloaded`,
        }),
      );
    });

    it('reports a downloaded update in the menu without showing a dialog when notifications are disabled', async () => {
      updater.setNotificationsEnabled(false);

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v1.2.3' });

      expect(dialog.showMessageBox).not.toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();
      expect(menuBuilder.setDownloadingUpdateMenuVisibility).toHaveBeenCalledWith(false);
      expect(menuBuilder.setUpdateReadyForInstallMenuVisibility).toHaveBeenCalledWith(true);
    });

    it('invokes quitAndInstall when user clicks Restart', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 0, // "Restart" button index
        checkboxChecked: false,
      });

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v9.9.9' });

      // Allow then() of showMessageBox promise to resolve
      await Promise.resolve();

      expect(autoUpdater.quitAndInstall).toHaveBeenCalled();
      expect(autoUpdater.autoRunAppAfterInstall).toBe(true);
    });

    it('does not install when user dismisses the dialog', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1, // "Later" button index
        checkboxChecked: false,
      });

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v9.9.9' });

      // Allow then() of showMessageBox promise to resolve
      await Promise.resolve();

      expect(autoUpdater.quitAndInstall).not.toHaveBeenCalled();
    });

    it('logs an error when the dialog fails to open', async () => {
      vi.mocked(dialog.showMessageBox).mockRejectedValueOnce(new Error('dialog failed'));

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v9.9.9' });

      await vi.waitFor(() =>
        expect(logError).toHaveBeenCalledWith(
          'app updater',
          'Failed to show update ready dialog',
          expect.any(Error),
        ),
      );
    });

    it('offers Release notes and opens the matching GitHub release page', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 2, // "Release notes" button index
        checkboxChecked: false,
      });
      vi.mocked(shell.openExternal).mockResolvedValue();

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', {
        releaseName: 'v1.2.3',
        version: '1.2.3',
        releaseNotes: 'What changed',
      });

      expect(dialog.showMessageBox).toHaveBeenCalledWith(
        expect.objectContaining({
          buttons: ['Restart', 'Later', 'Release notes'],
          cancelId: 1,
        }),
      );

      await vi.waitFor(() =>
        expect(shell.openExternal).toHaveBeenCalledWith(
          'https://github.com/gitify-app/gitify/releases/tag/v1.2.3',
        ),
      );
    });

    it('normalizes a version that already carries a leading v', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 2,
        checkboxChecked: false,
      });
      vi.mocked(shell.openExternal).mockResolvedValue();

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v1.2.3', version: 'v1.2.3' });

      await vi.waitFor(() =>
        expect(shell.openExternal).toHaveBeenCalledWith(
          'https://github.com/gitify-app/gitify/releases/tag/v1.2.3',
        ),
      );
    });

    it('omits Release notes when the update carries no release information', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1,
        checkboxChecked: false,
      });

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v1.2.3' });

      expect(dialog.showMessageBox).toHaveBeenCalledWith(
        expect.objectContaining({
          buttons: ['Restart', 'Later'],
          cancelId: 1,
        }),
      );
    });

    it('logs a failure when the release page cannot be opened', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 2,
        checkboxChecked: false,
      });
      vi.mocked(shell.openExternal).mockRejectedValueOnce(new Error('no browser'));

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v1.2.3', version: '1.2.3' });

      await vi.waitFor(() =>
        expect(logError).toHaveBeenCalledWith(
          'app updater',
          'Failed to open release notes',
          expect.any(Error),
        ),
      );
    });

    it('shows at most one dialog for the same downloaded version', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1,
        checkboxChecked: false,
      });

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v1.2.3', version: '1.2.3' });
      emit('update-downloaded', { releaseName: 'v1.2.3', version: '1.2.3' });

      expect(dialog.showMessageBox).toHaveBeenCalledTimes(1);
    });

    it('does not prompt again for the same version after update-available', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1,
        checkboxChecked: false,
      });

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v1.2.3', version: '1.2.3' });
      emit('update-available', { version: '1.2.3' });
      emit('update-downloaded', { releaseName: 'v1.2.3', version: '1.2.3' });

      expect(dialog.showMessageBox).toHaveBeenCalledTimes(1);
    });

    it('prompts again when a different version is downloaded', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1,
        checkboxChecked: false,
      });

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v1.2.3', version: '1.2.3' });
      emit('update-available', { version: '1.3.0' });
      emit('update-downloaded', { releaseName: 'v1.3.0', version: '1.3.0' });

      expect(dialog.showMessageBox).toHaveBeenCalledTimes(2);
    });

    it('allows a later update to prompt again after update-cancelled', async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1,
        checkboxChecked: false,
      });

      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-downloaded', { releaseName: 'v1.2.3', version: '1.2.3' });
      emit('update-cancelled');
      emit('update-downloaded', { releaseName: 'v1.2.3', version: '1.2.3' });

      expect(dialog.showMessageBox).toHaveBeenCalledTimes(2);
    });
  });

  describe('update event handlers & scheduling', () => {
    it('skips when app is not packaged', async () => {
      Object.defineProperty(menubar.app, 'isPackaged', { value: false });

      await updater.setAutomaticUpdatesEnabled(true);

      expect(logInfo).toHaveBeenCalledWith(
        'app updater',
        'Skipping updater since app is in development mode',
      );
      expect(autoUpdater.checkForUpdates).not.toHaveBeenCalled();
    });

    it('starts only once when settings updates arrive concurrently', async () => {
      await Promise.all([
        updater.setAutomaticUpdatesEnabled(true),
        updater.setAutomaticUpdatesEnabled(true),
      ]);

      expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);
    });

    it('checks silently when update notifications are disabled', async () => {
      updater.setNotificationsEnabled(false);

      await updater.setAutomaticUpdatesEnabled(true);

      expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);
    });

    it('keeps silent update checks running on schedule when notifications are disabled', async () => {
      vi.useFakeTimers();
      try {
        updater.setNotificationsEnabled(false);

        await updater.setAutomaticUpdatesEnabled(true);
        expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(APPLICATION.UPDATE_CHECK_INTERVAL_MS);

        expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(2);
      } finally {
        vi.useRealTimers();
      }
    });

    it('handles checking-for-update', async () => {
      await updater.setAutomaticUpdatesEnabled(true);

      emit('checking-for-update');

      expect(menuBuilder.setCheckForUpdatesMenuEnabled).toHaveBeenCalledWith(false);
      expect(menuBuilder.setNoUpdateAvailableMenuVisibility).toHaveBeenCalledWith(false);
    });

    it('handles update-available', async () => {
      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-available', { version: '1.2.3' });

      expect(menuBuilder.setUpdateReadyForInstallMenuVisibility).toHaveBeenLastCalledWith(false);
      expect(menuBuilder.setDownloadingUpdateMenuVisibility).toHaveBeenLastCalledWith(true);
      expect(menubar.tray.setToolTip).toHaveBeenCalledWith(
        expect.stringContaining('A new update is available'),
      );
    });

    it('shows download progress only in the tooltip', async () => {
      await updater.setAutomaticUpdatesEnabled(true);

      emit('download-progress', { percent: 12.3456 });

      expect(menuBuilder.setDownloadingUpdateMenuVisibility).not.toHaveBeenCalled();

      expect(menubar.tray.setToolTip).toHaveBeenCalledWith(expect.stringContaining('12.35%'));
    });

    it('handles update-not-available', async () => {
      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-not-available');

      expect(menuBuilder.setCheckForUpdatesMenuEnabled).toHaveBeenCalledWith(true);
      expect(menuBuilder.setNoUpdateAvailableMenuVisibility).toHaveBeenCalledWith(true);
      expect(menuBuilder.setDownloadingUpdateMenuVisibility).toHaveBeenCalledWith(false);
      expect(menuBuilder.setUpdateReadyForInstallMenuVisibility).toHaveBeenCalledWith(false);
    });

    it('auto-hides "No updates available" after configured timeout', async () => {
      vi.useFakeTimers();
      try {
        await updater.setAutomaticUpdatesEnabled(true);

        emit('update-not-available');

        // Immediately shows the message
        expect(menuBuilder.setNoUpdateAvailableMenuVisibility).toHaveBeenCalledWith(true);

        // Then hides it after the configured timeout
        vi.advanceTimersByTime(APPLICATION.UPDATE_NOT_AVAILABLE_DISPLAY_MS);
        expect(menuBuilder.setNoUpdateAvailableMenuVisibility).toHaveBeenLastCalledWith(false);
      } finally {
        vi.useRealTimers();
      }
    });

    it('clears pending hide timer when a new check starts', async () => {
      vi.useFakeTimers();
      try {
        await updater.setAutomaticUpdatesEnabled(true);

        emit('update-not-available');

        // Message shown
        expect(menuBuilder.setNoUpdateAvailableMenuVisibility).toHaveBeenCalledWith(true);

        // New check should hide immediately and clear pending timeout
        emit('checking-for-update');

        expect(menuBuilder.setNoUpdateAvailableMenuVisibility).toHaveBeenLastCalledWith(false);

        const callsBefore = menuBuilder.setNoUpdateAvailableMenuVisibility.mock.calls.length;
        vi.advanceTimersByTime(APPLICATION.UPDATE_NOT_AVAILABLE_DISPLAY_MS * 2);
        // No additional hide call due to cleared timeout
        expect(menuBuilder.setNoUpdateAvailableMenuVisibility.mock.calls.length).toBe(callsBefore);
      } finally {
        vi.useRealTimers();
      }
    });

    it('handles update-cancelled (reset state)', async () => {
      await updater.setAutomaticUpdatesEnabled(true);

      emit('update-cancelled');

      expect(menubar.tray.setToolTip).toHaveBeenCalledWith(APPLICATION.NAME);
      expect(menuBuilder.setCheckForUpdatesMenuEnabled).toHaveBeenCalledWith(true);
    });

    it('handles error (reset + logError)', async () => {
      await updater.setAutomaticUpdatesEnabled(true);

      const err = new Error('failure');
      emit('error', err);

      expect(logError).toHaveBeenCalledWith('auto updater', 'Error checking for update', err);
      expect(menubar.tray.setToolTip).toHaveBeenCalledWith(APPLICATION.NAME);
    });

    it('keeps checking on schedule after an error', async () => {
      vi.useFakeTimers();
      try {
        await updater.setAutomaticUpdatesEnabled(true);

        // Let the first scheduled check run, which registers the interval
        await vi.advanceTimersByTimeAsync(APPLICATION.UPDATE_CHECK_INTERVAL_MS);
        const callsBeforeError = vi.mocked(autoUpdater.checkForUpdates).mock.calls.length;

        emit('error', new Error('offline'));

        await vi.advanceTimersByTimeAsync(APPLICATION.UPDATE_CHECK_INTERVAL_MS);

        expect(vi.mocked(autoUpdater.checkForUpdates).mock.calls.length).toBeGreaterThan(
          callsBeforeError,
        );
      } finally {
        vi.useRealTimers();
      }
    });

    it('stops scheduled checks and suppresses late downloaded events when disabled', async () => {
      vi.useFakeTimers();
      try {
        await updater.setAutomaticUpdatesEnabled(true);
        await updater.setAutomaticUpdatesEnabled(false);
        expect(autoUpdater.autoDownload).toBe(false);
        expect(autoUpdater.autoInstallOnAppQuit).toBe(false);
        emit('update-downloaded', { version: '9.9.9' });
        expect(dialog.showMessageBox).not.toHaveBeenCalled();
        expect(notify).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(APPLICATION.UPDATE_CHECK_INTERVAL_MS * 2);
        expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);
        await updater.setAutomaticUpdatesEnabled(true);
        await vi.advanceTimersByTimeAsync(APPLICATION.UPDATE_CHECK_INTERVAL_MS);
        expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(3);
      } finally {
        vi.useRealTimers();
      }
    });

    it('cancels an active download when disabled', async () => {
      const cancellationToken = new CancellationToken();
      vi.spyOn(cancellationToken, 'cancel');
      const download = Promise.withResolvers<string[]>();
      cancellationToken.on('cancel', () => download.reject(new Error('Cancelled')));
      vi.mocked(autoUpdater.checkForUpdates).mockResolvedValueOnce({
        downloadPromise: download.promise,
        cancellationToken,
        isUpdateAvailable: true,
        updateInfo: { version: '9.9.9', files: [], releaseDate: '', path: '', sha512: '' },
        versionInfo: { version: '9.9.9', files: [], releaseDate: '', path: '', sha512: '' },
      });
      await updater.setAutomaticUpdatesEnabled(true);
      await updater.setAutomaticUpdatesEnabled(false);
      expect(cancellationToken.cancel).toHaveBeenCalledOnce();
    });

    it('does not reschedule or download when disabled during an initial check', async () => {
      vi.useFakeTimers();
      try {
        const check =
          Promise.withResolvers<Awaited<ReturnType<typeof autoUpdater.checkForUpdates>>>();
        vi.mocked(autoUpdater.checkForUpdates).mockReturnValueOnce(check.promise);
        const starting = updater.setAutomaticUpdatesEnabled(true);
        await updater.setAutomaticUpdatesEnabled(false);
        const cancellationToken = new CancellationToken();
        vi.spyOn(cancellationToken, 'cancel');
        check.resolve({
          cancellationToken,
          isUpdateAvailable: true,
          updateInfo: { version: '9.9.9', files: [], releaseDate: '', path: '', sha512: '' },
          versionInfo: { version: '9.9.9', files: [], releaseDate: '', path: '', sha512: '' },
        });
        await starting;
        expect(cancellationToken.cancel).toHaveBeenCalledOnce();
        await vi.advanceTimersByTimeAsync(APPLICATION.UPDATE_CHECK_INTERVAL_MS * 2);
        expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
      }
    });

    it('adopts a shared in-flight check after rapidly disabling and enabling updates', async () => {
      const check =
        Promise.withResolvers<Awaited<ReturnType<typeof autoUpdater.checkForUpdates>>>();
      vi.mocked(autoUpdater.checkForUpdates).mockReturnValueOnce(check.promise);
      const initial = updater.setAutomaticUpdatesEnabled(true);
      await updater.setAutomaticUpdatesEnabled(false);
      const resumed = updater.setAutomaticUpdatesEnabled(true);
      const cancellationToken = new CancellationToken();
      const download = Promise.withResolvers<string[]>();
      cancellationToken.on('cancel', () => download.reject(new Error('Cancelled')));
      const updateInfo = { version: '9.9.9', files: [], releaseDate: '', path: '', sha512: '' };
      check.resolve({
        downloadPromise: download.promise,
        cancellationToken,
        isUpdateAvailable: true,
        updateInfo,
        versionInfo: updateInfo,
      });
      await Promise.all([initial, resumed]);
      expect(cancellationToken.cancelled).toBe(false);
      expect(autoUpdater.autoDownload).toBe(true);
      await updater.setAutomaticUpdatesEnabled(false);
      expect(cancellationToken.cancelled).toBe(true);
    });

    it('handles rejection of a cancelled download without reporting an update failure', async () => {
      const download = Promise.withResolvers<string[]>();
      const cancellationToken = new CancellationToken();
      const updateInfo = { version: '9.9.9', files: [], releaseDate: '', path: '', sha512: '' };
      vi.mocked(autoUpdater.checkForUpdates).mockResolvedValueOnce({
        cancellationToken,
        isUpdateAvailable: true,
        updateInfo,
        versionInfo: updateInfo,
        downloadPromise: download.promise,
      });
      await updater.setAutomaticUpdatesEnabled(true);
      await updater.setAutomaticUpdatesEnabled(false);
      download.reject(new Error('Cancelled'));
      await Promise.resolve();
      expect(logError).not.toHaveBeenCalled();
    });

    it('retains the active download token across scheduled checks and resumes after cancellation', async () => {
      vi.useFakeTimers();
      try {
        const download = Promise.withResolvers<string[]>();
        const cancellationToken = new CancellationToken();
        const updateInfo = { version: '9.9.9', files: [], releaseDate: '', path: '', sha512: '' };
        vi.mocked(autoUpdater.checkForUpdates).mockResolvedValueOnce({
          cancellationToken,
          isUpdateAvailable: true,
          updateInfo,
          versionInfo: updateInfo,
          downloadPromise: download.promise,
        });
        await updater.setAutomaticUpdatesEnabled(true);
        await vi.advanceTimersByTimeAsync(APPLICATION.UPDATE_CHECK_INTERVAL_MS);
        expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);
        await updater.setAutomaticUpdatesEnabled(false);
        expect(cancellationToken.cancelled).toBe(true);
        await updater.setAutomaticUpdatesEnabled(true);
        expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);
        download.reject(new Error('Cancelled'));
        await vi.advanceTimersByTimeAsync(0);
        expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(2);
      } finally {
        vi.useRealTimers();
      }
    });

    it('ignores an open restart dialog after updates are disabled', async () => {
      const answer = Promise.withResolvers<Electron.MessageBoxReturnValue>();
      vi.mocked(dialog.showMessageBox).mockReturnValueOnce(answer.promise);
      await updater.setAutomaticUpdatesEnabled(true);
      emit('update-downloaded', { version: '9.9.9' });
      await updater.setAutomaticUpdatesEnabled(false);
      answer.resolve({ response: 0, checkboxChecked: false });
      await answer.promise;
      expect(autoUpdater.quitAndInstall).not.toHaveBeenCalled();
    });
  });
});
