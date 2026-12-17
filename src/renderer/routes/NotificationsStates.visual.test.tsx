import { waitFor } from '@testing-library/react';

import { page } from 'vite-plus/test/browser';

import { setNotificationsOverrides } from '../__helpers__/hook-mocks';
import { renderRoute } from '../__helpers__/visual-utils';
import { mockGitHubCloudAccount } from '../__mocks__/account-mocks';

import { DesignLanguage, Theme } from '../types';

import i18n from '../i18n';
import { getErrorDetails } from '../utils/core/errors';
import { NotificationsRoute } from './Notifications';

const THEME_VARIANTS = [
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.DARK },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.DARK },
] as const;

const STATES = [
  {
    name: 'all-read',
    heading: /No new\s+notifications/,
    prepare: () =>
      setNotificationsOverrides({
        globalError: undefined,
        hasNotifications: false,
        notificationCount: 0,
        notifications: [],
        status: 'success',
      }),
  },
  {
    name: 'offline',
    heading: 'Network Offline',
    prepare: () => setNotificationsOverrides({ status: 'offline' }),
  },
  {
    name: 'error',
    heading: 'Network Error',
    prepare: () =>
      setNotificationsOverrides({ globalError: getErrorDetails('NETWORK'), status: 'error' }),
  },
] as const;

describe('renderer/routes/Notifications states visual regression', () => {
  it('updates the IP allowlist guidance when the language changes', async ({ onTestFinished }) => {
    const language = i18n.language;
    onTestFinished(async () => {
      await i18n.changeLanguage(language);
    });
    setNotificationsOverrides({ globalError: getErrorDetails('IP_ALLOWLIST'), status: 'error' });
    renderRoute(<NotificationsRoute />, {
      theme: Theme.LIGHT,
      designLanguage: DesignLanguage.CLASSIC,
      accounts: [mockGitHubCloudAccount],
    });
    await waitFor(() => expect(document.body.textContent).toContain('VPN or an approved network'));
    await i18n.changeLanguage('zh-Hans');
    await waitFor(() => expect(document.body.textContent).toContain('VPN 或获准使用的网络'));
    expect(document.body.textContent).not.toContain('Network access restricted');
  });

  describe.each(THEME_VARIANTS)('$theme $designLanguage', ({ designLanguage, theme }) => {
    it.each(STATES)('captures $name', async ({ heading, name, prepare }) => {
      prepare();

      renderRoute(<NotificationsRoute />, {
        theme,
        designLanguage,
        accounts: [mockGitHubCloudAccount],
      });

      await waitFor(() => expect(document.body.textContent).toMatch(heading));

      await expect(page.getByTestId('visual-root')).toMatchScreenshot(
        `notifications-${name}-${theme.toLowerCase()}-${designLanguage}`,
      );
    });
  });
});
