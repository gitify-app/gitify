import type { PullRequestViewAccountState } from '../hooks/pullRequests/usePullRequestViewAccount';
import type {
  PullRequestViewSection,
  PullRequestViewsState,
} from '../hooks/pullRequests/usePullRequestViews';

import type { Account, GitifyPullRequestViewItem, Link } from '../types';
import type { PullRequestViewDefinition } from '../utils/forges/types';

import { mockGitHubCloudAccount } from './account-mocks';
import { mockGitifyUser } from './user-mocks';

export const mockPullRequestViewDefinitions: PullRequestViewDefinition[] = [
  {
    id: 'needs-review',
    group: 'inbox',
    query: 'is:pr user-review-requested:@me state:open archived:false',
  },
  {
    id: 'team-review',
    group: 'inbox',
    query: 'is:pr team-review-requested-user:@me state:open archived:false',
  },
  { id: 'drafts', group: 'inbox', query: 'is:pr draft:true author:@me state:open archived:false' },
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
  { id: 'authored', group: 'saved', query: 'is:pr author:@me state:open archived:false' },
  { id: 'assigned', group: 'saved', query: 'is:pr assignee:@me state:open archived:false' },
  { id: 'involves', group: 'saved', query: 'is:pr involves:@me state:open archived:false' },
  {
    id: 'review-requests',
    group: 'saved',
    query: 'is:pr review-requested:@me state:open archived:false',
  },
  {
    id: 'done',
    group: 'saved',
    query: 'is:pr author:@me state:closed archived:false',
    linkOnly: true,
  },
];

function buildItem(overrides: Partial<GitifyPullRequestViewItem>): GitifyPullRequestViewItem {
  return {
    id: 'PR_1',
    number: 101,
    title: 'Add pull request views',
    url: 'https://github.com/gitify-app/gitify/pull/101' as Link,
    state: 'OPEN',
    isDraft: false,
    updatedAt: '2026-11-28T12:00:00Z',
    repository: {
      name: 'gitify',
      fullName: 'gitify-app/gitify',
      htmlUrl: 'https://github.com/gitify-app/gitify' as Link,
      owner: {
        login: 'gitify-app',
        avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4' as Link,
        type: 'Organization',
      },
    },
    author: {
      login: mockGitifyUser.login,
      name: mockGitifyUser.name,
      avatarUrl: mockGitifyUser.avatar as Link,
      htmlUrl: 'https://github.com/setchy' as Link,
      type: 'User',
    },
    reviewDecision: 'REVIEW_REQUIRED',
    checksState: 'PENDING',
    commentCount: 3,
    labels: [{ name: 'enhancement', color: '49B84A' }],
    labelCount: 1,
    ...overrides,
  };
}

export const mockOpenPullRequestViewItem = buildItem({});
export const mockDraftPullRequestViewItem = buildItem({
  id: 'PR_2',
  number: 102,
  title: 'Draft: Explore saved views',
  state: 'DRAFT',
  isDraft: true,
  reviewDecision: undefined,
  checksState: undefined,
  commentCount: 0,
  labels: [],
  labelCount: 0,
});
export const mockMergedPullRequestViewItem = buildItem({
  id: 'PR_3',
  number: 103,
  title: 'Merge the dashboard',
  state: 'MERGED',
  reviewDecision: 'APPROVED',
  checksState: 'SUCCESS',
  commentCount: 5,
});
export const mockClosedPullRequestViewItem = buildItem({
  id: 'PR_4',
  number: 104,
  title: 'Close the old experiment',
  state: 'CLOSED',
  reviewDecision: 'CHANGES_REQUESTED',
  checksState: 'FAILURE',
  commentCount: 1,
});

function buildSection(
  definition: PullRequestViewDefinition,
  overrides: Partial<PullRequestViewSection> = {},
): PullRequestViewSection {
  return {
    definition,
    items: [],
    totalCount: 0,
    isLoading: false,
    isFetching: false,
    error: undefined,
    isUnsupported: false,
    refetch: async () => {},
    ...overrides,
  };
}

export function buildMockPullRequestViewSections(): PullRequestViewSection[] {
  return mockPullRequestViewDefinitions.map((definition) => {
    switch (definition.id) {
      case 'needs-review':
        return buildSection(definition, {
          items: [mockOpenPullRequestViewItem],
          totalCount: 3,
        });
      case 'team-review':
        return buildSection(definition, {
          items: [mockClosedPullRequestViewItem],
          totalCount: 1,
        });
      case 'drafts':
        return buildSection(definition, {
          items: [mockDraftPullRequestViewItem],
          totalCount: 1,
        });
      case 'involves':
        return buildSection(definition, {
          items: [mockOpenPullRequestViewItem, mockMergedPullRequestViewItem],
          totalCount: 2,
        });
      default:
        return buildSection(definition);
    }
  });
}

export function buildMockPullRequestViewsState(
  overrides: Partial<PullRequestViewsState> = {},
): PullRequestViewsState {
  return {
    definitions: mockPullRequestViewDefinitions,
    sections: buildMockPullRequestViewSections(),
    isFetching: false,
    refetchAll: async () => {},
    ...overrides,
  };
}

export function buildMockPullRequestViewAccountState(
  account: Account = mockGitHubCloudAccount,
): PullRequestViewAccountState {
  return {
    accounts: [account],
    selectedAccount: account,
    selectAccount: () => {},
  };
}
