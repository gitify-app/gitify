import type { AccountUUID } from '../../types';
import type { IssueViewId, PullRequestViewId } from '../forges/types';

/**
 * Centralized query key factory for TanStack Query.
 * This ensures consistent query keys across the application and makes
 * invalidation and cache management easier.
 *
 * Following TanStack Query best practices:
 * https://tanstack.com/query/latest/docs/framework/react/community/lukemorales-query-key-factory
 */

/**
 * Query keys for notifications
 */
export const notificationsKeys = {
  /**
   * Base key for all notification queries
   */
  all: ['notifications'] as const,

  /**
   * Key for listing notifications with specific parameters.
   *
   * Keyed by account identities (not count) so adding, removing, or swapping
   * accounts always resolves to a distinct cache entry.
   *
   * @param accountUUIDs - The UUIDs of all accounts being fetched
   * @param fetchReadNotifications - Whether to also fetch read notifications
   * (maps to GitHub's `all` parameter)
   * @param participating - Whether to restrict results to participating
   * notifications (maps to GitHub's `participating` parameter)
   */
  list: (accountUUIDs: AccountUUID[], fetchReadNotifications: boolean, participating: boolean) =>
    [...notificationsKeys.all, accountUUIDs, fetchReadNotifications, participating] as const,
};

/**
 * Query keys for the pre-defined pull request views.
 *
 * Each view is independent, so the view id is part of the key. The account UUID
 * keeps caches isolated when the dashboard switches accounts.
 */
export const pullRequestViewsKeys = {
  all: ['pull-request-views'] as const,

  list: (accountUUID: AccountUUID, viewId: PullRequestViewId) =>
    [...pullRequestViewsKeys.all, accountUUID, viewId] as const,
};

/**
 * Query keys for the pre-defined issue views.
 */
export const issueViewsKeys = {
  all: ['issue-views'] as const,

  list: (accountUUID: AccountUUID, viewId: IssueViewId) =>
    [...issueViewsKeys.all, accountUUID, viewId] as const,
};

/**
 * Query keys for accounts
 */
export const accountsKeys = {
  /**
   * Base key for all account queries
   */
  all: ['accounts'] as const,

  /**
   * Key for refreshing account details
   * @param accountUUIDs - The UUIDs of all accounts being refreshed
   */
  refresh: (accountUUIDs: AccountUUID[]) => [...accountsKeys.all, accountUUIDs] as const,
};
