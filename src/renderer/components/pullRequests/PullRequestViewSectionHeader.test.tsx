import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import { mockPullRequestViewDefinitions } from '../../__mocks__/pull-request-view-mocks';

import { PullRequestViewSectionHeader } from './PullRequestViewSectionHeader';

const needsReview = mockPullRequestViewDefinitions.find((view) => view.id === 'needs-review')!;

describe('renderer/components/pullRequests/PullRequestViewSectionHeader.tsx', () => {
  it('shows the label, count, and expanded state', () => {
    renderWithProviders(
      <PullRequestViewSectionHeader
        count={12}
        definition={needsReview}
        isCollapsed={false}
        isFetching={false}
        onOpenSearch={vi.fn()}
        onRefresh={vi.fn()}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.getByText('Needs your review')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByTestId('pull-request-view-header-toggle')).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('invokes toggle, refresh, and open actions', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onRefresh = vi.fn();
    const onOpenSearch = vi.fn();

    renderWithProviders(
      <PullRequestViewSectionHeader
        count={undefined}
        definition={needsReview}
        isCollapsed
        isFetching={false}
        onOpenSearch={onOpenSearch}
        onRefresh={onRefresh}
        onToggle={onToggle}
      />,
    );

    expect(screen.getByTestId('pull-request-view-header-toggle')).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    await user.click(screen.getByTestId('pull-request-view-toggle'));
    await user.click(screen.getByTestId('pull-request-view-refresh'));
    await user.click(screen.getByTestId('pull-request-view-open-search'));

    expect(onToggle).toHaveBeenCalled();
    expect(onRefresh).toHaveBeenCalled();
    expect(onOpenSearch).toHaveBeenCalled();
  });
});
