import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
} from '../../__mocks__/account-mocks';

import { Constants } from '../../constants';

import type { Account, Hostname } from '../../types';

import { getAdapter } from '../../utils/forges/registry';
import { usePullRequestViews } from './usePullRequestViews';

// Exercise the real hook implementation (globally mocked in vitest.setup)
vi.unmock('./usePullRequestViews');

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        refetchInterval: false,
      },
    },
  });

  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const dataResidencyAccount: Account = {
  ...mockGitHubCloudAccount,
  hostname: 'acme.ghe.com' as Hostname,
  platform: 'GitHub Enterprise Cloud with Data Residency',
};

describe('renderer/hooks/pullRequests/usePullRequestViews.ts', () => {
  const searchViewSpy = vi.spyOn(getAdapter('github').accountOps.pullRequestViews!, 'searchView');

  beforeEach(() => {
    searchViewSpy.mockReset();
    searchViewSpy.mockResolvedValue({ items: [], totalCount: 0 });
  });

  it('fetches every Inbox view with the configured page size', async () => {
    renderHook(() => usePullRequestViews(mockGitHubCloudAccount, 'inbox'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(searchViewSpy).toHaveBeenCalledTimes(6));

    const viewIds = searchViewSpy.mock.calls.map((call) => call[1].id);
    expect(viewIds).toEqual(
      expect.arrayContaining([
        'needs-review',
        'team-review',
        'drafts',
        'waiting',
        'needs-action',
        'ready',
      ]),
    );
    expect(searchViewSpy).toHaveBeenCalledWith(
      mockGitHubCloudAccount,
      expect.objectContaining({ id: 'needs-review' }),
      Constants.PULL_REQUEST_VIEW_PAGE_SIZE,
    );
  });

  it('reports a per-section rate-limit failure without failing the others', async () => {
    searchViewSpy.mockImplementation((_account, definition) =>
      definition.id === 'needs-review'
        ? Promise.reject(new Error('API rate limit exceeded'))
        : Promise.resolve({ items: [], totalCount: 0 }),
    );

    const { result } = renderHook(() => usePullRequestViews(mockGitHubCloudAccount, 'inbox'), {
      wrapper: createWrapper(),
    });

    await waitFor(() =>
      expect(
        result.current.sections.find((section) => section.definition.id === 'needs-review')?.error
          ?.type,
      ).toBe('RATE_LIMITED'),
    );

    const other = result.current.sections.find((section) => section.definition.id === 'drafts');
    expect(other?.error).toBeUndefined();
  });

  it('marks a rejected expression as unsupported', async () => {
    searchViewSpy.mockImplementation((_account, definition) =>
      definition.id === 'team-review'
        ? Promise.reject(
            new Error('Unknown issue status. Use an exact status name or category key.'),
          )
        : Promise.resolve({ items: [], totalCount: 0 }),
    );

    const { result } = renderHook(() => usePullRequestViews(mockGitHubCloudAccount, 'inbox'), {
      wrapper: createWrapper(),
    });

    await waitFor(() =>
      expect(
        result.current.sections.find((section) => section.definition.id === 'team-review')
          ?.isUnsupported,
      ).toBe(true),
    );

    const unsupported = result.current.sections.find(
      (section) => section.definition.id === 'team-review',
    );
    expect(unsupported?.error).toBeUndefined();
  });

  it('refetches every section on demand', async () => {
    const { result } = renderHook(() => usePullRequestViews(mockGitHubCloudAccount, 'inbox'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(searchViewSpy).toHaveBeenCalledTimes(6));
    searchViewSpy.mockClear();

    await act(async () => {
      await result.current.refetchAll();
    });

    expect(searchViewSpy).toHaveBeenCalledTimes(6);
  });

  it('uses a different cache and request account when the account changes', async () => {
    const { rerender } = renderHook(
      ({ account }: { account: Account }) => usePullRequestViews(account, 'inbox'),
      {
        initialProps: { account: mockGitHubCloudAccount },
        wrapper: createWrapper(),
      },
    );

    await waitFor(() => expect(searchViewSpy).toHaveBeenCalledTimes(6));
    searchViewSpy.mockClear();

    rerender({ account: dataResidencyAccount });

    await waitFor(() => expect(searchViewSpy).toHaveBeenCalledTimes(6));
    expect(searchViewSpy).toHaveBeenCalledWith(
      dataResidencyAccount,
      expect.objectContaining({ id: 'needs-review' }),
      Constants.PULL_REQUEST_VIEW_PAGE_SIZE,
    );
  });

  it('does not configure polling or window-focus refetching', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    renderHook(() => usePullRequestViews(mockGitHubCloudAccount, 'inbox'), {
      wrapper,
    });

    await waitFor(() => expect(searchViewSpy).toHaveBeenCalledTimes(6));

    const queries = queryClient.getQueryCache().getAll();
    expect(queries.length).toBeGreaterThan(0);
    for (const query of queries) {
      const options = query.options as {
        refetchInterval?: unknown;
        refetchOnWindowFocus?: unknown;
      };
      expect(options.refetchInterval).toBe(false);
      expect(options.refetchOnWindowFocus).toBe(false);
    }
  });

  it('returns no definitions for a host without the capability', async () => {
    const { result } = renderHook(
      () => usePullRequestViews(mockGitHubEnterpriseServerAccount, 'inbox'),
      {
        wrapper: createWrapper(),
      },
    );

    expect(result.current.definitions).toEqual([]);
    expect(result.current.sections).toEqual([]);
    expect(searchViewSpy).not.toHaveBeenCalled();
  });
});
