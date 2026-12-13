import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import {
  mockClosedPullRequestViewItem,
  mockDraftPullRequestViewItem,
  mockMergedPullRequestViewItem,
  mockOpenPullRequestViewItem,
} from '../../__mocks__/pull-request-view-mocks';
import { mockSettings } from '../../__mocks__/state-mocks';

import { GroupBy } from '../../types';

import * as comms from '../../utils/system/comms';
import { PullRequestViewRow } from './PullRequestViewRow';

describe('renderer/components/pullRequests/PullRequestViewRow.tsx', () => {
  const openExternalLinkSpy = vi.spyOn(comms, 'openExternalLink').mockImplementation(vi.fn());

  beforeEach(() => {
    openExternalLinkSpy.mockClear();
  });

  it('renders an open pull request with its identity and status', () => {
    renderWithProviders(<PullRequestViewRow item={mockOpenPullRequestViewItem} />, {
      settings: { ...mockSettings, groupBy: GroupBy.DATE },
    });

    expect(screen.getByText('Add pull request views')).toBeInTheDocument();
    expect(screen.getByText('#101')).toBeInTheDocument();
    expect(screen.getByText('gitify-app/gitify')).toBeInTheDocument();
    expect(screen.getByTitle('octocat')).toBeInTheDocument();
    expect(screen.getByLabelText('Open')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Review required' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Checks pending' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '3 comments' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /1 label/ })).toBeInTheDocument();
  });

  it('omits the repository header when rows are grouped by repository', () => {
    renderWithProviders(<PullRequestViewRow item={mockOpenPullRequestViewItem} />, {
      settings: { ...mockSettings, groupBy: GroupBy.REPOSITORY },
    });

    expect(screen.getByText('Add pull request views')).toBeInTheDocument();
    expect(screen.getByText('#101')).toBeInTheDocument();
    expect(screen.queryByTestId('pull-request-view-repository')).not.toBeInTheDocument();
  });

  it.each([
    ['Draft', mockDraftPullRequestViewItem, 'Draft'],
    ['Merged', mockMergedPullRequestViewItem, 'Merged'],
    ['Closed', mockClosedPullRequestViewItem, 'Closed'],
  ] as const)('renders a %s pull request', (_name, item, stateLabel) => {
    renderWithProviders(<PullRequestViewRow item={item} />);
    expect(screen.getByLabelText(stateLabel)).toBeInTheDocument();
  });

  it('opens the pull request when the row is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PullRequestViewRow item={mockOpenPullRequestViewItem} />);

    await user.click(screen.getByTestId('pull-request-view-row-content'));

    expect(openExternalLinkSpy).toHaveBeenCalledWith(mockOpenPullRequestViewItem.url);
  });

  it('opens the pull request from the hover action', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PullRequestViewRow item={mockOpenPullRequestViewItem} />);

    await user.click(screen.getByTestId('pull-request-view-open'));

    expect(openExternalLinkSpy).toHaveBeenCalledWith(mockOpenPullRequestViewItem.url);
  });

  it('falls back when the author is unavailable', () => {
    renderWithProviders(
      <PullRequestViewRow item={{ ...mockOpenPullRequestViewItem, author: undefined }} />,
    );

    expect(screen.getByText('Unknown author')).toBeInTheDocument();
  });

  it('does not expose notification state or actions', () => {
    renderWithProviders(<PullRequestViewRow item={mockOpenPullRequestViewItem} />);

    expect(screen.queryByTestId('notification-mark-as-read')).not.toBeInTheDocument();
    expect(screen.queryByTestId('notification-mark-as-done')).not.toBeInTheDocument();
    expect(screen.queryByTestId('notification-unsubscribe-from-thread')).not.toBeInTheDocument();
  });
});
