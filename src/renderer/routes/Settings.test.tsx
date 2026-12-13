import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { navigateMock, renderWithProviders } from '../__helpers__/test-utils';
import { mockGitHubCloudAccount } from '../__mocks__/account-mocks';

import { SettingsRoute } from './Settings';

describe('renderer/routes/Settings.tsx', () => {
  const fetchNotificationsMock = vi.fn();

  it('renders the settings outline and primary controls for every section', async () => {
    await act(async () => {
      renderWithProviders(<SettingsRoute />, {
        accounts: [mockGitHubCloudAccount],
        initialEntries: ['/settings'],
      });
    });

    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual([
      'Settings',
      'Appearance',
      'Notifications',
      'Fetch',
      'Behavior',
      'GitHub',
      'Missing notification scopes',
      'Display',
      'Alerts',
      'Tray',
      'System',
    ]);

    const expectSetting = (label: string) => {
      expect(
        screen.getByText(label, { selector: 'button, span', ignore: '.sr-only' }),
      ).toBeInTheDocument();
    };

    // Appearance
    for (const label of ['Design', 'Theme', 'Increase contrast', 'Zoom']) {
      expectSetting(label);
    }

    // Notifications -> Fetch
    for (const label of [
      'Fetch interval',
      'Fetch all notifications',
      'Fetch read and done notifications',
    ]) {
      expectSetting(label);
    }

    // Notifications -> Behavior
    for (const label of ['Show account header', 'Delay notification removal']) {
      expectSetting(label);
    }

    // Notifications -> GitHub
    for (const label of [
      'Fetch only participating',
      'Fetch detailed notifications',
      'Mark as done on open',
      'Mark as done on unsubscribe',
    ]) {
      expectSetting(label);
    }

    // Display
    for (const label of ['Group by', 'Show full titles', 'Show reference', 'Show metrics']) {
      expectSetting(label);
    }

    // Alerts
    for (const label of [
      'Show desktop notifications',
      'Play notification sound',
      'Notification volume',
      'Show app update notifications',
    ]) {
      expectSetting(label);
    }

    // Tray
    for (const label of [
      'Show notification count',
      'Highlight unread notifications',
      'Idle icon',
    ]) {
      expectSetting(label);
    }

    // System
    for (const label of [
      'Link focus',
      'Enable global shortcut',
      'Global shortcut',
      'Keep window open when unfocused',
      'Launch at startup',
    ]) {
      expectSetting(label);
    }

    // Footer + reset
    expect(screen.getByRole('button', { name: 'Accounts' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset Settings' })).toBeInTheDocument();
  });

  it('separates notification, display, and alert ownership', async () => {
    await act(async () => {
      renderWithProviders(<SettingsRoute />, {
        accounts: [mockGitHubCloudAccount],
        initialEntries: ['/settings'],
      });
    });

    const section = (name: string) => {
      const fieldset = screen.getByRole('heading', { name }).closest('fieldset');

      if (!fieldset) {
        throw new Error(`Could not find the ${name} settings section`);
      }

      return fieldset;
    };

    const appearance = section('Appearance');
    const display = section('Display');
    const notifications = section('Notifications');
    const alerts = section('Alerts');
    const system = section('System');

    expect(within(display).getByRole('button', { name: 'Show metrics' })).toBeInTheDocument();
    expect(within(display).getByRole('button', { name: 'Show full titles' })).toBeInTheDocument();
    expect(within(display).getByRole('button', { name: 'Show reference' })).toBeInTheDocument();
    expect(within(display).getByRole('button', { name: 'Help: Group by' })).toBeInTheDocument();
    expect(
      within(notifications).queryByRole('button', { name: 'Show metrics' }),
    ).not.toBeInTheDocument();
    expect(
      within(notifications).queryByRole('button', { name: 'Show full titles' }),
    ).not.toBeInTheDocument();
    expect(
      within(notifications).queryByRole('button', { name: 'Show desktop notifications' }),
    ).not.toBeInTheDocument();
    expect(
      within(appearance).queryByRole('button', { name: 'Show full titles' }),
    ).not.toBeInTheDocument();
    expect(
      within(alerts).getByRole('button', { name: 'Show desktop notifications' }),
    ).toBeInTheDocument();
    expect(
      within(alerts).getByRole('button', { name: 'Show app update notifications' }),
    ).toBeInTheDocument();
    expect(within(alerts).queryByRole('button', { name: 'Show metrics' })).not.toBeInTheDocument();
    expect(
      within(system).queryByRole('button', { name: 'Show desktop notifications' }),
    ).not.toBeInTheDocument();
    expect(
      within(system).queryByRole('button', { name: 'Show app update notifications' }),
    ).not.toBeInTheDocument();
  });

  it('goes back by pressing the icon', async () => {
    await act(async () => {
      renderWithProviders(<SettingsRoute />, {
        initialEntries: ['/settings'],
        fetchNotifications: fetchNotificationsMock,
      });
    });

    await userEvent.click(screen.getByRole('button', { name: 'Go back' }));

    expect(fetchNotificationsMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledWith(-1);
  });
});
