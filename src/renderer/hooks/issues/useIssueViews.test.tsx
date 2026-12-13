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
import { useIssueViews } from './useIssueViews';

vi.unmock('./useIssueViews');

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

describe('renderer/hooks/issues/useIssueViews.ts', () => {
  const searchSpy = vi.spyOn(getAdapter('github').accountOps.issueViews!, 'search');

  beforeEach(() => {
    searchSpy.mockReset();
    searchSpy.mockResolvedValue({ items: [], totalCount: 0 });
  });

  it('fetches every issue view with the configured page size', async () => {
    renderHook(() => useIssueViews(mockGitHubCloudAccount), { wrapper: createWrapper() });

    await waitFor(() => expect(searchSpy).toHaveBeenCalledTimes(4));
    expect(searchSpy).toHaveBeenCalledWith(
      mockGitHubCloudAccount,
      expect.any(String),
      Constants.PULL_REQUEST_VIEW_PAGE_SIZE,
    );
  });

  it('reports a per-section failure without failing the others', async () => {
    searchSpy.mockImplementation((_account, query) =>
      query.includes('assignee:@me')
        ? Promise.reject(new Error('API rate limit exceeded'))
        : Promise.resolve({ items: [], totalCount: 0 }),
    );

    const { result } = renderHook(() => useIssueViews(mockGitHubCloudAccount), {
      wrapper: createWrapper(),
    });

    await waitFor(() =>
      expect(
        result.current.sections.find((section) => section.definition.id === 'assigned')?.error
          ?.type,
      ).toBe('RATE_LIMITED'),
    );

    expect(
      result.current.sections.find((section) => section.definition.id === 'created')?.error,
    ).toBeUndefined();
  });

  it('marks a rejected expression as unsupported', async () => {
    searchSpy.mockImplementation((_account, query) =>
      query.includes('mentions:@me')
        ? Promise.reject(new Error('Unknown qualifier: mentions'))
        : Promise.resolve({ items: [], totalCount: 0 }),
    );

    const { result } = renderHook(() => useIssueViews(mockGitHubCloudAccount), {
      wrapper: createWrapper(),
    });

    await waitFor(() =>
      expect(
        result.current.sections.find((section) => section.definition.id === 'mentioned')
          ?.isUnsupported,
      ).toBe(true),
    );
  });

  it('refetches every section on demand', async () => {
    const { result } = renderHook(() => useIssueViews(mockGitHubCloudAccount), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(searchSpy).toHaveBeenCalledTimes(4));
    searchSpy.mockClear();

    await act(async () => {
      await result.current.refetchAll();
    });

    expect(searchSpy).toHaveBeenCalledTimes(4);
  });

  it('uses a different cache and request account when the account changes', async () => {
    const { rerender } = renderHook(({ account }: { account: Account }) => useIssueViews(account), {
      initialProps: { account: mockGitHubCloudAccount },
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(searchSpy).toHaveBeenCalledTimes(4));
    searchSpy.mockClear();

    rerender({ account: dataResidencyAccount });

    await waitFor(() => expect(searchSpy).toHaveBeenCalledTimes(4));
    expect(searchSpy).toHaveBeenCalledWith(
      dataResidencyAccount,
      expect.any(String),
      Constants.PULL_REQUEST_VIEW_PAGE_SIZE,
    );
  });

  it('does not poll or refetch on window focus', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    renderHook(() => useIssueViews(mockGitHubCloudAccount), { wrapper });

    await waitFor(() => expect(searchSpy).toHaveBeenCalledTimes(4));

    for (const query of queryClient.getQueryCache().getAll()) {
      const options = query.options as {
        refetchInterval?: unknown;
        refetchOnWindowFocus?: unknown;
      };
      expect(options.refetchInterval).toBe(false);
      expect(options.refetchOnWindowFocus).toBe(false);
    }
  });

  it('returns no definitions for a host without the capability', () => {
    const { result } = renderHook(() => useIssueViews(mockGitHubEnterpriseServerAccount), {
      wrapper: createWrapper(),
    });

    expect(result.current.definitions).toEqual([]);
    expect(result.current.sections).toEqual([]);
    expect(searchSpy).not.toHaveBeenCalled();
  });
});
