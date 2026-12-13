import type { IssueViewAccountState } from '../hooks/issues/useIssueViewAccount';
import type { IssueViewSection, IssueViewsState } from '../hooks/issues/useIssueViews';

import type { Account, GitifyIssueViewItem, Link } from '../types';
import type { IssueViewDefinition } from '../utils/forges/types';

import { mockGitHubCloudAccount } from './account-mocks';
import { mockGitifyUser } from './user-mocks';

export const mockIssueViewDefinitions: IssueViewDefinition[] = [
  { id: 'assigned', query: 'is:issue state:open archived:false assignee:@me' },
  { id: 'created', query: 'is:issue state:open archived:false author:@me' },
  { id: 'mentioned', query: 'is:issue state:open archived:false mentions:@me' },
  { id: 'involves', query: 'is:issue state:open archived:false involves:@me' },
  { id: 'done', query: 'is:issue author:@me state:closed archived:false', linkOnly: true },
];

function buildItem(overrides: Partial<GitifyIssueViewItem>): GitifyIssueViewItem {
  return {
    id: 'ISSUE_1',
    number: 201,
    title: 'Add issue views',
    url: 'https://github.com/gitify-app/gitify/issues/201' as Link,
    state: 'OPEN',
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
    commentCount: 2,
    labels: [{ name: 'enhancement', color: '49B84A' }],
    labelCount: 1,
    ...overrides,
  };
}

export const mockOpenIssueViewItem = buildItem({});
export const mockClosedIssueViewItem = buildItem({
  id: 'ISSUE_2',
  number: 202,
  title: 'Closed issue',
  state: 'CLOSED',
  commentCount: 1,
  labels: [],
  labelCount: 0,
});

function buildSection(
  definition: IssueViewDefinition,
  overrides: Partial<IssueViewSection> = {},
): IssueViewSection {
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

export function buildMockIssueViewSections(): IssueViewSection[] {
  return mockIssueViewDefinitions.map((definition) => {
    switch (definition.id) {
      case 'assigned':
        return buildSection(definition, {
          items: [mockOpenIssueViewItem],
          totalCount: 3,
        });
      case 'mentioned':
        return buildSection(definition, {
          items: [mockClosedIssueViewItem],
          totalCount: 1,
        });
      default:
        return buildSection(definition);
    }
  });
}

export function buildMockIssueViewsState(
  overrides: Partial<IssueViewsState> = {},
): IssueViewsState {
  return {
    definitions: mockIssueViewDefinitions,
    sections: buildMockIssueViewSections(),
    isFetching: false,
    refetchAll: async () => {},
    ...overrides,
  };
}

export function buildMockIssueViewAccountState(
  account: Account = mockGitHubCloudAccount,
): IssueViewAccountState {
  return {
    accounts: [account],
    selectedAccount: account,
    selectAccount: () => {},
  };
}
