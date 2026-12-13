import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
} from '../../../__mocks__/account-mocks';

import type { Account, GitifyPullRequestViewItem, Hostname, Link } from '../../../types';

import {
  SearchPullRequestInboxDocument,
  SearchPullRequestSavedDocument,
  SearchPullRequestsDocument,
  type SearchPullRequestsQuery,
  SearchPullRequestViewsDocument,
  type StatusState,
} from './graphql/generated/graphql';
import {
  GITHUB_PULL_REQUEST_VIEWS,
  getGitHubPullRequestSearchUrl,
  getPullRequestViewQueries,
  mapPullRequest,
  mergePullRequestViewPages,
  searchPullRequests,
  searchPullRequestView,
  supportsGitHubPullRequestViews,
} from './pullRequestViews';
import * as request from './request';

vi.mock('./request', async () => {
  const actual = await vi.importActual<typeof import('./request')>('./request');
  return {
    ...actual,
    performGraphQLRequest: vi.fn(),
  };
});

const performGraphQLRequestMock = vi.mocked(request.performGraphQLRequest);

const dataResidencyAccount: Account = {
  ...mockGitHubCloudAccount,
  hostname: 'acme.ghe.com' as Hostname,
  platform: 'GitHub Enterprise Cloud with Data Residency',
};

type PullRequestNode = Parameters<typeof mapPullRequest>[0];

function buildNode(overrides: Record<string, unknown> = {}): PullRequestNode {
  return {
    __typename: 'PullRequest',
    id: 'PR_1',
    number: 7,
    title: 'Add the dashboard',
    url: 'https://github.com/owner/repo/pull/7' as Link,
    state: 'OPEN',
    isDraft: false,
    merged: false,
    updatedAt: '2026-11-28T12:00:00Z',
    author: {
      login: 'octocat',
      name: 'The Octocat',
      htmlUrl: 'https://github.com/octocat' as Link,
      avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4' as Link,
      type: 'User',
    },
    repository: {
      name: 'repo',
      nameWithOwner: 'owner/repo',
      url: 'https://github.com/owner/repo' as Link,
      owner: {
        __typename: 'Organization',
        login: 'owner',
        avatarUrl: 'https://avatars.githubusercontent.com/u/2?v=4' as Link,
      },
    },
    reviewDecision: 'APPROVED',
    statusCheckRollup: { state: 'SUCCESS' as StatusState },
    labels: {
      totalCount: 2,
      nodes: [{ name: 'bug', color: 'ff0000' }, null],
    },
    comments: { totalCount: 4 },
    ...overrides,
  } as unknown as PullRequestNode;
}

