import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fragment, type ReactElement, type Ref, useImperativeHandle } from 'react';

import { renderWithProviders } from '../../__helpers__/test-utils';
import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
} from '../../__mocks__/account-mocks';
import {
  mockGithubEnterpriseGitifyNotifications,
  mockMultipleAccountNotifications,
} from '../../__mocks__/notifications-mocks';

import { GroupBy } from '../../types';

import { getAccountUUID } from '../../utils/auth/utils';
import { NotificationList } from './NotificationList';

const list = { getState: vi.fn(), scrollToIndex: vi.fn() };

// LegendList virtualizes based on real scroll metrics, which happy-dom cannot
// provide. Renders every flattened item through the real renderItem callback so
// the component's useMemo flattening still runs and can be asserted on.
vi.mock('@legendapp/list/react', () => ({
  LegendList: ({
    data,
    keyExtractor,
    ref,
    renderItem,
  }: {
    data: unknown[];
    keyExtractor: (item: unknown) => string;
    ref: Ref<typeof list>;
    renderItem: (info: { item: unknown; index: number }) => ReactElement;
  }) => {
    useImperativeHandle(ref, () => list, []);
    return (
      <div>
        {data.map((item, index) => (
          <Fragment key={keyExtractor(item)}>{renderItem({ item, index })}</Fragment>
        ))}
      </div>
    );
  },
}));

function renderRepository(stickyRepositoryHeaders = true) {
  const header = document.createElement('div');
  const stopSize = vi.fn();
  const stopPosition = vi.fn();
  // The first account header occupies index 0, followed by its repository and two rows.
  const layout = {
    activeStickyIndex: 1,
    scroll: 120,
    positionAtIndex: () => 40,
    contentLength: 600,
    elementAtIndex: (index: number) => (index === 1 ? header : null),
    positionByKey: vi.fn<(key: string) => number | undefined>().mockReturnValue(300),
    listen: vi.fn<(name: string, update: () => void) => () => void>().mockReturnValue(stopSize),
    listenToPosition: vi
      .fn<(key: string, update: () => void) => () => void>()
      .mockReturnValue(stopPosition),
  };
  // LegendList snapshots the content length on each read.
  list.getState.mockImplementation(() => ({ ...layout }));
  const { unmount } = renderWithProviders(
    <NotificationList accountNotifications={mockMultipleAccountNotifications} showAccountHeader />,
    {
      accounts: [mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount],
      settings: { groupBy: GroupBy.REPOSITORY, stickyRepositoryHeaders },
    },
  );
  return { header, layout, stopSize, stopPosition, unmount };
}

