import { waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router';

import { page, userEvent } from 'vite-plus/test/browser';

import { renderRoute } from '../__helpers__/visual-utils';
import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
} from '../__mocks__/account-mocks';

import { DesignLanguage, Theme } from '../types';

import { AccountsRoute } from './Accounts';
import { NotificationsRoute } from './Notifications';

const accounts = [mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount];

const THEME_VARIANTS = [
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.DARK },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.DARK },
] as const;

describe('renderer/routes/Accounts visual regression', () => {
  it('follows organization SSO guidance from an empty inbox to the affected account’s token settings', async () => {
    renderRoute(
      <Routes>
        <Route element={<NotificationsRoute />} path="/" />
        <Route element={<AccountsRoute />} path="/accounts" />
      </Routes>,
      {
        theme: Theme.LIGHT,
        designLanguage: DesignLanguage.CLASSIC,
        accounts,
        notifications: [
          { account: mockGitHubCloudAccount, notifications: [], error: null },
          {
            account: mockGitHubEnterpriseServerAccount,
            notifications: [],
            error: null,
            ssoRequired: true,
          },
        ],
      },
    );

    await page.getByRole('button', { name: 'Manage Accounts' }).click();
    const settings = page.getByRole('button', { name: /Open token settings/ });
    await expect.element(settings).toBeVisible();
    (settings.element() as HTMLButtonElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(window.gitify.openExternalLink).toHaveBeenCalledWith(
      'https://github.gitify.io/settings/tokens',
      expect.any(Boolean),
    );
  });

  describe.each(THEME_VARIANTS)('$theme $designLanguage', ({ designLanguage, theme }) => {
    it('captures the add-account menu open', async () => {
      renderRoute(<AccountsRoute />, {
        theme,
        designLanguage,
        accounts,
        initialEntries: ['/accounts'],
      });

      await waitFor(() =>
        expect(document.querySelector('[data-testid="account-add-new"]')).not.toBeNull(),
      );
      await page.getByTestId('account-add-new').click();

      await waitFor(() =>
        expect(document.querySelector('[data-testid="account-add-forge-github"]')).not.toBeNull(),
      );

      await expect(page.getByTestId('visual-root')).toMatchScreenshot(
        `accounts-add-menu-${theme.toLowerCase()}-${designLanguage}`,
      );
    });
  });
});
