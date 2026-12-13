import { GroupBy, type GitifyError, type GitifyPullRequestViewItem } from '../../types';
import type {
  PullRequestViewDefinition,
  PullRequestViewGroup,
  PullRequestViewId,
} from '../forges/types';

import { groupByRepository } from '../views/group';

export type PullRequestViewListItem =
  | { key: string; kind: 'group'; group: PullRequestViewGroup }
  | {
      key: string;
      kind: 'link';
      definition: PullRequestViewDefinition;
    }
  | {
      key: string;
      kind: 'section';
      definition: PullRequestViewDefinition;
      count: number | undefined;
      isCollapsed: boolean;
      isFetching: boolean;
    }
  | {
      key: string;
      kind: 'repository';
      definition: PullRequestViewDefinition;
      repoKey: string;
      repoName: string;
      repository: GitifyPullRequestViewItem['repository'];
      count: number;
      isCollapsed: boolean;
    }
  | {
      key: string;
      kind: 'row';
      definition: PullRequestViewDefinition;
      item: GitifyPullRequestViewItem;
    }
  | {
      key: string;
      kind: 'status';
      definition: PullRequestViewDefinition;
      status: 'loading' | 'empty' | 'error';
      error: GitifyError | undefined;
    }
  | {
      key: string;
      kind: 'more';
      definition: PullRequestViewDefinition;
      totalCount: number;
      visibleCount: number;
    };

/** The section fields the list composition needs from the query hook. */
export interface PullRequestViewSectionInput {
  definition: PullRequestViewDefinition;
  items: GitifyPullRequestViewItem[];
  totalCount: number | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: GitifyError | undefined;
  isUnsupported: boolean;
}

export interface BuildPullRequestViewItemsInput {
  definitions: readonly PullRequestViewDefinition[];
  sections: readonly PullRequestViewSectionInput[];
  collapsed: ReadonlySet<PullRequestViewId>;
  collapsedRepositories?: ReadonlySet<string>;
  groupBy: GroupBy;
  /** Dedicated destinations omit the redundant Inbox/Saved views heading. */
  showGroupHeaders?: boolean;
}

/** Stable key for a repository group inside one view section. */
export function getPullRequestViewRepositoryKey(viewId: PullRequestViewId, repoName: string) {
  return `${viewId}:${repoName}`;
}

export const getPullRequestViewItemKey = (item: PullRequestViewListItem) => item.key;
export const getPullRequestViewItemType = (item: PullRequestViewListItem) => item.kind;

const GROUP_ORDER: readonly PullRequestViewGroup[] = ['inbox', 'saved'];

/**
 * Flatten the grouped, collapsible view sections into one ordered list.
 *
 * A section with an unsupported query is omitted entirely. A group whose every
 * section is unsupported is omitted too, so the dashboard never shows an empty
 * group heading.
 */
export function buildPullRequestViewItems({
  definitions,
  sections,
  collapsed,
  collapsedRepositories = new Set(),
  groupBy,
  showGroupHeaders = true,
}: BuildPullRequestViewItemsInput): PullRequestViewListItem[] {
  const byId = new Map(sections.map((section) => [section.definition.id, section]));
  const items: PullRequestViewListItem[] = [];

  for (const group of GROUP_ORDER) {
    const groupDefinitions = definitions.filter((definition) => {
      if (definition.group !== group) {
        return false;
      }
      if (definition.linkOnly) {
        return true;
      }
      const section = byId.get(definition.id);
      return section !== undefined && !section.isUnsupported;
    });

    if (groupDefinitions.length === 0) {
      continue;
    }

    if (showGroupHeaders) {
      items.push({ key: `group-${group}`, kind: 'group', group });
    }

    for (const definition of groupDefinitions) {
      if (definition.linkOnly) {
        items.push({
          key: `link-${definition.id}`,
          kind: 'link',
          definition,
        });
        continue;
      }

      const section = byId.get(definition.id)!;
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

      const pushRow = (item: GitifyPullRequestViewItem) =>
        items.push({
          key: `row-${definition.id}-${item.id}`,
          kind: 'row',
          definition,
          item,
        });

      if (groupBy !== GroupBy.REPOSITORY) {
        for (const pullRequest of section.items) {
          pushRow(pullRequest);
        }
      } else {
        for (const group of groupByRepository(section.items)) {
          const repoKey = getPullRequestViewRepositoryKey(definition.id, group.repoName);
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

          for (const pullRequest of group.items) {
            pushRow(pullRequest);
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
  }

  return items;
}
