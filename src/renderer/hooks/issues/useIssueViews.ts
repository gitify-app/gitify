import { useCallback, useMemo } from 'react';

import { useQueries } from '@tanstack/react-query';

import { Constants } from '../../constants';

import type { Account, GitifyError, GitifyIssueViewItem } from '../../types';
import type { IssueViewDefinition, IssueViewPage } from '../../utils/forges/types';

import { issueViewsKeys } from '../../utils/api/queryKeys';
import { getAccountUUID } from '../../utils/auth/utils';
import { getAccountAdapter } from '../../utils/forges/registry';
import {
  isUnsupportedPullRequestViewQuery,
  toPullRequestViewError,
} from '../../utils/pullRequests/errors';

export interface IssueViewSection {
  definition: IssueViewDefinition;
  items: GitifyIssueViewItem[];
  /** Total reported by the host; undefined until that section has loaded. */
  totalCount: number | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: GitifyError | undefined;
  /** The host rejected this expression; omit the section rather than show it empty. */
  isUnsupported: boolean;
  refetch: () => Promise<void>;
}

export interface IssueViewsState {
  definitions: readonly IssueViewDefinition[];
  sections: IssueViewSection[];
  isFetching: boolean;
  refetchAll: () => Promise<void>;
}

/**
 * Fetch every pre-defined issue view for one account. Each view is an
 * independent TanStack query; the adapter coalesces concurrent calls into one
 * aliased GraphQL request.
 */
export function useIssueViews(account: Account | undefined): IssueViewsState {
  const support = useMemo(
    () => (account ? getAccountAdapter(account).issueViews : undefined),
    [account],
  );
  const definitions = useMemo(() => support?.definitions() ?? [], [support]);
  const searchDefinitions = useMemo(
    () => definitions.filter((definition) => !definition.linkOnly),
    [definitions],
  );
  const accountUUID = account ? getAccountUUID(account) : undefined;

  const queries = useQueries({
    queries: searchDefinitions.map((definition) => ({
      queryKey: accountUUID
        ? issueViewsKeys.list(accountUUID, definition.id)
        : (['issue-views', 'disabled', definition.id] as const),
      queryFn: () => support!.search(definition.query, Constants.PULL_REQUEST_VIEW_PAGE_SIZE),
      enabled: Boolean(support && accountUUID),
      staleTime: Constants.PULL_REQUEST_VIEWS_STALE_TIME_MS,
      refetchInterval: false as const,
      refetchOnWindowFocus: false,
    })),
  });

  const sections = useMemo(
    () =>
      searchDefinitions.map((definition, index): IssueViewSection => {
        const query = queries[index];
        const data = query.data as IssueViewPage | undefined;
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
