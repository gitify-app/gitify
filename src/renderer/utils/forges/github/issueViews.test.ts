import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
} from '../../../__mocks__/account-mocks';

import type { Account, Hostname, Link } from '../../../types';

import {
  SearchIssuesDocument,
  type SearchIssuesQuery,
  SearchIssueViewsDocument,
} from './graphql/generated/graphql';
import {
  GITHUB_ISSUE_VIEWS,
  getGitHubIssueSearchUrl,
  mapIssue,
  searchIssues,
  supportsGitHubIssueViews,
} from './issueViews';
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

type IssueNode = Parameters<typeof mapIssue>[0];

function buildNode(overrides: Record<string, unknown> = {}): IssueNode {
  return {
    __typename: 'Issue',
    id: 'ISSUE_1',
    number: 201,
    title: 'Add issue views',
    url: 'https://github.com/owner/repo/issues/201' as Link,
    state: 'OPEN',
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
    labels: {
      totalCount: 1,
      nodes: [{ name: 'bug', color: 'ff0000' }],
    },
    comments: { totalCount: 4 },
    ...overrides,
  } as unknown as IssueNode;
}

describe('renderer/utils/forges/github/issueViews.ts', () => {
  beforeEach(() => {
    performGraphQLRequestMock.mockReset();
  });

  it('exposes the five GitHub issue views', () => {
    expect(GITHUB_ISSUE_VIEWS.map((view) => view.id)).toEqual([
      'assigned',
      'created',
      'mentioned',
      'involves',
      'done',
    ]);
  });

  it('matches the GitHub issue view expressions', () => {
    expect(Object.fromEntries(GITHUB_ISSUE_VIEWS.map((view) => [view.id, view.query]))).toEqual({
      assigned: 'is:issue state:open archived:false assignee:@me sort:updated-desc',
      created: 'is:issue state:open archived:false author:@me sort:updated-desc',
      mentioned: 'is:issue state:open archived:false mentions:@me sort:updated-desc',
      involves: 'is:issue state:open archived:false involves:@me sort:updated-desc',
      done: 'is:issue author:@me state:closed archived:false sort:updated-desc',
    });
  });

  it('supports GitHub Cloud and Data Residency but not GitHub Enterprise Server', () => {
    expect(supportsGitHubIssueViews(mockGitHubCloudAccount)).toBe(true);
    expect(supportsGitHubIssueViews(dataResidencyAccount)).toBe(true);
    expect(supportsGitHubIssueViews(mockGitHubEnterpriseServerAccount)).toBe(false);
  });

  it('builds an encoded host search URL', () => {
    const query = 'is:issue state:open archived:false author:@me sort:updated-desc';
    const url = new URL(getGitHubIssueSearchUrl(mockGitHubCloudAccount, query));

    expect(url.origin).toBe('https://github.com');
    expect(url.pathname).toBe('/issues');
    expect(url.searchParams.get('q')).toBe(query);
  });

  it('uses a pre-defined host route when the view has one', () => {
    expect(
      getGitHubIssueSearchUrl(
        mockGitHubCloudAccount,
        'is:issue state:open archived:false author:@me sort:updated-desc',
        '/issues/created',
      ),
    ).toBe('https://github.com/issues/created');
  });

  it('declares the host route for views that have one', () => {
    expect(
      Object.fromEntries(
        GITHUB_ISSUE_VIEWS.filter((view) => view.webPath).map((view) => [view.id, view.webPath]),
      ),
    ).toEqual({
      assigned: '/issues/assigned',
      created: '/issues/created',
      mentioned: '/issues/mentioned',
      involves: '/issues/recent',
    });
  });

  it('maps an issue node to the shared issue view item', () => {
    const item = mapIssue(buildNode());

    expect(item).toMatchObject({
      id: 'ISSUE_1',
      number: 201,
      title: 'Add issue views',
      state: 'OPEN',
      repository: { fullName: 'owner/repo' },
      author: { login: 'octocat' },
      commentCount: 4,
      labelCount: 1,
    });
    expect(item.labels).toEqual([{ name: 'bug', color: 'ff0000' }]);
  });

  it('maps closed issues and omits missing optional fields', () => {
    const item = mapIssue(buildNode({ state: 'CLOSED', author: null, labels: null }));

    expect(item.state).toBe('CLOSED');
    expect(item.author).toBeUndefined();
    expect(item.labels).toBeUndefined();
    expect(item.labelCount).toBeUndefined();
  });

  it('filters non-issue nodes and returns the host total', async () => {
    performGraphQLRequestMock.mockResolvedValue({
      search: {
        issueCount: 42,
        nodes: [buildNode(), { __typename: 'PullRequest' }, null],
      },
    } as unknown as SearchIssuesQuery);

    const page = await searchIssues(mockGitHubCloudAccount, 'is:issue author:@me', 25);

    expect(page.totalCount).toBe(42);
    expect(page.items).toHaveLength(1);
    expect(performGraphQLRequestMock).toHaveBeenCalledWith(
      mockGitHubCloudAccount,
      SearchIssuesDocument,
      { query: 'is:issue author:@me', first: 25 },
    );
  });

  it('coalesces all issue views into one GraphQL request', async () => {
    const emptySearch = { issueCount: 0, nodes: [] };
    performGraphQLRequestMock.mockResolvedValue({
      assigned: emptySearch,
      created: emptySearch,
      mentioned: emptySearch,
      involves: emptySearch,
    } as never);

    const pages = await Promise.all(
      GITHUB_ISSUE_VIEWS.filter((view) => !view.linkOnly).map((view) =>
        searchIssues(mockGitHubCloudAccount, view.query, 25),
      ),
    );

    expect(pages).toHaveLength(4);
    expect(performGraphQLRequestMock).toHaveBeenCalledTimes(1);
    expect(performGraphQLRequestMock.mock.calls[0][1]).toBe(SearchIssueViewsDocument);
  });

  it('does not fan out a batch rate-limit failure', async () => {
    performGraphQLRequestMock.mockRejectedValue(new Error('API rate limit exceeded'));

    const results = await Promise.allSettled(
      GITHUB_ISSUE_VIEWS.filter((view) => !view.linkOnly).map((view) =>
        searchIssues(mockGitHubCloudAccount, view.query, 25),
      ),
    );

    expect(results.every((result) => result.status === 'rejected')).toBe(true);
    expect(performGraphQLRequestMock).toHaveBeenCalledTimes(1);
  });
});
