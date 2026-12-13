import {
  mockDraftPullRequestViewItem,
  mockOpenPullRequestViewItem,
  mockPullRequestViewDefinitions,
} from '../../__mocks__/pull-request-view-mocks';

import { GroupBy } from '../../types';
import type { PullRequestViewId } from '../forges/types';

import { getErrorDetails } from '../core/errors';
import { buildPullRequestViewItems, type PullRequestViewSectionInput } from './listItems';

function buildSection(
  id: PullRequestViewId,
  overrides: Partial<PullRequestViewSectionInput> = {},
): PullRequestViewSectionInput {
  const definition = mockPullRequestViewDefinitions.find((view) => view.id === id)!;
  return {
    definition,
    items: [],
    totalCount: 0,
    isLoading: false,
    isFetching: false,
    error: undefined,
    isUnsupported: false,
    ...overrides,
  };
}

const savedCollapsed = new Set<PullRequestViewId>([
  'authored',
  'assigned',
  'involves',
  'review-requests',
  'done',
]);

describe('renderer/utils/pullRequests/listItems.ts', () => {
  it('emits Inbox before Saved views and preserves view order', () => {
    const items = buildPullRequestViewItems({
      definitions: mockPullRequestViewDefinitions,
      sections: mockPullRequestViewDefinitions.map((view) => buildSection(view.id)),
      collapsed: savedCollapsed,
      groupBy: GroupBy.DATE,
    });

    expect(items.filter((item) => item.kind === 'group').map((item) => item.group)).toEqual([
      'inbox',
      'saved',
    ]);

    const sections = items.filter((item) => item.kind === 'section');
    expect(sections.map((item) => item.definition.id)).toEqual(
      mockPullRequestViewDefinitions.filter((view) => !view.linkOnly).map((view) => view.id),
    );
  });

  it('keeps a collapsed header while omitting its rows', () => {
    const items = buildPullRequestViewItems({
      definitions: mockPullRequestViewDefinitions,
      sections: [
        buildSection('needs-review', {
          items: [mockOpenPullRequestViewItem],
          totalCount: 1,
        }),
        buildSection('authored', {
          items: [mockOpenPullRequestViewItem],
          totalCount: 1,
        }),
        ...mockPullRequestViewDefinitions
          .filter((view) => view.id !== 'needs-review' && view.id !== 'authored')
          .map((view) => buildSection(view.id)),
      ],
      collapsed: new Set<PullRequestViewId>(['authored']),
      groupBy: GroupBy.DATE,
    });

    expect(items.some((item) => item.kind === 'row' && item.definition.id === 'needs-review')).toBe(
      true,
    );
    expect(items.some((item) => item.kind === 'section' && item.definition.id === 'authored')).toBe(
      true,
    );
    expect(items.some((item) => item.kind === 'row' && item.definition.id === 'authored')).toBe(
      false,
    );
  });

  it('emits loading, empty, and error status items', () => {
    const items = buildPullRequestViewItems({
      definitions: mockPullRequestViewDefinitions,
      sections: [
        buildSection('needs-review', { isLoading: true }),
        buildSection('team-review'),
        buildSection('drafts', { error: getErrorDetails('RATE_LIMITED') }),
        ...mockPullRequestViewDefinitions
          .filter((view) => !['needs-review', 'team-review', 'drafts'].includes(view.id))
          .map((view) => buildSection(view.id)),
      ],
      collapsed: savedCollapsed,
      groupBy: GroupBy.DATE,
    });

    expect(
      items.find((item) => item.kind === 'status' && item.definition.id === 'needs-review'),
    ).toMatchObject({ status: 'loading' });
    expect(
      items.find((item) => item.kind === 'status' && item.definition.id === 'team-review'),
    ).toMatchObject({ status: 'empty' });
    expect(
      items.find((item) => item.kind === 'status' && item.definition.id === 'drafts'),
    ).toMatchObject({ status: 'error', error: expect.objectContaining({ type: 'RATE_LIMITED' }) });
  });

  it('adds a first-page footer when the total exceeds the visible rows', () => {
    const items = buildPullRequestViewItems({
      definitions: mockPullRequestViewDefinitions,
      sections: [
        buildSection('needs-review', {
          items: [mockOpenPullRequestViewItem, mockDraftPullRequestViewItem],
          totalCount: 27,
        }),
        ...mockPullRequestViewDefinitions
          .filter((view) => view.id !== 'needs-review')
          .map((view) => buildSection(view.id)),
      ],
      collapsed: savedCollapsed,
      groupBy: GroupBy.DATE,
    });

    expect(items.find((item) => item.kind === 'more')).toMatchObject({
      totalCount: 27,
      visibleCount: 2,
    });
  });

  it('omits unsupported sections while keeping a link-only group row', () => {
    const items = buildPullRequestViewItems({
      definitions: mockPullRequestViewDefinitions,
      sections: mockPullRequestViewDefinitions.map((view) => ({
        ...buildSection(view.id),
        isUnsupported: view.group === 'saved',
      })),
      collapsed: new Set<PullRequestViewId>(),
      groupBy: GroupBy.DATE,
    });

    expect(items.some((item) => item.kind === 'group' && item.group === 'saved')).toBe(true);
    expect(items.some((item) => item.kind === 'link' && item.definition.id === 'done')).toBe(true);
    expect(items.some((item) => item.kind === 'section' && item.definition.group === 'saved')).toBe(
      false,
    );
  });

  it('groups rows by repository when the Group by setting is Repository', () => {
    const items = buildPullRequestViewItems({
      definitions: mockPullRequestViewDefinitions,
      sections: [
        buildSection('needs-review', {
          items: [mockOpenPullRequestViewItem, mockDraftPullRequestViewItem],
          totalCount: 2,
        }),
        ...mockPullRequestViewDefinitions
          .filter((view) => view.id !== 'needs-review')
          .map((view) => buildSection(view.id)),
      ],
      collapsed: savedCollapsed,
      groupBy: GroupBy.REPOSITORY,
    });

    const repository = items.find((item) => item.kind === 'repository');
    expect(repository).toMatchObject({
      kind: 'repository',
      definition: expect.objectContaining({ id: 'needs-review' }),
      repoKey: 'needs-review:gitify-app/gitify',
      repoName: 'gitify-app/gitify',
      count: 2,
      isCollapsed: false,
    });
    expect(
      items.filter((item) => item.kind === 'row' && item.definition.id === 'needs-review'),
    ).toHaveLength(2);
  });

  it('keeps a collapsed repository header while omitting its rows', () => {
    const items = buildPullRequestViewItems({
      definitions: mockPullRequestViewDefinitions,
      sections: [
        buildSection('needs-review', {
          items: [mockOpenPullRequestViewItem],
          totalCount: 1,
        }),
        ...mockPullRequestViewDefinitions
          .filter((view) => view.id !== 'needs-review')
          .map((view) => buildSection(view.id)),
      ],
      collapsed: savedCollapsed,
      collapsedRepositories: new Set(['needs-review:gitify-app/gitify']),
      groupBy: GroupBy.REPOSITORY,
    });

    expect(items.some((item) => item.kind === 'repository' && item.isCollapsed)).toBe(true);
    expect(items.some((item) => item.kind === 'row' && item.definition.id === 'needs-review')).toBe(
      false,
    );
  });
});
