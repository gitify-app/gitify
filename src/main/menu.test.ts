import { Menu, shell } from 'electron';
import type { Menubar } from 'electron-menubar';

import type { Mock } from 'vite-plus/test';

import { APPLICATION } from '../shared/constants';
import { isMacOS } from '../shared/platform';

import { i18n } from './language';
import { resetApp } from './lifecycle/reset';
import MenuBuilder from './menu';
import { openLogsDirectory, takeScreenshot } from './utils';

// Track MenuItem instantiations for test assertions
const menuItemInstances: Array<{
  label?: string;
  enabled?: boolean;
  visible?: boolean;
  click?: () => void;
}> = [];

vi.mock('electron', () => {
  class MockMenuItem {
    label?: string;
    constructor(opts: Record<string, unknown>) {
      Object.assign(this, opts);
      menuItemInstances.push(this);
    }
  }
  return {
    Menu: {
      buildFromTemplate: vi.fn(),
    } satisfies Pick<typeof Electron.Menu, 'buildFromTemplate'>,
    MenuItem: MockMenuItem,
    shell: {
      openExternal: vi.fn(async () => undefined),
    } satisfies Pick<Electron.Shell, 'openExternal'>,
  };
});

const logErrorMock = vi.fn();
vi.mock('../shared/logger', () => ({
  logError: (...args: unknown[]) => logErrorMock(...args),
  toError: (err: unknown) => (err instanceof Error ? err : new Error(String(err))),
}));

vi.mock('./utils', () => ({
  takeScreenshot: vi.fn(),
  openLogsDirectory: vi.fn(),
}));

vi.mock('./lifecycle/reset', () => ({
  resetApp: vi.fn(),
}));

vi.mock('../shared/platform', () => ({
  isMacOS: vi.fn(),
}));

