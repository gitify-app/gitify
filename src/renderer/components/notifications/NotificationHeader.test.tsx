import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import { mockGitifyNotification } from '../../__mocks__/notifications-mocks';
import { mockSettings } from '../../__mocks__/state-mocks';

import { GroupBy } from '../../types';

import * as comms from '../../utils/system/comms';
import { NotificationHeader, type NotificationHeaderProps } from './NotificationHeader';

describe('renderer/components/notifications/NotificationHeader.tsx', () => {
  it('renders itself & its children - group by repositories', async () => {
    const props: NotificationHeaderProps = {
      notification: mockGitifyNotification,
    };

    const tree = renderWithProviders(<NotificationHeader {...props} />, {
      settings: { ...mockSettings, groupBy: GroupBy.REPOSITORY },
    });

    expect(tree.container).toMatchSnapshot();
  });

  describe('group by date', () => {
    it('shows the repository context', async () => {
      const props: NotificationHeaderProps = {
        notification: mockGitifyNotification,
      };

      const tree = renderWithProviders(<NotificationHeader {...props} />, {
        settings: { ...mockSettings, groupBy: GroupBy.DATE },
      });

      expect(screen.getByText('gitify-app/notifications-test')).toBeInTheDocument();
      expect(tree.container).toMatchSnapshot();
    });
  });

  it('opens notification user profile - group by date', async () => {
    const openExternalLinkSpy = vi.spyOn(comms, 'openExternalLink').mockImplementation(vi.fn());

    const props: NotificationHeaderProps = {
      notification: mockGitifyNotification,
    };

    renderWithProviders(<NotificationHeader {...props} />, {
      settings: { ...mockSettings, groupBy: GroupBy.DATE },
    });

    await userEvent.click(screen.getByTestId('view-repository'));

    expect(openExternalLinkSpy).toHaveBeenCalledTimes(1);
    expect(openExternalLinkSpy).toHaveBeenCalledWith(props.notification.repository.htmlUrl);
  });
});
