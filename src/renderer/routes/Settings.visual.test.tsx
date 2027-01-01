import { waitFor } from '@testing-library/react';

import { page, userEvent } from 'vite-plus/test/browser';

import { renderRoute, scrollToTestId } from '../__helpers__/visual-utils';
import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
} from '../__mocks__/account-mocks';

import { connectConfiguration, useConfigurationStore } from '../stores/configuration';
import useFiltersStore from '../stores/useFiltersStore';

import { DesignLanguage, type SettingsState, Theme } from '../types';

import i18n from '../i18n';
import { SettingsRoute } from './Settings';

const accounts = [mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount];

const THEME_VARIANTS = [
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.DARK },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.DARK },
] as const;

function renderSettings(
  theme: Theme,
  designLanguage: DesignLanguage,
  settings: Partial<SettingsState> = {},
) {
  return renderRoute(<SettingsRoute />, {
    theme,
    designLanguage,
    accounts,
    initialEntries: ['/settings'],
    settings,
  });
}

async function openDesignHelp(theme: Theme, designLanguage: DesignLanguage) {
  renderSettings(theme, designLanguage);

  const trigger = page.getByTestId('tooltip-icon-tooltip-designLanguage');
  await waitFor(() =>
    expect(
      document.querySelector('[data-testid="tooltip-icon-tooltip-designLanguage"]'),
    ).not.toBeNull(),
  );
  await trigger.click();

  const content = page.getByTestId('tooltip-content-tooltip-designLanguage');
  // oxlint-disable-next-line typescript/await-thenable -- Vitest types omit `expect.element`'s poll promise
  await expect.element(content).toBeVisible();

  const root = document.querySelector('[data-testid="visual-root"]');
  const popover = document.querySelector('[data-testid="tooltip-content-tooltip-designLanguage"]');
  if (!root || !popover) {
    throw new Error('Help popover is missing');
  }

  expect(root.contains(popover)).toBe(true);
}

