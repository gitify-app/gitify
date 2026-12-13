import userEvent from '@testing-library/user-event';

import { navigateMock, renderWithProviders } from '../__helpers__/test-utils';
import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
} from '../__mocks__/account-mocks';

import { useSettingsStore } from '../stores';

import * as comms from '../utils/system/comms';
import * as links from '../utils/system/links';
import { GlobalShortcuts } from './GlobalShortcuts';

describe('components/GlobalShortcuts.tsx', () => {
  const fetchNotificationsMock = vi.fn();
  const quitAppSpy = vi.spyOn(comms, 'quitApp').mockImplementation(vi.fn());

  let updateSettingSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    updateSettingSpy = vi.spyOn(useSettingsStore.getState(), 'updateSetting');
  });

  describe('key bindings', () => {
    describe('ignores keys that are not valid', () => {
      it('ignores an unbound key', async () => {
        renderWithProviders(<GlobalShortcuts />);

        await userEvent.keyboard('z');

        expect(navigateMock).not.toHaveBeenCalled();
      });
    });

    describe('home', () => {
      it('navigates home when pressing H key', async () => {
        renderWithProviders(<GlobalShortcuts />);

        await userEvent.keyboard('h');

        expect(navigateMock).toHaveBeenCalledWith('/', { replace: true });
      });
    });

    describe('openHostNotifications', () => {
      const openHostNotificationsSpy = vi
        .spyOn(links, 'openHostNotifications')
        .mockImplementation(vi.fn());

      it('opens primary account GitHub notifications webpage when pressing N while logged in', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('n');

        expect(openHostNotificationsSpy).toHaveBeenCalledTimes(1);
      });

      it('does not open primary account GitHub notifications webpage when logged out', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [],
        });

        await userEvent.keyboard('n');

        expect(openHostNotificationsSpy).not.toHaveBeenCalled();
      });
    });

    describe('focus mode', () => {
      it('toggles focus when pressing W while logged in', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('w');

        expect(updateSettingSpy).toHaveBeenCalledWith('participating', true);
      });

      it('does not toggle focus mode when loading', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          status: 'loading',
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('w');

        expect(updateSettingSpy).not.toHaveBeenCalled();
      });

      it('does not toggle focus mode when logged out', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [],
        });

        await userEvent.keyboard('w');

        expect(updateSettingSpy).not.toHaveBeenCalled();
      });
    });

    describe('filters', () => {
      it('toggles filters when pressing F while logged in', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('f');

        expect(navigateMock).toHaveBeenCalledWith('/filters');
      });

      it('does not toggle filters when logged out', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [],
        });

        await userEvent.keyboard('f');

        expect(navigateMock).not.toHaveBeenCalled();
      });
    });

    describe('inbox and issues', () => {
      it('opens Inbox on B and Issues on I while logged in', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('b');
        expect(navigateMock).toHaveBeenCalledWith('/inbox');

        navigateMock.mockClear();
        await userEvent.keyboard('i');
        expect(navigateMock).toHaveBeenCalledWith('/issues');
      });

      it('does not open Inbox or Issues when logged out', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [],
        });

        await userEvent.keyboard('b');
        await userEvent.keyboard('i');

        expect(navigateMock).not.toHaveBeenCalled();
      });
    });

    describe('pull requests', () => {
      it('opens the in-app pull request views when pressing P while logged in', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('p');

        expect(navigateMock).toHaveBeenCalledWith('/pull-requests');
      });

      it('does not open the pull request views when logged out', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [],
        });

        await userEvent.keyboard('p');

        expect(navigateMock).not.toHaveBeenCalled();
      });

      it('does not open the pull request views for an unsupported account', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubEnterpriseServerAccount],
        });

        await userEvent.keyboard('p');

        expect(navigateMock).not.toHaveBeenCalled();
      });
    });

    describe('refresh', () => {
      it('refreshes notifications when pressing R key', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          fetchNotifications: fetchNotificationsMock,
        });

        await userEvent.keyboard('r');

        expect(navigateMock).toHaveBeenCalledWith('/', { replace: true });
        expect(fetchNotificationsMock).toHaveBeenCalledTimes(1);
      });

      it('does not refresh when status is loading', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          status: 'loading',
        });

        await userEvent.keyboard('r');

        expect(fetchNotificationsMock).not.toHaveBeenCalled();
      });

      it('refreshes the active view instead of notifications on a view route', async () => {
        fetchNotificationsMock.mockClear();

        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
          fetchNotifications: fetchNotificationsMock,
          initialEntries: ['/inbox'],
          status: 'success',
        });

        await userEvent.keyboard('r');

        expect(navigateMock).not.toHaveBeenCalled();
        expect(fetchNotificationsMock).not.toHaveBeenCalled();
      });
    });

    describe('settings', () => {
      it('toggles settings when pressing S while logged in', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('s');

        expect(navigateMock).toHaveBeenCalledWith('/settings');
      });

      it('does not toggle settings when logged out', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [],
        });

        await userEvent.keyboard('s');

        expect(navigateMock).not.toHaveBeenCalled();
      });
    });

    describe('accounts', () => {
      it('navigates to accounts when pressing A on settings route', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          initialEntries: ['/settings'],
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('a');

        expect(navigateMock).toHaveBeenCalledWith('/accounts');
      });

      it('does not trigger accounts when not on settings route', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('a');

        expect(navigateMock).not.toHaveBeenCalledWith('/accounts');
      });
    });

    describe('quit app', () => {
      it('quits the app when pressing Q on settings route', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          initialEntries: ['/settings'],
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('q');

        expect(quitAppSpy).toHaveBeenCalledTimes(1);
      });

      it('does not quit the app when not on settings route', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
        });

        await userEvent.keyboard('q');

        expect(quitAppSpy).not.toHaveBeenCalled();
      });
    });

    describe('modifiers', () => {
      it('ignores shortcuts when typing in an input', async () => {
        renderWithProviders(
          <>
            <GlobalShortcuts />
            <input id="test-input" />
          </>,
          {
            accounts: [mockGitHubCloudAccount],
          },
        );

        const input = document.getElementById('test-input') as HTMLTextAreaElement;
        input.focus();
        await userEvent.type(input, 'h');

        expect(navigateMock).not.toHaveBeenCalled();
      });

      it('ignores shortcuts when typing in a textarea', async () => {
        renderWithProviders(
          <>
            <GlobalShortcuts />
            <textarea id="test-textarea" />
          </>,
          {
            accounts: [mockGitHubCloudAccount],
          },
        );

        const textarea = document.getElementById('test-textarea') as HTMLTextAreaElement;
        textarea.focus();
        await userEvent.type(textarea, 'h');

        expect(navigateMock).not.toHaveBeenCalled();
      });

      it('ignores shortcuts when modifier keys are pressed', async () => {
        renderWithProviders(<GlobalShortcuts />, {
          accounts: [mockGitHubCloudAccount],
        });

        const event = new KeyboardEvent('keydown', { key: 'h', metaKey: true });
        navigateMock.mockClear();
        document.dispatchEvent(event);

        expect(navigateMock).not.toHaveBeenCalled();
      });
    });
  });
});
