import { screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Fragment } from 'react';

import { renderWithProviders } from '../../__helpers__/test-utils';
import {
  buildMockPullRequestViewSections,
  mockPullRequestViewDefinitions,
} from '../../__mocks__/pull-request-view-mocks';
import { mockSettings } from '../../__mocks__/state-mocks';

import { GroupBy } from '../../types';
import type { PullRequestViewId } from '../../utils/forges/types';

import { getErrorDetails } from '../../utils/core/errors';
import { PullRequestViewList } from './PullRequestViewList';

// LegendList virtualizes based on real scroll metrics, which happy-dom cannot
// provide. Render every flattened item through the real renderItem callback.
vi.mock('@legendapp/list/react', () => ({
  LegendList: ({
    data,
    keyExtractor,
    renderItem,
  }: {
    data: unknown[];
    keyExtractor: (item: unknown) => string;
    renderItem: (info: { item: unknown }) => ReactElement;
  }) => (
    <div>
      {data.map((item) => (
        <Fragment key={keyExtractor(item)}>{renderItem({ item })}</Fragment>
      ))}
    </div>
  ),
}));

const SAVED_VIEWS: PullRequestViewId[] = [
  'authored',
  'assigned',
  'involves',
  'review-requests',
  'done',
];

function renderList(collapsed: ReadonlySet<PullRequestViewId>) {
  return renderWithProviders(
    <PullRequestViewList
      collapsed={collapsed}
      definitions={mockPullRequestViewDefinitions}
      onOpenSearch={vi.fn()}
      onRefresh={vi.fn()}
      onToggle={vi.fn()}
      sections={buildMockPullRequestViewSections()}
    />,
  );
}

describe('renderer/components/pullRequests/PullRequestViewList.tsx', () => {
  it('renders groups, section headers, and expanded rows', () => {
    renderList(new Set(SAVED_VIEWS));

    expect(screen.getByText('Inbox')).toBeInTheDocument();
    expect(screen.getByText('Saved views')).toBeInTheDocument();
    expect(screen.getByText('Needs your review')).toBeInTheDocument();
    expect(screen.getByText('Authored by me')).toBeInTheDocument();
    expect(screen.getAllByTestId('pull-request-view-row')).toHaveLength(3);
  });

  it('shows saved rows when the saved sections are expanded', () => {
    renderList(new Set());

    expect(screen.getAllByTestId('pull-request-view-row')).toHaveLength(5);
  });

  it('groups rows under repository headers when the setting is Repository', () => {
    renderList(new Set(SAVED_VIEWS));

    expect(screen.getAllByTestId('pull-request-view-repository-header').length).toBeGreaterThan(0);
  });

  it('omits repository headers when the setting is Date', () => {
    renderWithProviders(
      <PullRequestViewList
        collapsed={new Set(SAVED_VIEWS)}
        definitions={mockPullRequestViewDefinitions}
        onOpenSearch={vi.fn()}
        onRefresh={vi.fn()}
        onToggle={vi.fn()}
        sections={buildMockPullRequestViewSections()}
      />,
      { settings: { ...mockSettings, groupBy: GroupBy.DATE } },
    );

    expect(screen.queryByTestId('pull-request-view-repository-header')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('pull-request-view-row')).toHaveLength(3);
  });

  it('renders loading, empty, and error section states', () => {
    const sections = buildMockPullRequestViewSections().map((section) => {
      if (section.definition.id === 'needs-review') {
        return { ...section, isLoading: true, items: [], totalCount: undefined };
      }
      if (section.definition.id === 'team-review') {
        return { ...section, items: [], totalCount: 0 };
      }
      if (section.definition.id === 'drafts') {
        return { ...section, error: getErrorDetails('RATE_LIMITED') };
      }
      return section;
    });

    renderWithProviders(
      <PullRequestViewList
        collapsed={new Set(SAVED_VIEWS)}
        definitions={mockPullRequestViewDefinitions}
        onOpenSearch={vi.fn()}
        onRefresh={vi.fn()}
        onToggle={vi.fn()}
        sections={sections}
      />,
    );

    expect(screen.getByTestId('pull-request-view-loading')).toBeInTheDocument();
    expect(screen.getAllByTestId('pull-request-view-empty').length).toBeGreaterThan(0);
    expect(screen.getByTestId('pull-request-view-error')).toBeInTheDocument();
  });

  it('renders the first-page footer when the total exceeds the rows', () => {
    renderList(new Set(SAVED_VIEWS));

    expect(screen.getByTestId('pull-request-view-more')).toHaveTextContent('Showing first 1 of 3');
  });

  it('omits unsupported search sections while keeping the Done link row', () => {
    const sections = buildMockPullRequestViewSections().map((section) => ({
      ...section,
      isUnsupported: section.definition.group === 'saved',
    }));

    renderWithProviders(
      <PullRequestViewList
        collapsed={new Set()}
        definitions={mockPullRequestViewDefinitions}
        onOpenSearch={vi.fn()}
        onRefresh={vi.fn()}
        onToggle={vi.fn()}
        sections={sections}
      />,
    );

    expect(screen.getByText('Saved views')).toBeInTheDocument();
    expect(screen.getByTestId('pull-request-view-link')).toHaveTextContent('Done');
    expect(screen.queryByText('Authored by me')).not.toBeInTheDocument();
  });
});
