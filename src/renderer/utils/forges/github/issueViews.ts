import { Constants } from '../../../constants';

import type { Account, GitifyIssueViewItem, GitifyLabels, Link } from '../../../types';
import type { IssueViewDefinition, IssueViewId, IssueViewPage, IssueViewsSupport } from '../types';

import { getAccountUUID } from '../../auth/identity';
import { rendererLogError, toError } from '../../core/logger';
import { toPullRequestViewError } from '../../pullRequests/errors';
import {
  type IssueSearchResultFragment,
  SearchIssuesDocument,
  type SearchIssuesQuery,
  type SearchIssuesQueryVariables,
  SearchIssueViewsDocument,
  type SearchIssueViewsQuery,
  type SearchIssueViewsQueryVariables,
} from './graphql/generated/graphql';
import { getNotificationAuthor } from './handlers/utils';
import { isGitHubEnterpriseServerHost } from './platform';
import { performGraphQLRequest } from './request';

export const GITHUB_ISSUE_VIEWS: readonly IssueViewDefinition[] = [
  {
    id: 'assigned',
    query: 'is:issue state:open archived:false assignee:@me sort:updated-desc',
    webPath: '/issues/assigned',
  },
  {
    id: 'created',
    query: 'is:issue state:open archived:false author:@me sort:updated-desc',
    webPath: '/issues/created',
  },
  {
    id: 'mentioned',
    query: 'is:issue state:open archived:false mentions:@me sort:updated-desc',
    webPath: '/issues/mentioned',
  },
  {
    id: 'involves',
    query: 'is:issue state:open archived:false involves:@me sort:updated-desc',
    webPath: '/issues/recent',
  },
  {
    id: 'done',
    query: 'is:issue author:@me state:closed archived:false sort:updated-desc',
    linkOnly: true,
  },
];

type IssueNode = Extract<
  NonNullable<SearchIssuesQuery['search']['nodes']>[number],
  { __typename: 'Issue' }
>;

export function supportsGitHubIssueViews(account: Account): boolean {
  return Boolean(account.hostname) && !isGitHubEnterpriseServerHost(account.hostname);
}

export function getGitHubIssueSearchUrl(account: Account, query: string, webPath?: string): Link {
  if (webPath) {
    return `https://${account.hostname}${webPath}` as Link;
  }

  const url = new URL(`https://${account.hostname}/issues`);
  url.searchParams.set('q', query);
  return url.toString() as Link;
}

function mapLabels(node: IssueNode): Pick<GitifyIssueViewItem, 'labels' | 'labelCount'> {
  const labels = (node.labels?.nodes ?? []).flatMap((label): GitifyLabels[] =>
    label ? [{ name: label.name, color: label.color }] : [],
  );

  return {
    ...(labels.length > 0 ? { labels } : {}),
    ...(node.labels ? { labelCount: node.labels.totalCount } : {}),
  };
}

export function mapIssue(node: IssueNode): GitifyIssueViewItem {
  const author = getNotificationAuthor([node.author]);

  return {
    id: node.id,
    number: node.number,
    title: node.title,
    url: node.url,
    state: node.state,
    updatedAt: node.updatedAt,
    repository: {
      name: node.repository.name,
      fullName: node.repository.nameWithOwner,
      htmlUrl: node.repository.url,
      owner: {
        login: node.repository.owner.login,
        avatarUrl: node.repository.owner.avatarUrl,
        type: node.repository.owner.__typename,
      },
    },
    ...(author ? { author } : {}),
    commentCount: node.comments.totalCount,
    ...mapLabels(node),
  };
}

function mapPage(search: IssueSearchResultFragment): IssueViewPage {
  return {
    items: (search.nodes ?? []).flatMap((node) =>
      node?.__typename === 'Issue' ? [mapIssue(node)] : [],
    ),
    totalCount: search.issueCount,
  };
}

async function fetchIssuePage(
  account: Account,
  query: string,
  first: number,
): Promise<IssueViewPage> {
  const result = await performGraphQLRequest<SearchIssuesQuery, SearchIssuesQueryVariables>(
    account,
    SearchIssuesDocument,
    { query, first },
  );

  return mapPage(result.search);
}