describe('main/menu.ts', () => {
  let menubar: Menubar;
  let menuBuilder: MenuBuilder;
  const install = vi.fn();

  /** Helper: find MenuItem config captured via our tracking array by label */
  const getMenuItemConfigByLabel = (label: string) =>
    menuItemInstances.find((item) => item.label === label) as
      | {
          label?: string;
          enabled?: boolean;
          visible?: boolean;
          click?: () => void;
        }
      | undefined;

  /** Lightweight type describing the (subset) of fields we inspect on template items */
  type TemplateItem = {
    label?: string;
    role?: string;
    accelerator?: string;
    submenu?: TemplateItem[];
    click?: () => void;
  };

  /** Helper: build menu & return template (first arg passed to buildFromTemplate) */
  const buildAndGetTemplate = () => {
    menuBuilder.buildMenu();
    return (Menu.buildFromTemplate as Mock).mock.calls.slice(-1)[0][0] as TemplateItem[];
  };

  beforeEach(async () => {
    i18n.off('languageChanged');
    await i18n.changeLanguage('en');
    vi.mocked(isMacOS).mockReturnValue(false);
    menuItemInstances.length = 0; // Clear tracked instances
    menubar = {
      app: { quit: vi.fn() },
      showWindow: vi.fn(async () => undefined),
      hideWindow: vi.fn(),
      refreshContextMenu: vi.fn(),
      setContextMenu: vi.fn(),
      tray: {
        isDestroyed: vi.fn(() => false),
        setContextMenu: vi.fn(),
      },
    } as unknown as Menubar;
    menuBuilder = new MenuBuilder(menubar);
  });

  it('republishes the menu on language events without losing window or update state', async () => {
    menuBuilder.setAutomaticUpdatesEnabled(true);
    vi.mocked(Menu.buildFromTemplate).mockReturnValue({} as Electron.Menu);
    menuBuilder.buildMenu();
    menuBuilder.setWindowVisibility(true);
    menuBuilder.setCheckForUpdatesMenuEnabled(false);
    menuBuilder.setDownloadingUpdateMenuVisibility(true);
    await i18n.changeLanguage('en');
    const template = vi.mocked(Menu.buildFromTemplate).mock.calls.at(-1)?.[0] as (TemplateItem & {
      visible?: boolean;
      enabled?: boolean;
    })[];
    expect(template.find((item) => item.label === 'Show Gitify')?.visible).toBe(false);
    expect(template.find((item) => item.label === 'Hide Gitify')?.visible).toBe(true);
    expect(template.find((item) => item.label === 'Check for updates')?.enabled).toBe(false);
    expect(template.find((item) => item.label === 'Downloading update…')?.visible).toBe(true);
    expect(template.find((item) => item.label === 'Developer')?.submenu?.[0]).toMatchObject({
      role: 'reload',
      label: 'Reload',
      accelerator: 'CommandOrControl+R',
    });
    expect(menubar.setContextMenu).toHaveBeenCalled();
    await i18n.changeLanguage('en');
  });

  it('relabels and republishes the menu without losing window or update state in Simplified Chinese', async () => {
    menuBuilder.setAutomaticUpdatesEnabled(true);
    vi.mocked(Menu.buildFromTemplate).mockReturnValue({} as Electron.Menu);
    menuBuilder.buildMenu();
    menuBuilder.setWindowVisibility(true);
    menuBuilder.setCheckForUpdatesMenuEnabled(false);
    menuBuilder.setDownloadingUpdateMenuVisibility(true);
    await i18n.changeLanguage('zh-Hans');
    const template = vi.mocked(Menu.buildFromTemplate).mock.calls.at(-1)?.[0] as (TemplateItem & {
      visible?: boolean;
      enabled?: boolean;
    })[];
    expect(template.find((item) => item.label === '显示 Gitify')?.visible).toBe(false);
    expect(template.find((item) => item.label === '隐藏 Gitify')?.visible).toBe(true);
    expect(template.find((item) => item.label === '检查更新')?.enabled).toBe(false);
    expect(template.find((item) => item.label === '正在下载更新…')?.visible).toBe(true);
    expect(template.find((item) => item.label === '开发者')?.submenu?.[0]).toMatchObject({
      role: 'reload',
      label: '重新加载',
      accelerator: 'CommandOrControl+R',
    });
    expect(menubar.setContextMenu).toHaveBeenCalled();
    await i18n.changeLanguage('en');
  });

  it('relabels and republishes the menu without losing window or update state in Japanese', async () => {
    menuBuilder.setAutomaticUpdatesEnabled(true);
    vi.mocked(Menu.buildFromTemplate).mockReturnValue({} as Electron.Menu);
    menuBuilder.buildMenu();
    menuBuilder.setWindowVisibility(true);
    menuBuilder.setCheckForUpdatesMenuEnabled(false);
    menuBuilder.setDownloadingUpdateMenuVisibility(true);
    await i18n.changeLanguage('ja');
    const template = vi.mocked(Menu.buildFromTemplate).mock.calls.at(-1)?.[0] as (TemplateItem & {
      visible?: boolean;
      enabled?: boolean;
    })[];
    expect(template.find((item) => item.label === 'Gitify を表示')?.visible).toBe(false);
    expect(template.find((item) => item.label === 'Gitify を非表示')?.visible).toBe(true);
    expect(template.find((item) => item.label === 'アップデートを確認')?.enabled).toBe(false);
    expect(template.find((item) => item.label === 'アップデートをダウンロード中…')?.visible).toBe(
      true,
    );
    expect(template.find((item) => item.label === '開発者')?.submenu?.[0]).toMatchObject({
      role: 'reload',
      label: '再読み込み',
      accelerator: 'CommandOrControl+R',
    });
    expect(menubar.setContextMenu).toHaveBeenCalled();
    await i18n.changeLanguage('en');
  });

  it('preserves the update preference and action across language events', async () => {
    vi.mocked(Menu.buildFromTemplate).mockReturnValue({} as Electron.Menu);
    menuBuilder.buildMenu();
    await i18n.changeLanguage('en');
    const releases = getMenuItemConfigByLabel('View releases');
    expect(releases).toBeDefined();
    releases?.click?.();
    expect(shell.openExternal).toHaveBeenCalledWith(
      `${APPLICATION.GITHUB_BASE_URL}/${APPLICATION.REPO_SLUG}/releases/latest`,
    );
    menuBuilder.setAutomaticUpdatesEnabled(true);
    expect(getMenuItemConfigByLabel('Check for updates')).toBeDefined();
    await i18n.changeLanguage('en');
    expect(getMenuItemConfigByLabel('Check for updates')).toBeDefined();
    menuBuilder.setAutomaticUpdatesEnabled(false);
    expect(getMenuItemConfigByLabel('View releases')).toBeDefined();
  });

  it('preserves the update preference and action when translating the releases menu in Simplified Chinese', async () => {
    vi.mocked(Menu.buildFromTemplate).mockReturnValue({} as Electron.Menu);
    menuBuilder.buildMenu();
    await i18n.changeLanguage('zh-Hans');
    const releases = getMenuItemConfigByLabel('查看发布版本');
    expect(releases).toBeDefined();
    releases?.click?.();
    expect(shell.openExternal).toHaveBeenCalledWith(
      `${APPLICATION.GITHUB_BASE_URL}/${APPLICATION.REPO_SLUG}/releases/latest`,
    );
    menuBuilder.setAutomaticUpdatesEnabled(true);
    expect(getMenuItemConfigByLabel('检查更新')).toBeDefined();
    await i18n.changeLanguage('en');
    expect(getMenuItemConfigByLabel('Check for updates')).toBeDefined();
    menuBuilder.setAutomaticUpdatesEnabled(false);
    expect(getMenuItemConfigByLabel('View releases')).toBeDefined();
  });

  describe('checkForUpdatesMenuItem', () => {
    it('default menu configuration', () => {
      const config = getMenuItemConfigByLabel('View releases');

      expect(config).toBeDefined();
      expect(config?.label).toBe('View releases');
      expect(config?.enabled).toBe(true);
      expect(config?.click).toEqual(expect.any(Function));
    });

    it('enables menu item', () => {
      menuBuilder.setCheckForUpdatesMenuEnabled(true);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['checkForUpdatesMenuItem'].enabled).toBe(true);
    });

    it('disables menu item', () => {
      menuBuilder.setCheckForUpdatesMenuEnabled(false);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['checkForUpdatesMenuItem'].enabled).toBe(false);
    });
  });

  describe('noUpdateAvailableMenuItem', () => {
    it('default menu configuration', () => {
      const config = getMenuItemConfigByLabel('No updates available');

      expect(config).toBeDefined();
      expect(config?.label).toBe('No updates available');
      expect(config?.enabled).toBe(false);
      expect(config?.visible).toBe(false);
    });

    it('shows menu item', () => {
      menuBuilder.setNoUpdateAvailableMenuVisibility(true);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['noUpdateAvailableMenuItem'].visible).toBe(true);
    });

    it('hides menu item', () => {
      menuBuilder.setNoUpdateAvailableMenuVisibility(false);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['noUpdateAvailableMenuItem'].visible).toBe(false);
    });
  });

  describe('downloadingUpdateMenuItem', () => {
    it('default menu configuration', () => {
      const config = getMenuItemConfigByLabel('Downloading update…');

      expect(config).toBeDefined();
      expect(config?.label).toBe('Downloading update…');
      expect(config?.enabled).toBe(false);
      expect(config?.visible).toBe(false);
    });

    it('shows menu item', () => {
      menuBuilder.setDownloadingUpdateMenuVisibility(true);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['downloadingUpdateMenuItem'].visible).toBe(true);
    });

    it('hides menu item', () => {
      menuBuilder.setDownloadingUpdateMenuVisibility(false);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['downloadingUpdateMenuItem'].visible).toBe(false);
    });
  });

  describe('updateReadyForInstallMenuItem', () => {
    it('default menu configuration', () => {
      const config = getMenuItemConfigByLabel('Restart to install update');

      expect(config).toBeDefined();
      expect(config?.label).toBe('Restart to install update');
      expect(config?.enabled).toBe(true);
      expect(config?.visible).toBe(false);
      expect(config?.click).toEqual(expect.any(Function));
    });

    it('shows menu item', () => {
      menuBuilder.setUpdateReadyForInstallMenuVisibility(true);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['updateReadyForInstallMenuItem'].visible).toBe(true);
    });

    it('hides menu item', () => {
      menuBuilder.setUpdateReadyForInstallMenuVisibility(false);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['updateReadyForInstallMenuItem'].visible).toBe(false);
    });

    it('republishes the menu so Linux picks up the visibility change', () => {
      menuBuilder.setUpdateReadyForInstallMenuVisibility(true);

      expect(menubar.refreshContextMenu).toHaveBeenCalled();
    });
  });

  describe('windowVisibilityMenuItems', () => {
    it('show item is visible by default; hide item is not', () => {
      const showCfg = getMenuItemConfigByLabel(`Show ${APPLICATION.NAME}`);
      const hideCfg = getMenuItemConfigByLabel(`Hide ${APPLICATION.NAME}`);

      expect(showCfg?.visible).toBe(true);
      expect(hideCfg?.visible).toBe(false);
    });

    it('setWindowVisibility(true) shows hide item, hides show item', () => {
      menuBuilder.setWindowVisibility(true);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['showWindowMenuItem'].visible).toBe(false);
      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['hideWindowMenuItem'].visible).toBe(true);
    });

    it('setWindowVisibility(false) shows show item, hides hide item', () => {
      menuBuilder.setWindowVisibility(true);
      menuBuilder.setWindowVisibility(false);

      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['showWindowMenuItem'].visible).toBe(true);
      // oxlint-disable-next-line dot-notation -- This is a test
      expect(menuBuilder['hideWindowMenuItem'].visible).toBe(false);
    });

    it('does not touch the tray on visibility change (library re-publishes on show/hide)', () => {
      menuBuilder.buildMenu();
      menuBuilder.setWindowVisibility(true);

      expect(menubar.tray.setContextMenu).not.toHaveBeenCalled();
    });
  });

  describe('click handlers', () => {
    it('runs the update check when clicking "Check for updates"', () => {
      const check = vi.fn().mockResolvedValue(undefined);
      menuBuilder.setUpdateActions({ check, install });
      menuBuilder.setAutomaticUpdatesEnabled(true);
      const cfg = getMenuItemConfigByLabel('Check for updates');
      expect(cfg).toBeDefined();

      cfg?.click?.();

      expect(check).toHaveBeenCalled();
    });

    it('requests installation when clicking "Restart to install update"', () => {
      menuBuilder.setUpdateActions({ check: vi.fn().mockResolvedValue(undefined), install });
      menuBuilder.setAutomaticUpdatesEnabled(true);
      const cfg = getMenuItemConfigByLabel('Restart to install update');
      expect(cfg).toBeDefined();

      cfg?.click?.();

      expect(install).toHaveBeenCalled();
    });

    it('opens releases and blocks installation while automatic updates are off', () => {
      const check = vi.fn().mockResolvedValue(undefined);
      menuBuilder.setUpdateActions({ check, install });
      getMenuItemConfigByLabel('View releases')?.click?.();
      getMenuItemConfigByLabel('Restart to install update')?.click?.();
      expect(shell.openExternal).toHaveBeenCalledWith(
        'https://github.com/gitify-app/gitify/releases/latest',
      );
      expect(check).not.toHaveBeenCalled();
      expect(install).not.toHaveBeenCalled();
    });

    it('developer submenu click actions execute expected functions', () => {
      const template = buildAndGetTemplate();
      const devEntry = template.find((item) => item?.label === 'Developer') as TemplateItem;
      expect(devEntry).toBeDefined();
      const submenu = devEntry.submenu ?? [];
      const clickByLabel = (label: string) => submenu.find((i) => i.label === label)?.click?.();

      clickByLabel('Take Screenshot');
      expect(takeScreenshot).toHaveBeenCalledWith(menubar);

      clickByLabel('View Application Logs');
      expect(openLogsDirectory).toHaveBeenCalled();

      clickByLabel('Visit Repository');
      expect(shell.openExternal).toHaveBeenCalledWith(
        `https://github.com/${APPLICATION.REPO_SLUG}`,
      );

      clickByLabel(`Reset ${APPLICATION.NAME}`);
      expect(resetApp).toHaveBeenCalledWith(menubar);
    });

    it('website menu item opens external URL', () => {
      const template = buildAndGetTemplate();
      const item = template.find((i) => i.label === 'Visit Website');
      item?.click?.();
      expect(shell.openExternal).toHaveBeenCalledWith(APPLICATION.WEBSITE);
    });

    it('quit menu item quits the app', () => {
      const template = buildAndGetTemplate();
      const item = template.find((i) => i.label === `Quit ${APPLICATION.NAME}`);

      item?.click?.();

      expect(menubar.app.quit).toHaveBeenCalled();
    });

    it('logs an error when opening releases fails', async () => {
      vi.mocked(shell.openExternal).mockRejectedValueOnce(new Error('open failed'));

      getMenuItemConfigByLabel('View releases')?.click?.();

      await vi.waitFor(() =>
        expect(logErrorMock).toHaveBeenCalledWith(
          'menu',
          'Failed to check for updates or open releases',
          expect.any(Error),
        ),
      );
    });

    it('logs an error when showing the window fails', async () => {
      const cfg = getMenuItemConfigByLabel(`Show ${APPLICATION.NAME}`);
      vi.mocked(menubar.showWindow).mockRejectedValueOnce(new Error('show failed'));

      cfg?.click?.();

      await vi.waitFor(() =>
        expect(logErrorMock).toHaveBeenCalledWith(
          'menu',
          'Failed to show window',
          expect.any(Error),
        ),
      );
    });

    it('logs an error when opening the repository fails', async () => {
      const template = buildAndGetTemplate();
      const devEntry = template.find((item) => item?.label === 'Developer') as TemplateItem;
      const item = devEntry.submenu?.find((i) => i.label === 'Visit Repository');
      vi.mocked(shell.openExternal).mockRejectedValueOnce(new Error('open failed'));

      item?.click?.();

      await vi.waitFor(() =>
        expect(logErrorMock).toHaveBeenCalledWith(
          'menu',
          'Failed to open repository in browser',
          expect.any(Error),
        ),
      );
    });

    it('logs an error when opening the website fails', async () => {
      const template = buildAndGetTemplate();
      const item = template.find((i) => i.label === 'Visit Website');
      vi.mocked(shell.openExternal).mockRejectedValueOnce(new Error('open failed'));

      item?.click?.();

      await vi.waitFor(() =>
        expect(logErrorMock).toHaveBeenCalledWith(
          'menu',
          'Failed to open website in browser',
          expect.any(Error),
        ),
      );
    });

    it('show window menu item calls showWindow', () => {
      const cfg = getMenuItemConfigByLabel(`Show ${APPLICATION.NAME}`);
      cfg?.click?.();
      expect(menubar.showWindow).toHaveBeenCalled();
    });

    it('hide window menu item calls hideWindow', () => {
      const cfg = getMenuItemConfigByLabel(`Hide ${APPLICATION.NAME}`);
      cfg?.click?.();
      expect(menubar.hideWindow).toHaveBeenCalled();
    });

    it('hides a popup restored outside electron-menubar without hiding twice', () => {
      const popup = { isDestroyed: () => false, isVisible: vi.fn(), hide: vi.fn() };
      Object.assign(menubar, { window: popup });
      const hide = getMenuItemConfigByLabel(`Hide ${APPLICATION.NAME}`);

      popup.isVisible.mockReturnValue(false);
      hide?.click?.();
      expect(popup.hide).not.toHaveBeenCalled();

      popup.isVisible.mockReturnValue(true);
      hide?.click?.();
      expect(menubar.hideWindow).toHaveBeenCalledTimes(2);
      expect(popup.hide).toHaveBeenCalledOnce();
    });

    it('developer submenu includes expected static accelerators', () => {
      const template = buildAndGetTemplate();
      const devEntry = template.find((item) => item?.label === 'Developer') as TemplateItem;
      const reloadItem = (devEntry.submenu ?? []).find((i) => i.role === 'reload');

      expect(reloadItem?.accelerator).toBe('CommandOrControl+R');
    });
  });

  describe('platform-specific accelerators', () => {
    // We test the accelerator values using the actual menu template
    // The isMacOS function is called during buildMenu, so we can verify the expected behavior
    // by building the menu and inspecting the template

    it('uses mac accelerator for toggleDevTools when on macOS', async () => {
      vi.mocked(isMacOS).mockReturnValue(true);
      menuItemInstances.length = 0;
      (Menu.buildFromTemplate as Mock).mockClear();

      const mb = new MenuBuilder({
        app: { quit: vi.fn() },
      } as unknown as Menubar);
      mb.buildMenu();

      const template = (Menu.buildFromTemplate as Mock).mock.calls.slice(
        -1,
      )[0][0] as TemplateItem[];
      const devEntry = template.find((i) => i?.label === 'Developer') as TemplateItem;
      const toggleItem = devEntry.submenu?.find((i) => i.role === 'toggleDevTools');

      expect(toggleItem?.accelerator).toBe('Alt+Cmd+I');
    });

    it('uses non-mac accelerator for toggleDevTools otherwise', async () => {
      vi.mocked(isMacOS).mockReturnValue(false);
      menuItemInstances.length = 0;
      (Menu.buildFromTemplate as Mock).mockClear();

      const mb = new MenuBuilder({
        app: { quit: vi.fn() },
      } as unknown as Menubar);
      mb.buildMenu();

      const template = (Menu.buildFromTemplate as Mock).mock.calls.slice(
        -1,
      )[0][0] as TemplateItem[];
      const devEntry = template.find((i) => i?.label === 'Developer') as TemplateItem;
      const toggleItem = devEntry.submenu?.find((i) => i.role === 'toggleDevTools');

      expect(toggleItem?.accelerator).toBe('Ctrl+Shift+I');
    });
  });
});
