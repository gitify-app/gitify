import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import { mockIssueViewDefinitions } from '../../__mocks__/issue-view-mocks';

import { IssueViewSectionHeader } from './IssueViewSectionHeader';

const assigned = mockIssueViewDefinitions.find((view) => view.id === 'assigned')!;

describe('renderer/components/issues/IssueViewSectionHeader.tsx', () => {
  it('shows the label, count, and expanded state', () => {
    renderWithProviders(
      <IssueViewSectionHeader
        count={5}
        definition={assigned}
        isCollapsed={false}
        isFetching={false}
        onOpenSearch={vi.fn()}
        onRefresh={vi.fn()}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.getByText('Assigned to me')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByTestId('issue-view-header-toggle')).toHaveAttribute('aria-expanded', 'true');
  });

  it('invokes toggle, refresh, and open actions', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onRefresh = vi.fn();
    const onOpenSearch = vi.fn();

    renderWithProviders(
      <IssueViewSectionHeader
        count={undefined}
        definition={assigned}
        isCollapsed
        isFetching={false}
        onOpenSearch={onOpenSearch}
        onRefresh={onRefresh}
        onToggle={onToggle}
      />,
    );

    await user.click(screen.getByTestId('issue-view-toggle'));
    await user.click(screen.getByTestId('issue-view-refresh'));
    await user.click(screen.getByTestId('issue-view-open-search'));

    expect(onToggle).toHaveBeenCalled();
    expect(onRefresh).toHaveBeenCalled();
    expect(onOpenSearch).toHaveBeenCalled();
  });
});