describe('renderer/components/notifications/NotificationList.tsx', () => {
  describe('NotificationList', () => {
    afterEach(() => {
      list.getState.mockReset();
    });

    it('updates the pinned boundary as the next account moves and releases it on unmount', () => {
      const { header, layout, stopSize, stopPosition, unmount } = renderRepository();
      const nextAccount = `account-${getAccountUUID(mockGitHubEnterpriseServerAccount)}`;
      expect(layout.listenToPosition).toHaveBeenCalledExactlyOnceWith(
        nextAccount,
        expect.any(Function),
      );
      expect(layout.listen).toHaveBeenCalledExactlyOnceWith('totalSize', expect.any(Function));
      expect(layout.positionByKey).toHaveBeenCalledWith(nextAccount);
      expect(header.style.marginBlockEnd).toBe('300px');

      layout.contentLength = 640;
      layout.listen.mock.calls[0][1]();
      expect(header.style.marginBlockEnd).toBe('340px');

      layout.positionByKey.mockReturnValueOnce(undefined).mockReturnValue(400);
      const updatePosition = layout.listenToPosition.mock.calls[0][1];
      updatePosition();
      expect(header.style.marginBlockEnd).toBe('340px');
      updatePosition();
      expect(header.style.marginBlockEnd).toBe('240px');

      unmount();
      expect(stopSize).toHaveBeenCalledOnce();
      expect(stopPosition).toHaveBeenCalledOnce();
      expect(header.style.marginBlockEnd).toBe('');
    });

    it('collapses an unpinned repository without tracking boundaries or moving the list', async () => {
      renderRepository(false);
      await userEvent.click(screen.getAllByTestId('repository-toggle')[0]);
      expect(screen.getAllByTestId('notification-row')).toHaveLength(2);
      expect(list.getState).not.toHaveBeenCalled();
      expect(list.scrollToIndex).not.toHaveBeenCalled();
    });

    it('scrolls back to a pinned header only when collapsing its scrolled rows', async () => {
      const user = userEvent.setup();
      const { layout } = renderRepository();
      const toggle = screen.getAllByTestId('repository-toggle')[0];
      await user.click(toggle);
      expect(list.scrollToIndex).toHaveBeenCalledExactlyOnceWith({ index: 1, animated: false });
      expect(screen.getAllByTestId('notification-row')).toHaveLength(2);

      await user.click(toggle);
      expect(screen.getAllByTestId('notification-row')).toHaveLength(4);
      layout.activeStickyIndex = 5;
      await user.click(toggle);
      await user.click(toggle);
      layout.activeStickyIndex = 1;
      layout.scroll = 40;
      await user.click(toggle);
      expect(list.scrollToIndex).toHaveBeenCalledOnce();
    });

    it('renders account headers, repository headers and notification rows flattened in order', () => {
      renderWithProviders(
        <NotificationList
          accountNotifications={mockMultipleAccountNotifications}
          showAccountHeader
        />,
        {
          accounts: [mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount],
          settings: { groupBy: GroupBy.REPOSITORY },
        },
      );

      expect(screen.getAllByTestId('account-profile')).toHaveLength(2);
      expect(screen.getAllByTestId('repository-toggle')).toHaveLength(2);
      expect(screen.getAllByTestId('notification-row')).toHaveLength(4);
    });

    it('collapses an account when its header is toggled', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <NotificationList
          accountNotifications={mockMultipleAccountNotifications}
          showAccountHeader
        />,
        {
          accounts: [mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount],
          settings: { groupBy: GroupBy.REPOSITORY },
        },
      );

      await user.click(screen.getAllByTestId('account-toggle')[0]);

      expect(screen.getAllByTestId('account-profile')).toHaveLength(2);
      expect(screen.getAllByTestId('repository-toggle')).toHaveLength(1);
      expect(screen.getAllByTestId('notification-row')).toHaveLength(2);
    });

    it('collapses a repository when its header is toggled', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <NotificationList
          accountNotifications={mockMultipleAccountNotifications}
          showAccountHeader
        />,
        {
          accounts: [mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount],
          settings: { groupBy: GroupBy.REPOSITORY },
        },
      );

      await user.click(screen.getAllByTestId('repository-toggle')[0]);

      expect(screen.getAllByTestId('repository-toggle')).toHaveLength(2);
      expect(screen.getAllByTestId('notification-row')).toHaveLength(2);
    });

    it('renders an error row for a failed account and an all-read row for an empty account', () => {
      renderWithProviders(
        <NotificationList
          accountNotifications={[
            {
              account: mockGitHubCloudAccount,
              notifications: [],
              error: { title: 'Account failed', descriptions: ['Try again'], emojis: ['🔥'] },
            },
            {
              account: mockGitHubEnterpriseServerAccount,
              notifications: mockGithubEnterpriseGitifyNotifications,
              error: null,
            },
            {
              account: mockGitHubCloudAccount,
              notifications: [],
              error: null,
            },
          ]}
          showAccountHeader={false}
        />,
        {
          accounts: [mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount],
          settings: { groupBy: GroupBy.DATE },
        },
      );

      expect(screen.getByText('Account failed')).toBeInTheDocument();
      expect(screen.getByText(/No new notifications/)).toBeInTheDocument();
      expect(screen.getAllByTestId('notification-row')).toHaveLength(2);
    });
  });
});
