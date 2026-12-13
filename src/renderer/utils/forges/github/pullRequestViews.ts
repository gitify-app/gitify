import { Constants } from '../../../constants';

import type {
  Account,
  GitifyCheckSummary,
  GitifyLabels,
  GitifyPullRequestViewItem,
  GitifyPullRequestViewState,
  Link,
} from '../../../types';
import type {
  PullRequestViewDefinition,
  PullRequestViewId,
  PullRequestViewPage,
  PullRequestViewsSupport,
} from '../types';

import { getAccountUUID } from '../../auth/identity';
import { rendererLogError, toError } from '../../core/logger';
import { toPullRequestViewError } from '../../pullRequests/errors';
import {
  type PullRequestSearchResultFragment,
  SearchPullRequestInboxDocument,
  type SearchPullRequestInboxQuery,
  type SearchPullRequestInboxQueryVariables,
  SearchPullRequestSavedDocument,
  type SearchPullRequestSavedQuery,
  type SearchPullRequestSavedQueryVariables,
  SearchPullRequestsDocument,
  SearchPullRequestViewsDocument,
  type SearchPullRequestsQuery,
  type SearchPullRequestsQueryVariables,
  type SearchPullRequestViewsQuery,
  type SearchPullRequestViewsQueryVariables,
  type StatusState,
} from './graphql/generated/graphql';
import { getNotificationAuthor } from './handlers/utils';
import { isGitHubEnterpriseServerHost } from './platform';
import { performGraphQLRequest } from './request';

/**
 * The pre-defined pull request views.
 *
 * Every expression includes `is:pr` so a search can never return an issue, and
 * `sort:updated-desc` so each section is ordered like the host dashboard. The
 * expressions were validated against GitHub Cloud; GitHub Enterprise Server is
 * not supported because the qualifier set is not guaranteed across versions.
 */
export const GITHUB_PULL_REQUEST_VIEWS: readonly PullRequestViewDefinition[] = [
  {
    id: 'needs-review',
    group: 'inbox',
    query: 'is:pr user-review-requested:@me state:open archived:false sort:updated-desc',
  },
  {
    id: 'team-review',
    group: 'inbox',
    query: 'is:pr team-review-requested-user:@me state:open archived:false sort:updated-desc',
  },
  {
    id: 'drafts',
    group: 'inbox',
    query: 'is:pr draft:true author:@me state:open archived:false sort:updated-desc',
  },
  {
    id: 'waiting',
    group: 'inbox',
    query:
      'is:pr author:@me state:open -review:approved -review:changes_requested archived:false sort:updated-desc -is:draft',
  },
  {
    id: 'needs-action',
    group: 'inbox',
    query:
      'is:pr author:@me state:open review:changes_requested archived:false sort:updated-desc -is:draft',
    additionalQueries: [
      'is:pr author:@me state:open status:failure archived:false sort:updated-desc -is:draft',
    ],
  },
  {
    id: 'ready',
    group: 'inbox',
    query:
      'is:pr author:@me state:open review:approved status:success archived:false sort:updated-desc -is:draft',
  },
  {
    id: 'authored',
    group: 'saved',
    query: 'is:pr author:@me state:open archived:false sort:updated-desc',
    webPath: '/pulls/authored',
  },
  {
    id: 'assigned',
    group: 'saved',
    query: 'is:pr assignee:@me state:open archived:false sort:updated-desc',
    webPath: '/pulls/assigned',
  },
  {
    id: 'involves',
    group: 'saved',
    query: 'is:pr involves:@me state:open archived:false sort:updated-desc',
    webPath: '/pulls/involves',
  },
  {
    id: 'review-requests',
    group: 'saved',
    query: 'is:pr review-requested:@me state:open archived:false sort:updated-desc',
    webPath: '/pulls/reviews',
  },
  {
    id: 'done',
    group: 'saved',
    query: 'is:pr author:@me state:closed archived:false sort:updated-desc',
    linkOnly: true,
  },
];

/** All search expressions that make up a view, primary first. */
export function getPullRequestViewQueries(definition: PullRequestViewDefinition): string[] {
  return [definition.query, ...(definition.additionalQueries ?? [])];
}

/** Response alias for each view in the batched request. */
const VIEW_ALIASES: Record<PullRequestViewId, keyof SearchPullRequestViewsQuery> = {
  'needs-review': 'needsReview',
  'team-review': 'teamReview',
  drafts: 'drafts',
  waiting: 'waiting',
  'needs-action': 'needsAction',
  ready: 'ready',
  authored: 'authored',
  assigned: 'assigned',
  involves: 'involves',
  'review-requests': 'reviewRequests',
  done: 'done',
};

type PullRequestNode = Extract<
  NonNullable<SearchPullRequestsQuery['search']['nodes']>[number],
  { __typename: 'PullRequest' }
