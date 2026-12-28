import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { navigateMock, renderWithProviders } from '../__helpers__/test-utils';
import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
} from '../__mocks__/account-mocks';
import { mockMultipleAccountNotifications } from '../__mocks__/notifications-mocks';
import { mockSettings } from '../__mocks__/state-mocks';

import { useSettingsStore } from '../stores';

import { getAccountUUID } from '../utils/auth/utils';
import { getErrorDetails } from '../utils/core/errors';
import { NotificationsRoute } from './Notifications';

vi.mock('../components/notifications/NotificationList', () => ({
  NotificationList: () => <p>NotificationList</p>,
}));

vi.mock('../components/AllRead', () => ({
  AllRead: () => <p>AllRead</p>,
}));

vi.mock('../components/Loading', () => ({
  Loading: () => <p>Loading</p>,
}));

vi.mock('../components/Oops', () => ({
  Oops: () => <p>Oops</p>,
}));

describe('renderer/routes/Notifications.tsx', () => {
  it.each([
    ['empty', 'AllRead'],
    ['populated', 'NotificationList'],
    ['denied', 'Oops'],
  ])('can hide the SSO warning in the %s inbox', async (state, expectedView) => {
    const error = state === 'denied' ? getErrorDetails('ACTION_FORBIDDEN') : null;
    renderWithProviders(<NotificationsRoute />, {
      accounts: [mockGitHubCloudAccount],
      notifications: [
        { account: mockGitHubCloudAccount, notifications: [], error, ssoRequired: true },
      ],
      hasNotifications: state === 'populated',
      status: error ? 'error' : 'success',
      globalError: error ?? undefined,
    });

    expect(screen.getByText(/Authorize SSO to see all notifications/)).toBeInTheDocument();
    expect(screen.getByText(expectedView)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Manage Accounts' }));
    expect(navigateMock).toHaveBeenCalledWith('/accounts');

    act(() => useSettingsStore.getState().updateSetting('hideInboxSsoWarning', true));

    expect(screen.queryByText(/Authorize SSO to see all notifications/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Manage Accounts' })).not.toBeInTheDocument();
    expect(screen.getByText(expectedView)).toBeInTheDocument();

    act(() => useSettingsStore.getState().updateSetting('hideInboxSsoWarning', false));

    expect(screen.getByText(/Authorize SSO to see all notifications/)).toBeInTheDocument();
  });

  it('hides SSO warnings for accounts excluded by the inbox filter', () => {
    renderWithProviders(<NotificationsRoute />, {
      accounts: [mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount],
      notifications: [
        { account: mockGitHubCloudAccount, notifications: [], error: null, ssoRequired: true },
      ],
      filters: { accounts: [getAccountUUID(mockGitHubEnterpriseServerAccount)] },
    });
    expect(screen.queryByText(/Authorize SSO to see all notifications/)).not.toBeInTheDocument();
  });

  it('renders itself & its children (with notifications)', () => {
    const tree = renderWithProviders(<NotificationsRoute />, {
      notifications: mockMultipleAccountNotifications,
      hasNotifications: true,
    });

    expect(tree.container).toMatchSnapshot();
  });

  it('renders itself & its children (all read notifications)', () => {
    const tree = renderWithProviders(<NotificationsRoute />);
    expect(screen.getByText('AllRead')).toBeInTheDocument();
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
    expect(tree.container).toMatchSnapshot();
  });

  it('renders loading state instead of all-read while notifications are loading', () => {
    const tree = renderWithProviders(<NotificationsRoute />, {
      status: 'loading',
    });

    expect(screen.getByText('Loading')).toBeInTheDocument();
    expect(screen.queryByText('AllRead')).not.toBeInTheDocument();
    expect(tree.container).toMatchSnapshot();
  });

  it('keeps notifications visible during a background refresh', () => {
    renderWithProviders(<NotificationsRoute />, {
      notifications: mockMultipleAccountNotifications,
      hasNotifications: true,
      isFetching: true,
    });

    expect(screen.getByText('NotificationList')).toBeInTheDocument();
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
  });

  it('keeps all-read visible during a background refresh with an empty inbox', () => {
    renderWithProviders(<NotificationsRoute />, {
      isFetching: true,
    });

    expect(screen.getByText('AllRead')).toBeInTheDocument();
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
  });

  it('shows loading rather than an offline error for a paused online query', () => {
    renderWithProviders(<NotificationsRoute />, {
      status: 'paused',
    });

    expect(screen.getByText('Loading')).toBeInTheDocument();
    expect(screen.queryByText('Oops')).not.toBeInTheDocument();
    expect(screen.queryByText('AllRead')).not.toBeInTheDocument();
  });

  it('prefers the error state over loading', () => {
    renderWithProviders(<NotificationsRoute />, {
      globalError: getErrorDetails('UNKNOWN'),
      status: 'error',
    });

    expect(screen.getByText('Oops')).toBeInTheDocument();
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
  });

  it('renders itself & its children (show account header)', () => {
    const tree = renderWithProviders(<NotificationsRoute />, {
      notifications: [mockMultipleAccountNotifications[0]],
      hasNotifications: true,
      settings: { ...mockSettings, showAccountHeader: true },
    });
    expect(tree.container).toMatchSnapshot();
  });

  it('renders offline error when not online', () => {
    renderWithProviders(<NotificationsRoute />, {
      status: 'offline',
    });

    expect(screen.getByText('Oops')).toBeInTheDocument();
  });

  describe('error conditions - oops', () => {
    it.each([
      ['bad credentials', 'BAD_CREDENTIALS'],
      ['missing scopes', 'MISSING_SCOPES'],
      ['rate limited', 'RATE_LIMITED'],
      ['unknown error', 'UNKNOWN'],
    ] as const)('%s', (_name, errorType) => {
      const tree = renderWithProviders(<NotificationsRoute />, {
        status: 'error',
        globalError: getErrorDetails(errorType),
      });

      expect(tree.container).toMatchSnapshot();
    });

    it('default error', () => {
      const tree = renderWithProviders(<NotificationsRoute />, {
        status: 'error',
        globalError: undefined,
      });

      expect(tree.container).toMatchSnapshot();
    });
  });
});
