import { GroupBy, type GitifyError, type GitifyIssueViewItem } from '../../types';
import type { IssueViewDefinition, IssueViewId } from '../forges/types';

import { groupByRepository } from '../views/group';

export type IssueViewListItem =
  | {
      key: string;
      kind: 'link';
      definition: IssueViewDefinition;
    }
  | {
      key: string;
      kind: 'section';
      definition: IssueViewDefinition;
      count: number | undefined;
      isCollapsed: boolean;
      isFetching: boolean;
    }
  | {
      key: string;
      kind: 'repository';
      definition: IssueViewDefinition;
      repoKey: string;
      repoName: string;
      repository: GitifyIssueViewItem['repository'];
      count: number;
      isCollapsed: boolean;
    }
  | {
      key: string;
      kind: 'row';
      definition: IssueViewDefinition;
      item: GitifyIssueViewItem;
    }
  | {
      key: string;
      kind: 'status';
      definition: IssueViewDefinition;
      status: 'loading' | 'empty' | 'error';
      error: GitifyError | undefined;
    }
  | {
      key: string;
      kind: 'more';
      definition: IssueViewDefinition;
      totalCount: number;
      visibleCount: number;
    };

export interface IssueViewSectionInput {
  definition: IssueViewDefinition;
  items: GitifyIssueViewItem[];
  totalCount: number | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: GitifyError | undefined;
  isUnsupported: boolean;
}

export interface BuildIssueViewItemsInput {
  definitions: readonly IssueViewDefinition[];
  sections: readonly IssueViewSectionInput[];
  collapsed: ReadonlySet<IssueViewId>;
  collapsedRepositories?: ReadonlySet<string>;
  groupBy: GroupBy;
}

/** Stable key for a repository group inside one view section. */
export function getIssueViewRepositoryKey(viewId: IssueViewId, repoName: string) {
  return `${viewId}:${repoName}`;
}

export const getIssueViewItemKey = (item: IssueViewListItem) => item.key;
export const getIssueViewItemType = (item: IssueViewListItem) => item.kind;

/**
 * Flatten the collapsible issue sections into one ordered list. Unsupported
 * sections are omitted entirely.
 */
export function buildIssueViewItems({
  definitions,
  sections,
  collapsed,
  collapsedRepositories = new Set(),
  groupBy,
}: BuildIssueViewItemsInput): IssueViewListItem[] {
  const byId = new Map(sections.map((section) => [section.definition.id, section]));
  const items: IssueViewListItem[] = [];

  for (const definition of definitions) {
    if (definition.linkOnly) {
      items.push({ key: `link-${definition.id}`, kind: 'link', definition });
      continue;
    }

    const section = byId.get(definition.id);
    if (!section || section.isUnsupported) {
      continue;
    }

    const isCollapsed = collapsed.has(definition.id);
    items.push({
      key: `section-${definition.id}`,
      kind: 'section',
      definition,
      count: section.totalCount,
      isCollapsed,
      isFetching: section.isFetching,
    });

    if (isCollapsed) {
      continue;
    }

    if (section.error) {
      items.push({
        key: `status-${definition.id}-error`,
        kind: 'status',
        definition,
        status: 'error',
        error: section.error,
      });
      continue;
    }

    if (section.isLoading && section.items.length === 0) {
      items.push({
        key: `status-${definition.id}-loading`,
        kind: 'status',
        definition,
        status: 'loading',
        error: undefined,
      });
      continue;
    }

    if (section.items.length === 0) {
      items.push({
        key: `status-${definition.id}-empty`,
        kind: 'status',
        definition,
        status: 'empty',
        error: undefined,
      });
      continue;
    }

    const pushRow = (item: GitifyIssueViewItem) =>
      items.push({
        key: `row-${definition.id}-${item.id}`,
        kind: 'row',
        definition,
        item,
      });

    if (groupBy !== GroupBy.REPOSITORY) {
      for (const issue of section.items) {
        pushRow(issue);
      }
    } else {
      for (const group of groupByRepository(section.items)) {
        const repoKey = getIssueViewRepositoryKey(definition.id, group.repoName);
        const isRepositoryCollapsed = collapsedRepositories.has(repoKey);

        items.push({
          key: `repository-${repoKey}`,
          kind: 'repository',
          definition,
          repoKey,
          repoName: group.repoName,
          repository: group.repository,
          count: group.items.length,
          isCollapsed: isRepositoryCollapsed,
        });

        if (isRepositoryCollapsed) {
          continue;
        }

        for (const issue of group.items) {
          pushRow(issue);
        }
      }
    }

    if (section.totalCount !== undefined && section.totalCount > section.items.length) {
      items.push({
        key: `more-${definition.id}`,
        kind: 'more',
        definition,
        totalCount: section.totalCount,
        visibleCount: section.items.length,
      });
    }
  }

  return items;
}