describe('renderer/utils/forges/github/pullRequestViews.ts', () => {
  beforeEach(() => {
    performGraphQLRequestMock.mockReset();
  });

  it('exposes the eleven pre-defined views in group order', () => {
    expect(GITHUB_PULL_REQUEST_VIEWS).toHaveLength(11);
    expect(
      GITHUB_PULL_REQUEST_VIEWS.filter((view) => view.group === 'inbox').map((v) => v.id),
    ).toEqual(['needs-review', 'team-review', 'drafts', 'waiting', 'needs-action', 'ready']);
    expect(
      GITHUB_PULL_REQUEST_VIEWS.filter((view) => view.group === 'saved').map((v) => v.id),
    ).toEqual(['authored', 'assigned', 'involves', 'review-requests', 'done']);
  });

  it('matches the GitHub view expressions', () => {
    expect(
      Object.fromEntries(GITHUB_PULL_REQUEST_VIEWS.map((view) => [view.id, view.query])),
    ).toEqual({
      'needs-review': 'is:pr user-review-requested:@me state:open archived:false sort:updated-desc',
      'team-review':
        'is:pr team-review-requested-user:@me state:open archived:false sort:updated-desc',
      drafts: 'is:pr draft:true author:@me state:open archived:false sort:updated-desc',
      waiting:
        'is:pr author:@me state:open -review:approved -review:changes_requested archived:false sort:updated-desc -is:draft',
      'needs-action':
        'is:pr author:@me state:open review:changes_requested archived:false sort:updated-desc -is:draft',
      ready:
        'is:pr author:@me state:open review:approved status:success archived:false sort:updated-desc -is:draft',
      authored: 'is:pr author:@me state:open archived:false sort:updated-desc',
      assigned: 'is:pr assignee:@me state:open archived:false sort:updated-desc',
      involves: 'is:pr involves:@me state:open archived:false sort:updated-desc',
      'review-requests': 'is:pr review-requested:@me state:open archived:false sort:updated-desc',
      done: 'is:pr author:@me state:closed archived:false sort:updated-desc',
    });

    const needsAction = GITHUB_PULL_REQUEST_VIEWS.find((view) => view.id === 'needs-action');
    expect(getPullRequestViewQueries(needsAction!)).toEqual([
      'is:pr author:@me state:open review:changes_requested archived:false sort:updated-desc -is:draft',
      'is:pr author:@me state:open status:failure archived:false sort:updated-desc -is:draft',
    ]);
  });

  it('supports GitHub Cloud and Data Residency but not GitHub Enterprise Server', () => {
    expect(supportsGitHubPullRequestViews(mockGitHubCloudAccount)).toBe(true);
    expect(supportsGitHubPullRequestViews(dataResidencyAccount)).toBe(true);
    expect(supportsGitHubPullRequestViews(mockGitHubEnterpriseServerAccount)).toBe(false);
  });

  it('builds an encoded host search URL', () => {
    const query = 'is:pr author:@me state:open archived:false sort:updated-desc';
    const url = new URL(getGitHubPullRequestSearchUrl(mockGitHubCloudAccount, query));

    expect(url.origin).toBe('https://github.com');
    expect(url.pathname).toBe('/pulls');
    expect(url.searchParams.get('q')).toBe(query);
  });

  it('uses a pre-defined host route when the view has one', () => {
    expect(
      getGitHubPullRequestSearchUrl(
        mockGitHubCloudAccount,
        'is:pr author:@me state:open archived:false sort:updated-desc',
        '/pulls/authored',
      ),
    ).toBe('https://github.com/pulls/authored');
  });

  it('declares the host route for saved views that have one', () => {
    expect(
      Object.fromEntries(
        GITHUB_PULL_REQUEST_VIEWS.filter((view) => view.webPath).map((view) => [
          view.id,
          view.webPath,
        ]),
      ),
    ).toEqual({
      authored: '/pulls/authored',
      assigned: '/pulls/assigned',
      involves: '/pulls/involves',
      'review-requests': '/pulls/reviews',
    });
  });

  it('maps a pull request node to the shared view item', () => {
    const item = mapPullRequest(buildNode());

    expect(item).toMatchObject({
      id: 'PR_1',
      number: 7,
      title: 'Add the dashboard',
      state: 'OPEN',
      isDraft: false,
      repository: {
        name: 'repo',
        fullName: 'owner/repo',
        owner: { login: 'owner', type: 'Organization' },
      },
      author: { login: 'octocat', type: 'User' },
      reviewDecision: 'APPROVED',
      checksState: 'SUCCESS',
      commentCount: 4,
      labelCount: 2,
    });
    expect(item.labels).toEqual([{ name: 'bug', color: 'ff0000' }]);
  });

  it.each([
    ['draft', { isDraft: true, state: 'OPEN' }, 'DRAFT'],
    ['merged', { merged: true, state: 'MERGED' }, 'MERGED'],
    ['closed', { state: 'CLOSED' }, 'CLOSED'],
  ] as const)('maps a %s pull request', (_name, overrides, expected) => {
    expect(mapPullRequest(buildNode(overrides)).state).toBe(expected);
  });

  it.each([
    ['SUCCESS', 'SUCCESS'],
    ['FAILURE', 'FAILURE'],
    ['ERROR', 'FAILURE'],
    ['PENDING', 'PENDING'],
    ['EXPECTED', 'PENDING'],
  ] as const)('maps %s check state to %s', (status, expected) => {
    const item = mapPullRequest(buildNode({ statusCheckRollup: { state: status as StatusState } }));
    expect(item.checksState).toBe(expected);
  });

  it('omits optional fields when the result does not provide them', () => {
    const item: GitifyPullRequestViewItem = mapPullRequest(
      buildNode({
        author: null,
        reviewDecision: null,
        statusCheckRollup: null,
        labels: null,
      }),
    );

    expect(item.author).toBeUndefined();
    expect(item.reviewDecision).toBeUndefined();
    expect(item.checksState).toBeUndefined();
    expect(item.labels).toBeUndefined();
    expect(item.labelCount).toBeUndefined();
  });

  it('filters non-PR nodes and returns the host total', async () => {
    performGraphQLRequestMock.mockResolvedValue({
      search: {
        issueCount: 42,
        nodes: [buildNode(), { __typename: 'Issue' }, null],
      },
    } as unknown as SearchPullRequestsQuery);

    const page = await searchPullRequests(mockGitHubCloudAccount, 'is:pr author:@me', 25);

    expect(page.totalCount).toBe(42);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].number).toBe(7);
    expect(performGraphQLRequestMock).toHaveBeenCalledWith(
      mockGitHubCloudAccount,
      SearchPullRequestsDocument,
      { query: 'is:pr author:@me', first: 25 },
    );
  });

  it('does not fan out a batch rate-limit failure into eleven requests', async () => {
    performGraphQLRequestMock.mockRejectedValue(new Error('API rate limit exceeded'));

    const results = await Promise.allSettled(
      GITHUB_PULL_REQUEST_VIEWS.map((view) =>
        searchPullRequests(mockGitHubCloudAccount, view.query, 25),
      ),
    );

    expect(results.every((result) => result.status === 'rejected')).toBe(true);
    expect(performGraphQLRequestMock).toHaveBeenCalledTimes(1);
  });

  it('falls back to independent requests when the batch fails, isolating one bad query', async () => {
    performGraphQLRequestMock.mockImplementation(async (_account, document, variables) => {
      if (document === SearchPullRequestViewsDocument) {
        throw new Error('GraphQL request returned errors: Unknown qualifier in one aliased search');
      }

      if ((variables as { query?: string }).query?.includes('team-review-requested-user')) {
        throw new Error(
          'GraphQL request returned errors: Unknown qualifier: team-review-requested-user',
        );
      }

      return { search: { issueCount: 0, nodes: [] } };
    });

    const results = await Promise.allSettled(
      GITHUB_PULL_REQUEST_VIEWS.map((view) =>
        searchPullRequests(mockGitHubCloudAccount, view.query, 25),
      ),
    );

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(10);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
    expect(performGraphQLRequestMock).toHaveBeenCalledTimes(12);
  });

  it('coalesces the Inbox views into one request', async () => {
    const emptySearch = { issueCount: 0, nodes: [] };
    performGraphQLRequestMock.mockResolvedValue({
      needsReview: emptySearch,
      teamReview: emptySearch,
      drafts: emptySearch,
      waiting: emptySearch,
      needsAction: emptySearch,
      ready: emptySearch,
    } as never);

    const pages = await Promise.all(
      GITHUB_PULL_REQUEST_VIEWS.filter((view) => view.group === 'inbox').map((view) =>
        searchPullRequests(mockGitHubCloudAccount, view.query, 25),
      ),
    );

    expect(pages).toHaveLength(6);
    expect(performGraphQLRequestMock).toHaveBeenCalledTimes(1);
    expect(performGraphQLRequestMock.mock.calls[0][1]).toBe(SearchPullRequestInboxDocument);
  });

  it('merges the two Needs action searches without duplicates', () => {
    const changes = mapPullRequest(
      buildNode({
        id: 'PR_CHANGES',
        number: 1,
        updatedAt: '2026-11-28T10:00:00Z',
      }),
    );
    const failing = mapPullRequest(
      buildNode({
        id: 'PR_FAILING',
        number: 2,
        updatedAt: '2026-11-28T12:00:00Z',
      }),
    );
    const both = mapPullRequest(
      buildNode({
        id: 'PR_BOTH',
        number: 3,
        updatedAt: '2026-11-28T11:00:00Z',
      }),
    );

    const page = mergePullRequestViewPages(
      [
        { items: [changes, both], totalCount: 2 },
        { items: [failing, both], totalCount: 2 },
      ],
      10,
    );

    expect(page.items.map((item) => item.id)).toEqual(['PR_FAILING', 'PR_BOTH', 'PR_CHANGES']);
    expect(page.totalCount).toBe(3);
  });

  it('uses an upper-bound total when a merged search page is incomplete', () => {
    const page = mergePullRequestViewPages(
      [
        { items: [mapPullRequest(buildNode({ id: 'PR_1' }))], totalCount: 5 },
        { items: [mapPullRequest(buildNode({ id: 'PR_2' }))], totalCount: 4 },
      ],
      10,
    );

    expect(page.totalCount).toBe(9);
  });

  it('fetches both Needs action searches for the merged view', async () => {
    performGraphQLRequestMock.mockImplementation(async (_account, _document, variables) => {
      const query = (variables as { query: string }).query;
      const isFailingChecks = query.includes('status:failure');

      return {
        search: {
          issueCount: 1,
          nodes: [
            buildNode(
              isFailingChecks
                ? { id: 'PR_FAILING', number: 2, updatedAt: '2026-11-28T12:00:00Z' }
                : { id: 'PR_CHANGES', number: 1, updatedAt: '2026-11-28T10:00:00Z' },
            ),
          ],
        },
      };
    });

    const definition = GITHUB_PULL_REQUEST_VIEWS.find((view) => view.id === 'needs-action')!;
    const page = await searchPullRequestView(mockGitHubCloudAccount, definition, 25);

    expect(page.items.map((item) => item.id)).toEqual(['PR_FAILING', 'PR_CHANGES']);
    expect(page.totalCount).toBe(2);
    expect(performGraphQLRequestMock).toHaveBeenCalledTimes(2);
  });

  it('batches the Inbox views and fetches the extra Needs action search separately', async () => {
    const emptySearch = { issueCount: 0, nodes: [] };
    performGraphQLRequestMock.mockImplementation(async (_account, document) => {
      if (document === SearchPullRequestInboxDocument) {
        return {
          needsReview: emptySearch,
          teamReview: emptySearch,
          drafts: emptySearch,
          waiting: emptySearch,
          needsAction: emptySearch,
          ready: emptySearch,
        } as never;
      }

      return { search: emptySearch } as never;
    });

    const inboxViews = GITHUB_PULL_REQUEST_VIEWS.filter((view) => view.group === 'inbox');
    const pages = await Promise.all(
      inboxViews.map((view) => searchPullRequestView(mockGitHubCloudAccount, view, 25)),
    );

    expect(pages).toHaveLength(6);
    expect(performGraphQLRequestMock).toHaveBeenCalledTimes(2);
    expect(performGraphQLRequestMock.mock.calls[0][1]).toBe(SearchPullRequestInboxDocument);
    expect(performGraphQLRequestMock.mock.calls[1][2]).toMatchObject({
      query: expect.stringContaining('status:failure'),
    });
  });

  it('coalesces the saved views into one request', async () => {
    const emptySearch = { issueCount: 0, nodes: [] };
    performGraphQLRequestMock.mockResolvedValue({
      authored: emptySearch,
      assigned: emptySearch,
      involves: emptySearch,
      reviewRequests: emptySearch,
    } as never);

    const pages = await Promise.all(
      GITHUB_PULL_REQUEST_VIEWS.filter((view) => view.group === 'saved' && !view.linkOnly).map(
        (view) => searchPullRequests(mockGitHubCloudAccount, view.query, 25),
      ),
    );

    expect(pages).toHaveLength(4);
    expect(performGraphQLRequestMock).toHaveBeenCalledTimes(1);
    expect(performGraphQLRequestMock.mock.calls[0][1]).toBe(SearchPullRequestSavedDocument);
  });

  it('coalesces all view searches into one GraphQL request', async () => {
    const emptySearch = { issueCount: 0, nodes: [] };
    performGraphQLRequestMock.mockResolvedValue({
      needsReview: emptySearch,
      teamReview: emptySearch,
      drafts: emptySearch,
      waiting: emptySearch,
      needsAction: emptySearch,
      ready: emptySearch,
      authored: emptySearch,
      assigned: emptySearch,
      involves: emptySearch,
      reviewRequests: emptySearch,
      done: emptySearch,
    } as never);

    const pages = await Promise.all(
      GITHUB_PULL_REQUEST_VIEWS.map((view) =>
        searchPullRequests(mockGitHubCloudAccount, view.query, 25),
      ),
    );

    expect(pages).toHaveLength(11);
    expect(performGraphQLRequestMock).toHaveBeenCalledTimes(1);

    const [, document, variables] = performGraphQLRequestMock.mock.calls[0];
    expect(document).toBe(SearchPullRequestViewsDocument);
    expect(variables).toMatchObject({
      needsReview: 'is:pr user-review-requested:@me state:open archived:false sort:updated-desc',
      teamReview:
        'is:pr team-review-requested-user:@me state:open archived:false sort:updated-desc',
      done: 'is:pr author:@me state:closed archived:false sort:updated-desc',
      first: 25,
    });
  });
});