function getDefinitionQuery(id: IssueViewId): string {
  const definition = GITHUB_ISSUE_VIEWS.find((view) => view.id === id);
  if (!definition) {
    throw new Error(`Unknown issue view: ${id}`);
  }
  return definition.query;
}

async function fetchAllIssueViews(
  account: Account,
  first: number,
): Promise<Record<IssueViewId, IssueViewPage>> {
  const variables: SearchIssueViewsQueryVariables = {
    assigned: getDefinitionQuery('assigned'),
    created: getDefinitionQuery('created'),
    mentioned: getDefinitionQuery('mentioned'),
    involves: getDefinitionQuery('involves'),
    first,
  };

  const result = await performGraphQLRequest<SearchIssueViewsQuery, SearchIssueViewsQueryVariables>(
    account,
    SearchIssueViewsDocument,
    variables,
  );

  return {
    assigned: mapPage(result.assigned),
    created: mapPage(result.created),
    mentioned: mapPage(result.mentioned),
    involves: mapPage(result.involves),
    done: { items: [], totalCount: 0 },
  };
}

interface QueuedIssueSearch {
  query: string;
  first: number;
  resolve: (page: IssueViewPage) => void;
  reject: (error: unknown) => void;
}

interface IssueSearchQueue {
  account: Account;
  entries: QueuedIssueSearch[];
  scheduled: boolean;
}

const queues = new Map<string, IssueSearchQueue>();

function isOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine;
}

function shouldFallbackFromBatch(error: unknown): boolean {
  const mapped = toPullRequestViewError(error);
  if (mapped.type === 'NETWORK') {
    return isOnline();
  }
  if (mapped.type === 'UNKNOWN') {
    return isOnline();
  }
  return false;
}

async function flushQueue(key: string): Promise<void> {
  const queue = queues.get(key);
  if (!queue) {
    return;
  }
  queues.delete(key);

  const { account, entries } = queue;
  const first = entries[0]?.first ?? Constants.PULL_REQUEST_VIEW_PAGE_SIZE;
  const definitions = entries.map((entry) =>
    GITHUB_ISSUE_VIEWS.find((view) => view.query === entry.query),
  );

  if (definitions.every((definition) => definition !== undefined)) {
    try {
      const pages = await fetchAllIssueViews(account, first);
      entries.forEach((entry, index) => {
        entry.resolve(pages[definitions[index]!.id]);
      });
      return;
    } catch (error) {
      rendererLogError('issueViews', 'Batched issue search failed', toError(error));
      if (!shouldFallbackFromBatch(error)) {
        entries.forEach((entry) => entry.reject(error));
        return;
      }
    }
  }

  const results = await Promise.allSettled(
    entries.map((entry) => fetchIssuePage(account, entry.query, entry.first)),
  );
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      entries[index].resolve(result.value);
    } else {
      entries[index].reject(result.reason);
    }
  });
}

/**
 * Search the first page of an issue view. Concurrent calls for one account are
 * coalesced into one aliased GraphQL request.
 */
export function searchIssues(
  account: Account,
  query: string,
  first = Constants.PULL_REQUEST_VIEW_PAGE_SIZE,
): Promise<IssueViewPage> {
  return new Promise((resolve, reject) => {
    const key = getAccountUUID(account);
    let queue = queues.get(key);
    if (!queue) {
      queue = { account, entries: [], scheduled: false };
      queues.set(key, queue);
    }

    queue.entries.push({ query, first, resolve, reject });

    if (!queue.scheduled) {
      queue.scheduled = true;
      queueMicrotask(() => {
        void flushQueue(key);
      });
    }
  });
}

export const githubIssueViews: IssueViewsSupport = {
  supports: supportsGitHubIssueViews,
  definitions: () => GITHUB_ISSUE_VIEWS,
  search: searchIssues,
  getSearchUrl: getGitHubIssueSearchUrl,
};
