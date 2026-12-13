import { useCallback, useMemo } from 'react';

import { useQueries } from '@tanstack/react-query';

import { Constants } from '../../constants';

import type { Account, GitifyError, GitifyPullRequestViewItem } from '../../types';
import type {
  PullRequestViewDefinition,
  PullRequestViewGroup,
  PullRequestViewPage,
} from '../../utils/forges/types';

import { pullRequestViewsKeys } from '../../utils/api/queryKeys';
import { getAccountUUID } from '../../utils/auth/utils';
import { getAccountAdapter } from '../../utils/forges/registry';
import {
  isUnsupportedPullRequestViewQuery,
  toPullRequestViewError,
} from '../../utils/pullRequests/errors';

export interface PullRequestViewSection {
  definition: PullRequestViewDefinition;
  items: GitifyPullRequestViewItem[];
  /** Total reported by the host; undefined until that section has loaded. */
  totalCount: number | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: GitifyError | undefined;
  /** The host rejected this expression; omit the section rather than show it empty. */
  isUnsupported: boolean;
  refetch: () => Promise<void>;
}

export interface PullRequestViewsState {
  definitions: readonly PullRequestViewDefinition[];
  sections: PullRequestViewSection[];
  isFetching: boolean;
  refetchAll: () => Promise<void>;
}

/**
 * Fetch every pre-defined pull request view for one account.
 *
 * Each view remains an independent TanStack query, while the adapter coalesces
 * the queries started by the same render into one aliased GraphQL request.
 * Collapsing a section only hides its rows; the section keeps its cached result
 * and total. There is deliberately no polling: views refresh on open, on
 * reconnect, and when the user asks.
 */
export function usePullRequestViews(
  account: Account | undefined,
  group: PullRequestViewGroup,
): PullRequestViewsState {
  const support = useMemo(
    () => (account ? getAccountAdapter(account).pullRequestViews : undefined),
    [account],
  );
  const definitions = useMemo(
    () => support?.definitions().filter((definition) => definition.group === group) ?? [],
    [group, support],
  );
  const searchDefinitions = useMemo(
    () => definitions.filter((definition) => !definition.linkOnly),
    [definitions],
  );
  const accountUUID = account ? getAccountUUID(account) : undefined;

  const queries = useQueries({
    queries: searchDefinitions.map((definition) => ({
      queryKey: accountUUID
        ? pullRequestViewsKeys.list(accountUUID, definition.id)
        : (['pull-request-views', 'disabled', definition.id] as const),
      queryFn: () => support!.searchView(definition, Constants.PULL_REQUEST_VIEW_PAGE_SIZE),
      enabled: Boolean(support && accountUUID),
      staleTime: Constants.PULL_REQUEST_VIEWS_STALE_TIME_MS,
      refetchInterval: false as const,
      refetchOnWindowFocus: false,
    })),
  });

  const sections = useMemo(
    () =>
      searchDefinitions.map((definition, index): PullRequestViewSection => {
        const query = queries[index];
        const data = query.data as PullRequestViewPage | undefined;
        const isUnsupported = query.isError && isUnsupportedPullRequestViewQuery(query.error);

        return {
          definition,
          items: data?.items ?? [],
          totalCount: data?.totalCount,
          isLoading: query.isLoading,
          isFetching: query.isFetching,
          error: query.isError && !isUnsupported ? toPullRequestViewError(query.error) : undefined,
          isUnsupported,
          refetch: async () => {
            await query.refetch();
          },
        };
      }),
    [queries, searchDefinitions],
  );

  const refetchAll = useCallback(async () => {
    await Promise.all(queries.map((query) => query.refetch()));
  }, [queries]);

  return {
    definitions,
    sections,
    isFetching: queries.some((query) => query.isFetching),
    refetchAll,
  };
}
