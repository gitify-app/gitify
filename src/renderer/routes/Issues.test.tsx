import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Fragment } from 'react';

import { renderWithProviders } from '../__helpers__/test-utils';
import { mockGitHubCloudAccount } from '../__mocks__/account-mocks';
import {
  buildMockIssueViewAccountState,
  buildMockIssueViewSections,
  buildMockIssueViewsState,
} from '../__mocks__/issue-view-mocks';

import type { Hostname } from '../types';

import { getErrorDetails } from '../utils/core/errors';
import * as links from '../utils/system/links';
import { IssuesRoute } from './Issues';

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

function renderRoute(overrides: Partial<RenderOptions> = {}) {
  return renderWithProviders(<IssuesRoute />, {
    accounts: [mockGitHubCloudAccount],
    initialEntries: ['/issues'],
    issueViewAccount: buildMockIssueViewAccountState(),
    issueViews: buildMockIssueViewsState(),
    ...overrides,
  });
}

describe('renderer/routes/Issues.tsx', () => {
  it('renders the issue saved views as collapsible sections with a Done link row', () => {
    renderRoute();

    expect(screen.queryByRole('heading', { name: 'Issues' })).not.toBeInTheDocument();
    expect(screen.getByText('Assigned to me')).toBeInTheDocument();
    expect(screen.getByText('Mentioned')).toBeInTheDocument();
    expect(screen.queryByText('Needs your review')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('issue-view-row')).toHaveLength(2);
    expect(screen.getByTestId('issue-view-link')).toHaveTextContent('Done');
  });

  it('opens the Done link row on GitHub without fetching results', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(links, 'openHostIssueSearch').mockImplementation(vi.fn());

    renderRoute();
    await user.click(screen.getByTestId('issue-view-link'));

    expect(openSpy).toHaveBeenCalledWith(
      mockGitHubCloudAccount,
      expect.objectContaining({ query: 'is:issue author:@me state:closed archived:false' }),
    );
  });

  it('redirects when no account supports issue views', () => {
    renderRoute({
      issueViewAccount: { accounts: [], selectedAccount: undefined, selectAccount: vi.fn() },
    });

    expect(screen.queryByTestId('issues')).not.toBeInTheDocument();
  });

  it('shows an account switcher for multiple supported accounts', () => {
    renderRoute({
      issueViewAccount: {
        accounts: [
          mockGitHubCloudAccount,
          {
            ...mockGitHubCloudAccount,
            hostname: 'acme.ghe.com' as Hostname,
            platform: 'GitHub Enterprise Cloud with Data Residency' as const,
          },
        ],
        selectedAccount: mockGitHubCloudAccount,
        selectAccount: vi.fn(),
      },
    });

    expect(screen.getByRole('button', { name: 'Select account' })).toBeInTheDocument();
  });

  it('shows a section error and retries it', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn().mockResolvedValue(undefined);
    const sections = buildMockIssueViewSections().map((section) =>
      section.definition.id === 'assigned'
        ? { ...section, error: getErrorDetails('RATE_LIMITED'), items: [], totalCount: 0, refetch }
        : section,
    );

    renderRoute({ issueViews: buildMockIssueViewsState({ sections }) });

    expect(screen.getByTestId('pull-request-view-error')).toHaveTextContent('Rate Limited');

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
