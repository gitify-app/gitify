import type { Account, Forge, Link } from '../../types';
import type { ForgeAccountAdapter, ForgeAdapter, PullRequestViewDefinition } from './types';

import { bitbucketAdapter } from './bitbucket/adapter';
import { giteaAdapter } from './gitea/adapter';
import { githubAdapter } from './github/adapter';
import { gitlabAdapter } from './gitlab/adapter';

/**
 * Central forge adapter registry.
 *
 * Adding a new forge is one entry in this map. Shared code routes through
 * `getAdapter(forge)` for forge-wide members and `getAccountAdapter(account)` for
 * account-scoped operations, and never imports forge-specific modules
 * directly.
 */
const ADAPTERS: Record<Forge, ForgeAdapter> = {
  github: githubAdapter,
  gitea: giteaAdapter,
  bitbucket: bitbucketAdapter,
  gitlab: gitlabAdapter,
};

/** Single source of truth for the runtime set of registered forges. */
export const KNOWN_FORGES: ReadonlySet<Forge> = new Set(Object.keys(ADAPTERS) as Forge[]);

/** Type guard for unknown JSON values (e.g. persisted account state). */
export function isKnownForge(forge: unknown): forge is Forge {
  return typeof forge === 'string' && KNOWN_FORGES.has(forge as Forge);
}

/**
 * Resolve the adapter for an account or a forge id.
 *
 * Throws if the forge is not registered — should be impossible once
 * `Account.forge` is required and migration has run, but we surface a loud
 * error rather than crashing on a property access.
 */
export function getAdapter(forgeOrAccount: Forge | Account): ForgeAdapter {
  const id = typeof forgeOrAccount === 'string' ? forgeOrAccount : forgeOrAccount.forge;
  const adapter = ADAPTERS[id];
  if (!adapter) {
    throw new Error(`No forge adapter registered for "${id}"`);
  }
  return adapter;
}

/** Create a view for this account snapshot; resolve a new view when the account changes. */
export function getAccountAdapter(account: Account): ForgeAccountAdapter {
  const { accountOps } = getAdapter(account);
  const { capabilities, oauthScopes } = accountOps;
  // Optional method, so bind it to keep a single reference and avoid an unbound
  // method reference (the adapter ops are otherwise called as `accountOps.x(...)`).
  const onAccountTokenChange = accountOps.onAccountTokenChange?.bind(accountOps);
  const pullRequestViews = accountOps.pullRequestViews?.supports(account)
    ? {
        definitions: () => accountOps.pullRequestViews!.definitions(account),
        search: (query: string, first: number) =>
          accountOps.pullRequestViews!.search(account, query, first),
        searchView: (definition: PullRequestViewDefinition, first: number) =>
          accountOps.pullRequestViews!.searchView(account, definition, first),
        getSearchUrl: (query: string, webPath?: string) =>
          accountOps.pullRequestViews!.getSearchUrl(account, query, webPath),
      }
    : undefined;
  const issueViews = accountOps.issueViews?.supports(account)
    ? {
        definitions: () => accountOps.issueViews!.definitions(account),
        search: (query: string, first: number) =>
          accountOps.issueViews!.search(account, query, first),
        getSearchUrl: (query: string, webPath?: string) =>
          accountOps.issueViews!.getSearchUrl(account, query, webPath),
      }
    : undefined;

  return {
    capabilities: {
      markAsDone: () => capabilities.markAsDone(account),
      unsubscribeThread: () => capabilities.unsubscribeThread(account),
    },
    formatNotificationUser: (user) => accountOps.formatNotificationUser(account, user),
    fetchAuthenticatedUser: () => accountOps.fetchAuthenticatedUser(account),
    onAccountTokenChange: onAccountTokenChange ? () => onAccountTokenChange(account) : undefined,
    listNotifications: () => accountOps.listNotifications(account),
    markThreadAsRead: (threadId) => accountOps.markThreadAsRead(account, threadId),
    markThreadAsDone: (threadId) => accountOps.markThreadAsDone(account, threadId),
    unsubscribeThread: (threadId) => accountOps.unsubscribeThread(account, threadId),
    followUrl: <T>(url: Link) => accountOps.followUrl<T>(account, url),
    getAccountSettingsUrl: () => accountOps.getAccountSettingsUrl(account),
    getIssuesUrl: () => accountOps.getIssuesUrl(account),
    getPullRequestsUrl: () => accountOps.getPullRequestsUrl(account),
    getNotificationsUrl: () => accountOps.getNotificationsUrl(account),
    pullRequestViews,
    issueViews,
    oauthScopes: oauthScopes
      ? {
          hasRequired: () => oauthScopes.hasRequired(account),
          hasRecommended: () => oauthScopes.hasRecommended(account),
          hasAlternate: () => oauthScopes.hasAlternate(account),
          externallyManaged: () => oauthScopes.externallyManaged(account),
        }
      : undefined,
  };
}

export function listAdapters(): ForgeAdapter[] {
  return Object.values(ADAPTERS);
}
