import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Fragment } from 'react';

import { renderWithProviders } from '../__helpers__/test-utils';
import { mockGitHubCloudAccount } from '../__mocks__/account-mocks';
import {
  buildMockPullRequestViewAccountState,
  buildMockPullRequestViewSections,
  buildMockPullRequestViewsState,
  mockOpenPullRequestViewItem,
} from '../__mocks__/pull-request-view-mocks';

import type { Hostname } from '../types';

import { getErrorDetails } from '../utils/core/errors';
import * as links from '../utils/system/links';
import { InboxRoute, PullRequestsRoute } from './PullRequests';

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

type RenderOptions = NonNullable<Parameters<typeof renderWithProviders>[1]>;

function renderRoute(element: ReactElement, path: string, overrides: Partial<RenderOptions> = {}) {
  return renderWithProviders(element, {
    accounts: [mockGitHubCloudAccount],
    initialEntries: [path],
    pullRequestViewAccount: buildMockPullRequestViewAccountState(),
    pullRequestViews: buildMockPullRequestViewsState(),
    ...overrides,
  });
}

describe('renderer/routes/PullRequests.tsx', () => {
  it('renders the saved views as collapsible sections with a Done link row', () => {
    renderRoute(<PullRequestsRoute />, '/pull-requests');

    expect(screen.queryByRole('heading', { name: 'Pull requests' })).not.toBeInTheDocument();
    expect(screen.getByText('Authored by me')).toBeInTheDocument();
    expect(screen.getByText('Involves me')).toBeInTheDocument();
    expect(screen.queryByText('Inbox')).not.toBeInTheDocument();
    expect(screen.queryByText('Needs your review')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('pull-request-view-row')).toHaveLength(2);
    expect(screen.getByTestId('pull-request-view-link')).toHaveTextContent('Done');
  });

  it('opens the Done link row on GitHub without fetching results', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(links, 'openHostPullRequestSearch').mockImplementation(vi.fn());

    renderRoute(<PullRequestsRoute />, '/pull-requests');
    await user.click(screen.getByTestId('pull-request-view-link'));

    expect(openSpy).toHaveBeenCalledWith(
      mockGitHubCloudAccount,
      expect.objectContaining({ query: 'is:pr author:@me state:closed archived:false' }),
    );
  });

  it('renders only the Inbox triage views', () => {
    renderRoute(<InboxRoute />, '/inbox');

    expect(screen.queryByRole('heading', { name: 'Inbox' })).not.toBeInTheDocument();
    expect(screen.getByText('Needs your review')).toBeInTheDocument();
    expect(screen.queryByText('Pull requests')).not.toBeInTheDocument();
    expect(screen.queryByText('Authored by me')).not.toBeInTheDocument();
    expect(screen.queryByTestId('pull-request-view-link')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('pull-request-view-row')).toHaveLength(3);
  });

  it('redirects to the default screen when no account supports the views', () => {
    renderRoute(<PullRequestsRoute />, '/pull-requests', {
      pullRequestViewAccount: { accounts: [], selectedAccount: undefined, selectAccount: vi.fn() },
    });

    expect(screen.queryByTestId('pull-requests')).not.toBeInTheDocument();
  });

  it('shows an account switcher when several accounts support the views', () => {
    const secondAccount = {
      ...mockGitHubCloudAccount,
      hostname: 'acme.ghe.com' as Hostname,
      platform: 'GitHub Enterprise Cloud with Data Residency' as const,
    };

    renderRoute(<PullRequestsRoute />, '/pull-requests', {
      pullRequestViewAccount: {
        accounts: [mockGitHubCloudAccount, secondAccount],
        selectedAccount: mockGitHubCloudAccount,
        selectAccount: vi.fn(),
      },
    });

    expect(screen.getByRole('button', { name: 'Select account' })).toBeInTheDocument();
  });

  it('renders duplicate pull requests in independent Inbox sections', () => {
    const sections = buildMockPullRequestViewSections().map((section) =>
      section.definition.id === 'ready'
        ? { ...section, items: [mockOpenPullRequestViewItem], totalCount: 1 }
        : section,
    );

    renderRoute(<InboxRoute />, '/inbox', {
      pullRequestViews: buildMockPullRequestViewsState({ sections }),
    });

    expect(screen.getAllByTestId('pull-request-view-row')).toHaveLength(4);
  });

  it('shows a section error and retries only that section', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn().mockResolvedValue(undefined);
    const sections = buildMockPullRequestViewSections().map((section) =>
      section.definition.id === 'needs-review'
        ? { ...section, error: getErrorDetails('RATE_LIMITED'), items: [], totalCount: 0, refetch }
        : section,
    );

    renderRoute(<InboxRoute />, '/inbox', {
      pullRequestViews: buildMockPullRequestViewsState({ sections }),
    });

    expect(screen.getByTestId('pull-request-view-error')).toHaveTextContent('Rate Limited');

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