>;

/**
 * Whether this account's host supports the pre-defined searches.
 *
 * GitHub Cloud and GitHub Enterprise Cloud with Data Residency are supported.
 * GitHub Enterprise Server is excluded until the qualifier set can be verified
 * per version.
 */
export function supportsGitHubPullRequestViews(account: Account): boolean {
  if (!account.hostname) {
    return false;
  }

  return !isGitHubEnterpriseServerHost(account.hostname);
}

/**
 * Build the host URL for a view.
 *
 * GitHub provides pre-defined dashboard routes for the saved views (for
 * example `/pulls/authored` and `/pulls/reviews`). Use those when available so
 * the host keeps its own view state, and fall back to a search URL otherwise.
 */
export function getGitHubPullRequestSearchUrl(
  account: Account,
  query: string,
  webPath?: string,
): Link {
  if (webPath) {
    return `https://${account.hostname}${webPath}` as Link;
  }

  const url = new URL(`https://${account.hostname}/pulls`);
  url.searchParams.set('q', query);
  return url.toString() as Link;
}

function mapChecksState(
  state: StatusState | null | undefined,
): GitifyCheckSummary['state'] | undefined {
  switch (state) {
    case 'SUCCESS':
      return 'SUCCESS';
    case 'FAILURE':
    case 'ERROR':
      return 'FAILURE';
    case 'PENDING':
    case 'EXPECTED':
      return 'PENDING';
    default:
      return undefined;
  }
}

function mapLabels(
  node: PullRequestNode,
): Pick<GitifyPullRequestViewItem, 'labels' | 'labelCount'> {
  const labels = (node.labels?.nodes ?? []).flatMap((label): GitifyLabels[] =>
    label ? [{ name: label.name, color: label.color }] : [],
  );

  return {
    ...(labels.length > 0 ? { labels } : {}),
    ...(node.labels ? { labelCount: node.labels.totalCount } : {}),
  };
}

/**
 * Map a GraphQL pull request node to the shared pull request view item.
 */
export function mapPullRequest(node: PullRequestNode): GitifyPullRequestViewItem {
  const state: GitifyPullRequestViewState = node.merged
    ? 'MERGED'
    : node.isDraft
      ? 'DRAFT'
      : node.state;
  const author = getNotificationAuthor([node.author]);
  const checksState = mapChecksState(node.statusCheckRollup?.state);

  return {
    id: node.id,
    number: node.number,
    title: node.title,
    url: node.url,
    state,
    isDraft: node.isDraft,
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
    ...(node.reviewDecision ? { reviewDecision: node.reviewDecision } : {}),
    ...(checksState ? { checksState } : {}),
    commentCount: node.comments.totalCount,
    ...mapLabels(node),
  };
}

/**
 * Map a search connection to the view page, ignoring non-pull-request nodes.
 */
function mapPage(search: PullRequestSearchResultFragment): PullRequestViewPage {
  const items = (search.nodes ?? []).flatMap((node) =>
    node?.__typename === 'PullRequest' ? [mapPullRequest(node)] : [],
  );

  return {
    items,
    totalCount: search.issueCount,
  };
}

async function fetchPullRequestPage(
  account: Account,
  query: string,
  first: number,
): Promise<PullRequestViewPage> {
  const result = await performGraphQLRequest<
    SearchPullRequestsQuery,
    SearchPullRequestsQueryVariables
  >(account, SearchPullRequestsDocument, { query, first });

  return mapPage(result.search);
}

function getDefinitionQuery(id: PullRequestViewId): string {
  const definition = GITHUB_PULL_REQUEST_VIEWS.find((view) => view.id === id);
  if (!definition) {
    throw new Error(`Unknown pull request view: ${id}`);
  }
  return definition.query;
}

async function fetchAllPullRequestViews(
  account: Account,
  first: number,
): Promise<Record<PullRequestViewId, PullRequestViewPage>> {
  const variables: SearchPullRequestViewsQueryVariables = {
    needsReview: getDefinitionQuery('needs-review'),
    teamReview: getDefinitionQuery('team-review'),
    drafts: getDefinitionQuery('drafts'),
    waiting: getDefinitionQuery('waiting'),
    needsAction: getDefinitionQuery('needs-action'),
    ready: getDefinitionQuery('ready'),
    authored: getDefinitionQuery('authored'),
    assigned: getDefinitionQuery('assigned'),
    involves: getDefinitionQuery('involves'),
    reviewRequests: getDefinitionQuery('review-requests'),
    done: getDefinitionQuery('done'),
    first,
  };

  const result = await performGraphQLRequest<
    SearchPullRequestViewsQuery,
    SearchPullRequestViewsQueryVariables
  >(account, SearchPullRequestViewsDocument, variables);

  return Object.fromEntries(
    GITHUB_PULL_REQUEST_VIEWS.map((view) => [view.id, mapPage(result[VIEW_ALIASES[view.id]])]),
  ) as Record<PullRequestViewId, PullRequestViewPage>;
}

