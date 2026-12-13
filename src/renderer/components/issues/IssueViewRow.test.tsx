import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import { mockClosedIssueViewItem, mockOpenIssueViewItem } from '../../__mocks__/issue-view-mocks';
import { mockSettings } from '../../__mocks__/state-mocks';

import { GroupBy } from '../../types';

import * as comms from '../../utils/system/comms';
import { IssueViewRow } from './IssueViewRow';

describe('renderer/components/issues/IssueViewRow.tsx', () => {
  const openExternalLinkSpy = vi.spyOn(comms, 'openExternalLink').mockImplementation(vi.fn());

  beforeEach(() => {
    openExternalLinkSpy.mockClear();
  });

  it('renders an open issue with its identity and indicators', () => {
    renderWithProviders(<IssueViewRow item={mockOpenIssueViewItem} />, {
      settings: { ...mockSettings, groupBy: GroupBy.DATE },
    });

    expect(screen.getByText('Add issue views')).toBeInTheDocument();
    expect(screen.getByText('#201')).toBeInTheDocument();
    expect(screen.getByText('gitify-app/gitify')).toBeInTheDocument();
    expect(screen.getByTitle('octocat')).toBeInTheDocument();
    expect(screen.getByLabelText('Open')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2 comments' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /1 label/ })).toBeInTheDocument();
  });

  it('omits the repository header when rows are grouped by repository', () => {
    renderWithProviders(<IssueViewRow item={mockOpenIssueViewItem} />, {
      settings: { ...mockSettings, groupBy: GroupBy.REPOSITORY },
    });

    expect(screen.getByText('Add issue views')).toBeInTheDocument();
    expect(screen.getByText('#201')).toBeInTheDocument();
    expect(screen.queryByTestId('issue-view-repository')).not.toBeInTheDocument();
  });

  it('renders a closed issue', () => {
    renderWithProviders(<IssueViewRow item={mockClosedIssueViewItem} />);
    expect(screen.getByLabelText('Closed')).toBeInTheDocument();
  });

  it('opens the issue from the row and hover action', async () => {
    const user = userEvent.setup();
    renderWithProviders(<IssueViewRow item={mockOpenIssueViewItem} />);

    await user.click(screen.getByTestId('issue-view-row-content'));
    await user.click(screen.getByTestId('issue-view-open'));

    expect(openExternalLinkSpy).toHaveBeenCalledTimes(2);
    expect(openExternalLinkSpy).toHaveBeenCalledWith(mockOpenIssueViewItem.url);
  });

  it('does not expose notification actions', () => {
    renderWithProviders(<IssueViewRow item={mockOpenIssueViewItem} />);

    expect(screen.queryByTestId('notification-mark-as-read')).not.toBeInTheDocument();
    expect(screen.queryByTestId('notification-mark-as-done')).not.toBeInTheDocument();
    expect(screen.queryByTestId('notification-unsubscribe-from-thread')).not.toBeInTheDocument();
  });
});