describe('renderer/routes/Settings visual regression', () => {
  beforeEach(async () => {
    useConfigurationStore.setState({ snapshot: await window.gitify.configuration.initialize({}) });
  });
  afterEach(() => {
    useConfigurationStore.setState(useConfigurationStore.getInitialState());
  });

  it('recommends updating Gitify only for files from a newer release', async () => {
    const snapshot = useConfigurationStore.getState().snapshot!;
    const managed = { ...snapshot, readOnly: true };
    useConfigurationStore.setState({ snapshot: { ...managed, newerSchema: true } });
    renderSettings(Theme.LIGHT, DesignLanguage.CLASSIC);
    await waitFor(() => {
      expect(document.body.textContent).toContain('Update Gitify to edit this configuration file.');
      expect(document.querySelector('[data-testid="select-theme"]')).toBeDisabled();
    });
    useConfigurationStore.setState({
      snapshot: { ...managed, newerSchema: true, error: 'invalid', detail: '/settings/theme' },
    });
    await waitFor(() => {
      expect(document.body.textContent).toContain('Update Gitify to edit this configuration file.');
      expect(document.body.textContent).not.toContain('/settings/theme');
    });
    useConfigurationStore.setState({ snapshot: managed });
    await waitFor(() => expect(document.body.textContent).toContain('Edit it at its source.'));
    useConfigurationStore.setState({ snapshot });
    await waitFor(() =>
      expect(document.querySelector('[data-testid="select-theme"]')).toBeEnabled(),
    );
  });

  it('opens the configuration file and recovers after an invalid external edit', async ({
    onTestFinished,
  }) => {
    const bridge = vi.mocked(window.gitify.configuration, true);
    renderSettings(Theme.LIGHT, DesignLanguage.CLASSIC);
    const connection = connectConfiguration();
    onTestFinished(() => {
      connection.dispose();
    });
    await connection.ready;
    await scrollToTestId('open-configuration');
    await page.getByRole('button', { name: 'Open file' }).click();
    expect(bridge.open).toHaveBeenCalledOnce();
    const snapshot = useConfigurationStore.getState().snapshot!;
    const publish = bridge.onChange.mock.calls[0][0];
    publish({
      ...snapshot,
      revision: 2,
      readOnly: true,
      error: 'invalid',
      detail: '/settings/theme',
    });
    await waitFor(() => {
      expect(document.body.textContent).toContain('/settings/theme');
      expect(document.querySelector('[data-testid="select-theme"]')).toBeDisabled();
      expect(document.querySelector('[data-testid="settings-reset"]')).toBeDisabled();
    });
    publish({
      ...snapshot,
      revision: 3,
      config: { settings: { theme: Theme.DARK }, filters: { reasons: ['mention'] } },
    });
    await waitFor(() => {
      expect(document.querySelector('[data-testid="select-theme"]')).toHaveValue(Theme.DARK);
      expect(document.querySelector('[data-testid="select-theme"]')).toBeEnabled();
      expect(document.body.textContent).not.toContain('/settings/theme');
      expect(useFiltersStore.getState().reasons).toEqual(['mention']);
    });
    expect(bridge.update).not.toHaveBeenCalled();
  });

  it.each([
    [Theme.LIGHT, DesignLanguage.CLASSIC],
    [Theme.DARK, DesignLanguage.GLASS],
  ])('shows the configuration path when the file cannot open in %s %s', async (theme, design) => {
    vi.mocked(window.gitify.configuration.open).mockResolvedValue(false);
    renderSettings(theme, design);
    await scrollToTestId('open-configuration');
    await expect(page.getByTestId('visual-root')).toMatchScreenshot(
      `settings-configuration-${theme.toLowerCase()}-${design}`,
    );
    await page.getByTestId('open-configuration').click();
    await expect.element(page.getByRole('alert')).toBeVisible();
    await scrollToTestId('open-configuration');
    await expect(page.getByTestId('visual-root')).toMatchScreenshot(
      `settings-configuration-open-failed-${theme.toLowerCase()}-${design}`,
    );
  });

  it('updates Linux autostart by keyboard and reflects external changes', async () => {
    const bridge = vi.mocked(window.gitify, true);
    let enabled = false;
    bridge.getLoginItemSettings.mockImplementation(async () => ({ openAtLogin: enabled }));
    bridge.setAutoLaunch.mockImplementation((value) => {
      enabled = value;
    });
    renderSettings(Theme.LIGHT, DesignLanguage.CLASSIC);
    const toggle = page.getByRole('button', { name: 'Launch at startup' });
    await waitFor(() => expect(toggle.element()).toHaveAttribute('aria-pressed', 'false'));
    await scrollToTestId('switch-openAtStartup');
    (toggle.element() as HTMLElement).focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(toggle.element()).toHaveAttribute('aria-pressed', 'true'));
    enabled = false;
    window.dispatchEvent(new Event('focus'));
    await waitFor(() => expect(toggle.element()).toHaveAttribute('aria-pressed', 'false'));
    expect(bridge.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(true);
    expect(bridge.configuration.update).not.toHaveBeenCalled();
  });

  it('changes the OS login item independently of a read-only configuration', async ({
    onTestFinished,
  }) => {
    const bridge = vi.mocked(window.gitify, true);
    bridge.platform.isLinux.mockReturnValue(false);
    let enabled = false;
    bridge.getLoginItemSettings.mockImplementation(async () => ({ openAtLogin: enabled }));
    bridge.setAutoLaunch.mockImplementation((value) => {
      enabled = value;
    });
    const snapshot = useConfigurationStore.getState().snapshot!;
    bridge.configuration.initialize.mockResolvedValueOnce({ ...snapshot, readOnly: true });
    renderSettings(Theme.LIGHT, DesignLanguage.CLASSIC);
    const connection = connectConfiguration();
    onTestFinished(() => connection.dispose());
    await connection.ready;
    await scrollToTestId('switch-openAtStartup');
    const toggle = page.getByRole('button', { name: 'Launch at startup' });
    expect(document.querySelector('[data-testid="switch-keepWindowOnBlur"] button')).toBeDisabled();
    expect(
      document.querySelector('[data-testid="choice-automaticUpdates-disabled"]'),
    ).toBeDisabled();
    await toggle.click();
    await waitFor(() => expect(toggle.element()).toHaveAttribute('aria-pressed', 'true'));
    expect(bridge.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(true);
    enabled = false;
    window.dispatchEvent(new Event('focus'));
    await waitFor(() => expect(toggle.element()).toHaveAttribute('aria-pressed', 'false'));
    expect(bridge.setAutoLaunch).toHaveBeenCalledOnce();
    (toggle.element() as HTMLElement).focus();
    bridge.getLoginItemSettings.mockResolvedValueOnce({
      openAtLogin: false,
      status: 'requires-approval',
    });
    await userEvent.keyboard(' ');
    const open = page.getByRole('button', { name: 'Open System Settings' });
    await waitFor(() => expect(open.element()).toBeVisible());
    expect(toggle.element()).not.toHaveAccessibleDescription();
    expect(toggle.element()).toHaveAttribute('aria-pressed', 'false');
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(open.element()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(bridge.openLoginItemSettings).toHaveBeenCalledOnce();
    window.dispatchEvent(new Event('focus'));
    await waitFor(() => expect(toggle.element()).toHaveAttribute('aria-pressed', 'true'));
    expect(document.body.textContent).not.toContain('Open System Settings');
    expect(bridge.setAutoLaunch).toHaveBeenCalledTimes(2);
    expect(bridge.configuration.update).not.toHaveBeenCalled();
  });

  it('saves sticky repository headers and restores the default when the setting is removed', async ({
    onTestFinished,
  }) => {
    const bridge = vi.mocked(window.gitify.configuration, true);
    renderSettings(Theme.LIGHT, DesignLanguage.CLASSIC);
    const connection = connectConfiguration();
    onTestFinished(() => connection.dispose());
    await connection.ready;
    const snapshot = useConfigurationStore.getState().snapshot!;
    const config = { settings: { stickyRepositoryHeaders: false } };
    bridge.update.mockResolvedValueOnce({ ...snapshot, revision: 2, config });

    await scrollToTestId('switch-stickyRepositoryHeaders');
    const toggle = page.getByRole('button', { name: 'Sticky repository headers' });
    expect(toggle.element()).toHaveAttribute('aria-pressed', 'true');
    (toggle.element() as HTMLElement).focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(toggle.element()).toHaveAttribute('aria-pressed', 'false'));
    expect(bridge.update).toHaveBeenCalledExactlyOnceWith(config, { settings: {} });

    bridge.onChange.mock.calls[0][0]({ ...snapshot, revision: 3 });
    await waitFor(() => expect(toggle.element()).toHaveAttribute('aria-pressed', 'true'));
    expect(bridge.update).toHaveBeenCalledOnce();
  });

  it('sends a localized test banner with desktop alerts and sound disabled', async ({
    onTestFinished,
  }) => {
    onTestFinished(async () => {
      await i18n.changeLanguage('en');
    });
    renderSettings(Theme.LIGHT, DesignLanguage.CLASSIC, {
      showNotifications: false,
      playSound: false,
    });
    await page.getByTestId('settings-language').selectOptions('zh-Hans');
    await page.getByRole('button', { name: '发送测试通知' }).click();

    expect(window.gitify.nativeNotifications.show).toHaveBeenCalledExactlyOnceWith({
      id: 'test',
      title: 'Gitify 测试通知',
      body: 'Gitify 的桌面通知会显示在这里。',
    });
    expect(window.gitify.notificationSoundPath).not.toHaveBeenCalled();
  });

  it('switches the settings screen to Simplified Chinese and back', async ({ onTestFinished }) => {
    onTestFinished(async () => {
      await i18n.changeLanguage('en');
    });
    renderSettings(Theme.LIGHT, DesignLanguage.CLASSIC);
    const language = page.getByTestId('settings-language');
    await language.selectOptions('zh-Hans');
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('zh-Hans');
      expect(document.querySelector('[data-testid="settings-language"]')).toHaveAttribute(
        'aria-label',
        '语言',
      );
      expect(document.body.textContent).toContain('外观');
    });
    await language.selectOptions('en');
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en');
      expect(document.body.textContent).toContain('Appearance');
    });
  });

  describe.each(THEME_VARIANTS)('$theme $designLanguage', ({ designLanguage, theme }) => {
    it('captures an open help popover', async () => {
      await openDesignHelp(theme, designLanguage);

      await expect(page.getByTestId('visual-root')).toMatchScreenshot(
        `settings-help-popover-${theme.toLowerCase()}-${designLanguage}`,
      );
    });

    it('captures selected segmented and select values', async () => {
      renderSettings(theme, designLanguage);

      await waitFor(() =>
        expect(
          document.querySelector(`[data-testid="choice-designLanguage-${designLanguage}"]`),
        ).not.toBeNull(),
      );

      expect(
        document
          .querySelector(`[data-testid="choice-designLanguage-${designLanguage}"]`)
          ?.getAttribute('aria-pressed'),
      ).toBe('true');
      expect(
        (document.querySelector('[data-testid="select-theme"]') as HTMLSelectElement | null)?.value,
      ).toBe(theme);

      await expect(page.getByTestId('visual-root')).toMatchScreenshot(
        `settings-choice-${theme.toLowerCase()}-${designLanguage}`,
      );
    });

    it('captures the notification volume reveal open', async () => {
      renderSettings(theme, designLanguage, { playSound: true });

      await scrollToTestId('reveal-volume');

      expect(
        document.querySelector('[data-testid="reveal-volume"]')?.getAttribute('data-state'),
      ).toBe('open');
      // oxlint-disable-next-line typescript/await-thenable -- Vitest types omit `expect.element`'s poll promise
      await expect.element(page.getByTestId('settings-volume-group')).toBeVisible();

      await expect(page.getByTestId('visual-root')).toMatchScreenshot(
        `settings-volume-reveal-${theme.toLowerCase()}-${designLanguage}`,
      );
    });

    it('captures the global shortcut reveal open', async () => {
      renderSettings(theme, designLanguage, { keyboardShortcut: true });

      await scrollToTestId('reveal-shortcutRecorder');

      expect(
        document
          .querySelector('[data-testid="reveal-shortcutRecorder"]')
          ?.getAttribute('data-state'),
      ).toBe('open');
      // oxlint-disable-next-line typescript/await-thenable -- Vitest types omit `expect.element`'s poll promise
      await expect.element(page.getByTestId('settings-shortcut-group')).toBeVisible();

      await expect(page.getByTestId('visual-root')).toMatchScreenshot(
        `settings-shortcut-reveal-${theme.toLowerCase()}-${designLanguage}`,
      );
    });

    it('captures the reset settings confirmation', async () => {
      renderSettings(theme, designLanguage);

      await scrollToTestId('settings-reset');
      await page.getByTestId('settings-reset').click();

      await waitFor(() => {
        const dialog = document.querySelector('[role="alertdialog"]');
        expect(dialog?.textContent).toContain('Reset settings?');
      });

      try {
        expect(document.querySelector('.bg-gitify-footer')?.getBoundingClientRect().bottom).toBe(
          window.innerHeight,
        );
        await expect(page.getByTestId('visual-root')).toMatchScreenshot(
          `settings-reset-confirmation-${theme.toLowerCase()}-${designLanguage}`,
        );
      } finally {
        // Primer mounts a separate root. Close it before the route and portal container unmount.
        await page.getByRole('button', { name: 'Cancel' }).click();
        await waitFor(() => expect(document.querySelector('[role="alertdialog"]')).toBeNull());
      }
    });
  });
});