export const PULL_REQUEST_INBOX_VIEW_IDS = [
  'needs-review',
  'team-review',
  'drafts',
  'waiting',
  'needs-action',
  'ready',
] as const satisfies readonly PullRequestViewId[];

export const PULL_REQUEST_SAVED_VIEW_IDS = [
  'authored',
  'assigned',
  'involves',
  'review-requests',
] as const satisfies readonly PullRequestViewId[];

async function fetchInboxPullRequestViews(
  account: Account,
  first: number,
): Promise<Record<PullRequestViewId, PullRequestViewPage>> {
  const variables: SearchPullRequestInboxQueryVariables = {
    needsReview: getDefinitionQuery('needs-review'),
    teamReview: getDefinitionQuery('team-review'),
    drafts: getDefinitionQuery('drafts'),
    waiting: getDefinitionQuery('waiting'),
    needsAction: getDefinitionQuery('needs-action'),
    ready: getDefinitionQuery('ready'),
    first,
  };

  const result = await performGraphQLRequest<
    SearchPullRequestInboxQuery,
    SearchPullRequestInboxQueryVariables
  >(account, SearchPullRequestInboxDocument, variables);

  return {
    'needs-review': mapPage(result.needsReview),
    'team-review': mapPage(result.teamReview),
    drafts: mapPage(result.drafts),
    waiting: mapPage(result.waiting),
    'needs-action': mapPage(result.needsAction),
    ready: mapPage(result.ready),
    authored: { items: [], totalCount: 0 },
    assigned: { items: [], totalCount: 0 },
    involves: { items: [], totalCount: 0 },
    'review-requests': { items: [], totalCount: 0 },
    done: { items: [], totalCount: 0 },
  };
}

async function fetchSavedPullRequestViews(
  account: Account,
  first: number,
): Promise<Record<PullRequestViewId, PullRequestViewPage>> {
  const variables: SearchPullRequestSavedQueryVariables = {
    authored: getDefinitionQuery('authored'),
    assigned: getDefinitionQuery('assigned'),
    involves: getDefinitionQuery('involves'),
    reviewRequests: getDefinitionQuery('review-requests'),
    first,
  };

  const result = await performGraphQLRequest<
    SearchPullRequestSavedQuery,
    SearchPullRequestSavedQueryVariables
  >(account, SearchPullRequestSavedDocument, variables);

  return {
    'needs-review': { items: [], totalCount: 0 },
    'team-review': { items: [], totalCount: 0 },
    drafts: { items: [], totalCount: 0 },
    waiting: { items: [], totalCount: 0 },
    'needs-action': { items: [], totalCount: 0 },
    ready: { items: [], totalCount: 0 },
    authored: mapPage(result.authored),
    assigned: mapPage(result.assigned),
    involves: mapPage(result.involves),
    'review-requests': mapPage(result.reviewRequests),
    done: { items: [], totalCount: 0 },
  };
}

function matchingGroup(ids: readonly PullRequestViewId[]): 'inbox' | 'saved' | 'all' | undefined {
  if (ids.length === GITHUB_PULL_REQUEST_VIEWS.length) {
    return 'all';
  }
  if (
    ids.length === PULL_REQUEST_INBOX_VIEW_IDS.length &&
    PULL_REQUEST_INBOX_VIEW_IDS.every((id) => ids.includes(id))
  ) {
    return 'inbox';
  }
  if (
    ids.length === PULL_REQUEST_SAVED_VIEW_IDS.length &&
    PULL_REQUEST_SAVED_VIEW_IDS.every((id) => ids.includes(id))
  ) {
    return 'saved';
  }
  return undefined;
}

interface QueuedSearch {
  query: string;
  first: number;
  resolve: (page: PullRequestViewPage) => void;
  reject: (error: unknown) => void;
}

interface SearchQueue {
  account: Account;
  entries: QueuedSearch[];
  scheduled: boolean;
}

const queues = new Map<string, SearchQueue>();

/**
 * Whether a failed batch is worth retrying as independent requests.
 *
 * A GraphQL response error may be caused by one aliased expression, so retrying
 * can save the other sections. Rate limits, credentials, and transport failures
 * affect every request and must not fan out into eleven more calls.
 */
const TRANSIENT_ERROR_PATTERNS = [
  /fetch failed/i,
  /network/i,
  /timeout/i,
  /aborted/i,
  /econn/i,
  /enotfound/i,
  /socket hang up/i,
];

function isOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine;
}

