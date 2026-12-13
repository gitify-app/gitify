import { screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Fragment } from 'react';

import { renderWithProviders } from '../../__helpers__/test-utils';
import {
  buildMockIssueViewSections,
  mockIssueViewDefinitions,
} from '../../__mocks__/issue-view-mocks';
import { mockSettings } from '../../__mocks__/state-mocks';

import { GroupBy } from '../../types';
import type { IssueViewId } from '../../utils/forges/types';

import { getErrorDetails } from '../../utils/core/errors';
import { IssueViewList } from './IssueViewList';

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

function renderList(collapsed: ReadonlySet<IssueViewId> = new Set()) {
  return renderWithProviders(
    <IssueViewList
      collapsed={collapsed}
      definitions={mockIssueViewDefinitions}
      onOpenSearch={vi.fn()}
      onRefresh={vi.fn()}
      onToggle={vi.fn()}
      sections={buildMockIssueViewSections()}
    />,
  );
}

describe('renderer/components/issues/IssueViewList.tsx', () => {
  it('renders issue sections and rows', () => {
    renderList();

    expect(screen.getByText('Assigned to me')).toBeInTheDocument();
    expect(screen.getByText('Mentioned')).toBeInTheDocument();
    expect(screen.getAllByTestId('issue-view-row')).toHaveLength(2);
  });

  it('keeps a collapsed header while hiding its rows', () => {
    renderList(new Set(['assigned']));

    expect(screen.getByText('Assigned to me')).toBeInTheDocument();
    expect(screen.getAllByTestId('issue-view-row')).toHaveLength(1);
  });

  it('groups rows under repository headers when the setting is Repository', () => {
    renderList();

    expect(screen.getAllByTestId('issue-view-repository-header').length).toBeGreaterThan(0);
  });

  it('omits repository headers when the setting is Date', () => {
    renderWithProviders(
      <IssueViewList
        collapsed={new Set()}
        definitions={mockIssueViewDefinitions}
        onOpenSearch={vi.fn()}
        onRefresh={vi.fn()}
        onToggle={vi.fn()}
        sections={buildMockIssueViewSections()}
      />,
      { settings: { ...mockSettings, groupBy: GroupBy.DATE } },
    );

    expect(screen.queryByTestId('issue-view-repository-header')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('issue-view-row')).toHaveLength(2);
  });

  it('renders loading, empty, and error states', () => {
    const sections = buildMockIssueViewSections().map((section) => {
      if (section.definition.id === 'assigned') {
        return { ...section, isLoading: true, items: [], totalCount: undefined };
      }
      if (section.definition.id === 'created') {
        return { ...section, items: [], totalCount: 0 };
      }
      if (section.definition.id === 'mentioned') {
        return { ...section, error: getErrorDetails('RATE_LIMITED') };
      }
      return section;
    });

    renderWithProviders(
      <IssueViewList
        collapsed={new Set()}
        definitions={mockIssueViewDefinitions}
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

  it('omits unsupported sections', () => {
    const sections = buildMockIssueViewSections().map((section) => ({
      ...section,
      isUnsupported: section.definition.id === 'assigned',
    }));

    renderWithProviders(
      <IssueViewList
        collapsed={new Set()}
        definitions={mockIssueViewDefinitions}
        onOpenSearch={vi.fn()}
        onRefresh={vi.fn()}
        onToggle={vi.fn()}
        sections={sections}
      />,
    );

    expect(screen.queryByText('Assigned to me')).not.toBeInTheDocument();
  });
});