function shouldFallbackFromBatch(error: unknown): boolean {
  const err = toError(error);
  const mapped = toPullRequestViewError(error);

  if (mapped.type === 'NETWORK') {
    return isOnline();
  }

  if (mapped.type === 'UNKNOWN') {
    return (
      err.message.includes('GraphQL request returned errors') ||
      (isOnline() && TRANSIENT_ERROR_PATTERNS.some((pattern) => pattern.test(err.message)))
    );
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

  const primary: { entry: QueuedSearch; definition: PullRequestViewDefinition }[] = [];
  const extras: QueuedSearch[] = [];

  for (const entry of entries) {
    const definition = GITHUB_PULL_REQUEST_VIEWS.find((view) => view.query === entry.query);
    if (definition) {
      primary.push({ entry, definition });
    } else {
      extras.push(entry);
    }
  }

  const resolveIndependently = async (targets: QueuedSearch[]) => {
    const results = await Promise.allSettled(
      targets.map((entry) => fetchPullRequestPage(account, entry.query, entry.first)),
    );
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        targets[index].resolve(result.value);
      } else {
        targets[index].reject(result.reason);
      }
    });
  };

  if (primary.length > 0) {
    const ids = [...new Set(primary.map(({ definition }) => definition.id))];
    const group = matchingGroup(ids);

    if (group) {
      try {
        const pages =
          group === 'inbox'
            ? await fetchInboxPullRequestViews(account, first)
            : group === 'saved'
              ? await fetchSavedPullRequestViews(account, first)
              : await fetchAllPullRequestViews(account, first);

        primary.forEach(({ entry, definition }) => {
          entry.resolve(pages[definition.id]);
        });
      } catch (error) {
        rendererLogError('pullRequestViews', 'Batched pull request search failed', toError(error));

        // One unsupported alias invalidates the whole GraphQL response. Retry
        // independently so a single bad section cannot blank the destination,
        // but do not turn a rate limit or credential failure into extra requests.
        if (!shouldFallbackFromBatch(error)) {
          primary.forEach(({ entry }) => entry.reject(error));
          extras.forEach((entry) => entry.reject(error));
          return;
        }

        await resolveIndependently(primary.map(({ entry }) => entry));
      }
    } else {
      await resolveIndependently(primary.map(({ entry }) => entry));
    }
  }

  if (extras.length > 0) {
    await resolveIndependently(extras);
  }
}

/**
 * Search the first page of a pull request view.
 *
 * Concurrent calls for the same account are coalesced into one GraphQL request
 * with one aliased search per view. The dashboard's eleven queries run in the
 * same tick, so the normal open/refresh path is a single request; a single
 * per-section refresh remains a single-view request.
 */
export function searchPullRequests(
  account: Account,
  query: string,
  first = Constants.PULL_REQUEST_VIEW_PAGE_SIZE,
): Promise<PullRequestViewPage> {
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

/**
 * Merge the pages of a multi-query view.
 *
 * The searches can overlap, so results are deduplicated by node id and sorted
 * newest-first. When every page is complete the total is exact; otherwise it
 * is an upper bound because the overlap cannot be counted without a union
 * search, which GitHub's search syntax does not support.
 */
export function mergePullRequestViewPages(
  pages: readonly PullRequestViewPage[],
  limit: number,
): PullRequestViewPage {
  const byId = new Map<string, GitifyPullRequestViewItem>();

  for (const page of pages) {
    for (const item of page.items) {
      if (!byId.has(item.id)) {
        byId.set(item.id, item);
      }
    }
  }

  const items = [...byId.values()]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, limit);

  const isComplete = pages.every((page) => page.items.length >= page.totalCount);

  return {
    items,
    totalCount: isComplete ? byId.size : pages.reduce((sum, page) => sum + page.totalCount, 0),
  };
}

/**
 * Search one view. Views that GitHub implements as multiple searches (such as
 * "Needs action") are fetched independently and merged.
 */
export async function searchPullRequestView(
  account: Account,
  definition: PullRequestViewDefinition,
  first = Constants.PULL_REQUEST_VIEW_PAGE_SIZE,
): Promise<PullRequestViewPage> {
  const queries = getPullRequestViewQueries(definition);

  if (queries.length === 1) {
    return searchPullRequests(account, queries[0], first);
  }

  const pages = await Promise.all(
    queries.map((query) => searchPullRequests(account, query, first)),
  );

  return mergePullRequestViewPages(pages, first);
}

/** Adapter bundle for the pre-defined pull request views. */
export const githubPullRequestViews: PullRequestViewsSupport = {
  supports: supportsGitHubPullRequestViews,
  definitions: () => GITHUB_PULL_REQUEST_VIEWS,
  search: searchPullRequests,
  searchView: searchPullRequestView,
  getSearchUrl: getGitHubPullRequestSearchUrl,
};
