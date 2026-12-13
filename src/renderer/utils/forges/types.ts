import type { FC } from 'react';

import type { OcticonProps } from '@primer/octicons-react';

import type { GitHubCliIdentity } from '../../../shared/events';

import type {
  Account,
  ClientID,
  Forge,
  Hostname,
  IconColor,
  GitifyIssueViewItem,
  GitifyNotificationUser,
  GitifyPullRequestViewItem,
  Link,
  RawGitifyNotification,
  Token,
  UserType,
} from '../../types';
import type { AuthMethod, DeviceFlowSession, PlatformType } from '../auth/types';

/**
 * Capability flags exposed by a forge adapter.
 *
 * Each capability is a function over the account because for some forges (e.g.
 * GitHub Enterprise Server) capabilities depend on the hostname and version.
 */
export type ForgeCapabilities = ForgeAccountOperations['capabilities'];

/**
 * Normalised account data returned by `fetchAuthenticatedUser`.
 *
 * Each adapter parses its native API response (REST headers, JSON body) and
 * returns this shared shape. Shared `refreshAccount` consumes this directly
 * without knowing about forge-specific transports.
 */
export interface RefreshAccountData {
  user: {
    id: string;
    login: string;
    name: string | null;
    avatar: string;
  };
  /** Forge instance version, if the forge advertises one (GHES). */
  version?: string;
  /** OAuth scope names attached to the token, if the forge has scopes. */
  scopes?: string[];
}

/** The dashboard group a pre-defined pull request view belongs to. */
export type PullRequestViewGroup = 'inbox' | 'saved';

/** Stable identifier for a pre-defined pull request view. */
export type PullRequestViewId =
  | 'needs-review'
  | 'team-review'
  | 'drafts'
  | 'waiting'
  | 'needs-action'
  | 'ready'
  | 'authored'
  | 'assigned'
  | 'involves'
  | 'review-requests'
  | 'done';

/**
 * A pull request search owned by a forge adapter.
 *
 * `query` is intentionally opaque to shared UI: only the adapter knows the
 * host's search syntax and how to turn the query into a host URL.
 */
export interface PullRequestViewDefinition {
  id: PullRequestViewId;
  group: PullRequestViewGroup;
  query: string;
  /** Additional searches whose results are merged into this view. */
  additionalQueries?: readonly string[];
  /** Pre-defined host route for this view, when the host has one. */
  webPath?: string;
  /** Render only an external-link row; do not fetch or list results inline. */
  linkOnly?: boolean;
}

/** One page of results for a pre-defined pull request view. */
export interface PullRequestViewPage {
  items: GitifyPullRequestViewItem[];
  /** Total matching pull requests reported by the forge, not just this page. */
  totalCount: number;
}

/**
 * Optional forge capability for the pull request views dashboard.
 *
 * Presence of the bundle is the capability signal. Forges without a compatible
 * search implementation omit it entirely.
 */
export interface PullRequestViewsSupport {
  /** Whether this account's host supports the pre-defined searches. */
  supports(account: Account): boolean;
  /** The views offered for this account, in display order. */
  definitions(account: Account): readonly PullRequestViewDefinition[];
  /** Fetch the first page of a view. */
  search(account: Account, query: string, first: number): Promise<PullRequestViewPage>;
  /** Fetch a view, merging additional searches when it defines them. */
  searchView(
    account: Account,
    definition: PullRequestViewDefinition,
    first: number,
  ): Promise<PullRequestViewPage>;
  /** Build the host URL for the view, preferring a pre-defined host route. */
  getSearchUrl(account: Account, query: string, webPath?: string): Link;
}

/** Stable identifier for a pre-defined issue view. */
export type IssueViewId = 'assigned' | 'created' | 'mentioned' | 'involves' | 'done';

/**
 * An issue search owned by a forge adapter. Like the pull request equivalent,
 * `query` is opaque to shared UI.
 */
export interface IssueViewDefinition {
  id: IssueViewId;
  query: string;
  /** Pre-defined host route for this view, when the host has one. */
  webPath?: string;
  /** Render only an external-link row; do not fetch or list results inline. */
  linkOnly?: boolean;
}

/** One page of results for a pre-defined issue view. */
export interface IssueViewPage {
  items: GitifyIssueViewItem[];
  /** Total matching issues reported by the forge, not just this page. */
  totalCount: number;
}

/**
 * Optional forge capability for the issue views dashboard.
 *
 * Presence of the bundle is the capability signal.
 */
export interface IssueViewsSupport {
  /** Whether this account's host supports the pre-defined issue searches. */
  supports(account: Account): boolean;
  /** The issue views offered for this account, in display order. */
  definitions(account: Account): readonly IssueViewDefinition[];
  /** Fetch the first page of an issue view. */
  search(account: Account, query: string, first: number): Promise<IssueViewPage>;
  /** Build the host URL for the view, preferring a pre-defined host route. */
  getSearchUrl(account: Account, query: string, webPath?: string): Link;
}

/**
 * Forge-agnostic display surface for a single notification. The adapter
 * computes these on demand for shared code (`formatters.ts`, `url.ts`) so
 * the format/UI layer never imports forge-specific dispatch.
 */
export interface NotificationDisplayHelpers {
  iconType: FC<OcticonProps>;
  iconColor: IconColor;
  defaultUrl: Link;
  defaultUserType: UserType;
  /** Optional actor icon to use when no enriched actor is available. */
  defaultUserIcon?: FC<OcticonProps>;
}

/**
 * A login entry rendered in the Login route's forge section.
 */
export interface LoginMethodDescriptor {
  testId: string;
  icon: FC<OcticonProps>;
  label: string;
  variant?: 'primary' | 'default';
  /** Forge-specific route to navigate to (e.g. `/login/github/device-flow`). */
  route: string;
  /**
   * Auth method recorded on accounts created via this login method. Used to
   * route re-authentication back to the matching login route.
   */
  authMethod: AuthMethod;
}

/**
 * The contract every forge adapter must implement.
 *
 * Goal: shared code (notifications orchestrator, hooks, UI) routes through
 * `getAdapter(forge)` for forge-wide members and `getAccountAdapter(account)` for
 * account-scoped operations, and never imports forge-specific modules
 * directly.
 *
 * @see ./github/adapter.ts — full reference implementation (REST + GraphQL,
 *      enrichment, Octokit cache lifecycle).
 * @see ./gitea/adapter.ts — minimal implementation (no enrichment, no
 *      thread-subscription, fetch-only HTTP client).
 */
export interface ForgeAdapter {
  readonly id: Forge;
  /** User-facing forge name (e.g. "GitHub", "Gitea"). */
  readonly displayName: string;
  /** Short caption shown beside the forge name on the login screen. */
  readonly tagline?: string;
  /** Icon used for the platform in the UI. */
  readonly icon: FC<OcticonProps>;

  /**
   * Operations that act on behalf of one account. Shared code never calls
   * these directly: it obtains an account-bound view via `getAccountAdapter(account)`
   * from the registry, which supplies the account to every call.
   */
  readonly accountOps: ForgeAccountOperations;

  /**
   * Resolve the platform label (e.g. "GitHub Cloud") for a given hostname.
   * Forges like GitHub vary by hostname; others report a single platform.
   */
  getPlatform(hostname: Hostname): PlatformType;

  /**
   * Format an authenticated user login according to the forge's display convention.
   */
  formatUserLogin(login: string): string;

  /**
   * Enrich notifications with forge-specific subject details (state, user,
   * comment count, etc.). Optional — forges that do not support detailed
   * enrichment (e.g. Gitea) omit this and the orchestrator returns the input
   * unchanged.
   *
   * Implementations must return notifications in input order, and must return
   * a notification whose detail fetch failed with its original `subject`
   * reference unchanged, so callers can detect the failure (e.g. to avoid
   * caching base details as if they were enriched).
   *
   * @see ../notifications/notifications.ts `enrichNotifications` — orchestrator
   *      that delegates here when the user has detailed notifications enabled.
   */
  enrichNotifications?(notifications: RawGitifyNotification[]): Promise<RawGitifyNotification[]>;

  /**
   * Return the display-surface values (icon, color, default url, default user
   * type) for a notification. Adapter-internal dispatch keeps shared
   * formatting code (`formatters.ts`, `url.ts`) forge-agnostic.
   */
  getDisplayHelpers(notification: RawGitifyNotification): NotificationDisplayHelpers;

  // --- Login & token UX ---

  /** Default hostname pre-filled in the PAT login form. */
  defaultHostname?: Hostname;
  validateHostname(hostname: Hostname): boolean;
  /** Resolve an instance origin when the forge accepts an explicit scheme or port. */
  getOrigin?(hostname: Hostname): string;
  /** Whether the supplied token matches the forge's PAT format. */
  validateToken(token: Token): boolean;
  /** URL to manage/create a personal access token on the forge. */
  getPersonalAccessTokenSettingsUrl(hostname: Hostname): Link;
  /** Login entries rendered in the Login route. */
  loginMethods: ReadonlyArray<LoginMethodDescriptor>;
  /** External documentation link shown in the PAT login route. */
  documentationUrl: Link;
  /**
   * Icon for the given auth method, used in the Accounts list. Adapters that
   * only support a subset of `AuthMethod` should return a sensible fallback
   * (e.g. KeyIcon) for unknown values rather than throwing.
   */
  getAuthMethodIcon(method: AuthMethod): FC<OcticonProps>;

  // --- Auth flows ---
  // Optional because not every forge supports every flow. Gitea today is
  // PAT-only and omits every bundle. The orchestrator gates UI on the
  // presence of these bundles (and on `loginMethods` entries pointing at
  // the forge's device-flow or custom-OAuth-app routes).

  /**
   * OAuth device-flow capability. Forges without device-flow support (e.g.
   * Gitea) omit this bundle entirely — callers gate the device-flow UI on
   * its presence.
   */
  deviceFlow?: DeviceFlowSupport;

  /**
   * Custom-OAuth-app capability. Forges where a user cannot authorize their
   * own OAuth app (e.g. Gitea) omit this bundle entirely — callers gate the
   * custom-app UI on its presence.
   */
  customOAuthApp?: CustomOAuthAppSupport;

  /**
   * Reuse of a locally installed forge CLI's credential. Forges whose CLI
   * Gitify cannot read a token from omit this bundle entirely — callers gate
   * the CLI login UI on its presence.
   */
  cliAuth?: CliAuthSupport;
}

/**
 * The account-bound view of a forge adapter, obtained via `getAccountAdapter(account)`.
 *
 * Every member acts on the account the view was created for, so none of them
 * take an account parameter. A view holds the account it was bound to, and the
 * store replaces account objects when their token rotates, so create a view at
 * the call site rather than keeping one around.
 */
export interface ForgeAccountAdapter {
  /** Capability matrix for the account's forge and host. */
  readonly capabilities: {
    /** Whether the forge supports a "mark as done" action distinct from "mark as read". */
    markAsDone(): boolean;
    /** Whether the forge supports ignoring a thread's subscription (unsubscribe). */
    unsubscribeThread(): boolean;
  };

  /** Format a notification actor for display (e.g. bots, managed users) according to forge identity conventions. */
  formatNotificationUser(user: GitifyNotificationUser): string;

  /** Fetch the authenticated user (used during login & on refresh). */
  fetchAuthenticatedUser(): Promise<RefreshAccountData>;

  /**
   * Optional lifecycle hook called when the account's token rotates. Forges
   * with HTTP client caches (e.g. GitHub Octokit) drop their cache here.
   */
  onAccountTokenChange?(): void;

  /**
   * List notifications already transformed to the shared shape. Returns
   * `RawGitifyNotification[]`; `display` is populated later by the
   * orchestrator's `formatNotification` step.
   */
  listNotifications(): Promise<RawGitifyNotification[]>;

  markThreadAsRead(threadId: string): Promise<void>;
  markThreadAsDone(threadId: string): Promise<void>;
  unsubscribeThread(threadId: string): Promise<void>;

  /**
   * GET an arbitrary forge URL and return JSON. Used by notification
   * handlers to follow subject/comment URLs.
   */
  followUrl<T>(url: Link): Promise<T>;

  /**
   * URL to the forge page where the user manages this account's auth method
   * (e.g. tokens, OAuth apps, GitHub Apps). Forges may key this off the
   * account's auth method.
   */
  getAccountSettingsUrl(): Link;
  /** URL to the forge's "my issues" list for the account's host. */
  getIssuesUrl(): Link;
  /** URL to the forge's "my pull requests" list for the account's host. */
  getPullRequestsUrl(): Link;
  /** URL to the forge's notification centre for the account's host. */
  getNotificationsUrl(): Link;

  /**
   * Pre-defined pull request views for this account, when the forge supports
   * the required search. Bound from `ForgeAccountOperations.pullRequestViews`.
   */
  readonly pullRequestViews?: {
    definitions(): readonly PullRequestViewDefinition[];
    search(query: string, first: number): Promise<PullRequestViewPage>;
    searchView(definition: PullRequestViewDefinition, first: number): Promise<PullRequestViewPage>;
    getSearchUrl(query: string, webPath?: string): Link;
  };

  /**
   * Pre-defined issue views for this account, when the forge supports the
   * required search. Bound from `ForgeAccountOperations.issueViews`.
   */
  readonly issueViews?: {
    definitions(): readonly IssueViewDefinition[];
    search(query: string, first: number): Promise<IssueViewPage>;
    getSearchUrl(query: string, webPath?: string): Link;
  };

  /**
   * OAuth scope checks. Forges with no scope concept (e.g. Gitea) omit this
   * bundle entirely; callers should treat `oauthScopes === undefined` as
   * "nothing to verify" and skip any scopes UI rather than render a
   * meaningless "all granted" state.
   */
  readonly oauthScopes?: {
    /** Whether the account holds the minimum scopes Gitify needs to function. */
    hasRequired(): boolean;
    /** Whether the account holds the full recommended scope set. */
    hasRecommended(): boolean;
    /** Whether the account holds the alternate (legacy) scope set. */
    hasAlternate(): boolean;
    /**
     * Set when another tool owns the credential and Gitify cannot widen its
     * scopes, so a scopes UI should explain that instead of listing rows the
     * user cannot act on.
     */
    externallyManaged(): ExternallyManagedScopes | undefined;
  };
}

/**
 * Implementation-side shape of {@link ForgeAccountAdapter}: the same members
 * with the account passed explicitly. Adapters implement this under
 * `accountOps`; `getAccountAdapter(account)` binds it into a `ForgeAccountAdapter`.
 */
export interface ForgeAccountOperations {
  readonly capabilities: {
    markAsDone(account: Account): boolean;
    unsubscribeThread(account: Account): boolean;
  };
  formatNotificationUser(account: Account, user: GitifyNotificationUser): string;
  fetchAuthenticatedUser(account: Account): Promise<RefreshAccountData>;
  onAccountTokenChange?(account: Account): void;
  listNotifications(account: Account): Promise<RawGitifyNotification[]>;
  markThreadAsRead(account: Account, threadId: string): Promise<void>;
  markThreadAsDone(account: Account, threadId: string): Promise<void>;
  unsubscribeThread(account: Account, threadId: string): Promise<void>;
  followUrl<T>(account: Account, url: Link): Promise<T>;
  getAccountSettingsUrl(account: Account): Link;
  getIssuesUrl(account: Account): Link;
  getPullRequestsUrl(account: Account): Link;
  getNotificationsUrl(account: Account): Link;
  readonly pullRequestViews?: PullRequestViewsSupport;
  readonly issueViews?: IssueViewsSupport;
  readonly oauthScopes?: {
    hasRequired(account: Account): boolean;
    hasRecommended(account: Account): boolean;
    hasAlternate(account: Account): boolean;
    externallyManaged(account: Account): ExternallyManagedScopes | undefined;
  };
}

/**
 * OAuth scope-checking capability bundle. Present only on forges with an
 * OAuth scope concept (GitHub today).
 */
export type OAuthScopesSupport = NonNullable<ForgeAccountOperations['oauthScopes']>;

/** How to explain a scope set Gitify cannot change. */
export interface ExternallyManagedScopes {
  /** Who owns the scopes, e.g. `Managed by the GitHub CLI`. */
  label: string;
  /** Why the account still works, in one sentence. */
  detail: string;
  /** Command that widens the scopes outside Gitify. */
  command: string;
}

/**
 * OAuth device-flow capability bundle. Present only on forges that support
 * browser-side device authorisation (GitHub today).
 */
export interface DeviceFlowSupport {
  /** `AuthMethod` recorded on the account when a successful login completes. */
  authMethod: AuthMethod;
  /**
   * Start a device-flow authorization session.
   *
   * `clientId` authorizes the user's own OAuth app instead of Gitify's
   * preconfigured one; when omitted the forge's built-in app is used.
   */
  start(hostname?: Hostname, scopes?: string[], clientId?: ClientID): Promise<DeviceFlowSession>;
  /** Poll for completion; resolves to a token when granted. */
  poll(session: DeviceFlowSession): Promise<Token | null>;
  /**
   * Describe a start failure in user-facing terms, or return `undefined` when
   * the caller should report a generic failure instead.
   */
  describeStartError?(err: unknown, hostname: Hostname, clientId?: ClientID): string | undefined;
  /** URL the user visits to revoke the authorized OAuth app's access on this forge. */
  getRevokeAccessUrl(hostname: Hostname, clientId?: ClientID): Link;
}

/**
 * Custom-OAuth-app capability bundle. Present only on forges where a user can
 * authorize their own OAuth app (GitHub today).
 */
export interface CustomOAuthAppSupport {
  /** `AuthMethod` recorded on accounts created from a user-supplied OAuth app. */
  authMethod: AuthMethod;
  /** Whether the supplied OAuth client ID matches the forge's expected format. */
  validateClientId(clientId: string): boolean;
  /** URL the user visits to register a new OAuth app on the forge. */
  getNewOAuthAppUrl(hostname: Hostname): Link;
}

/**
 * One identity a local CLI can supply a credential for. `active` mirrors the
 * CLI's own notion of the identity it currently treats as active.
 */
export interface CliAccountChoice {
  identity: GitHubCliIdentity;
  active: boolean;
}

/** Why a local CLI could not list its identities for a host. */
export type CliAccountsError =
  | 'CLI_NOT_FOUND'
  | 'CLI_NOT_AUTHENTICATED'
  | 'CLI_UNSUPPORTED'
  | 'CLI_TIMED_OUT'
  | 'CLI_FAILED';

/**
 * Result of listing a local CLI's identities for a host. An empty list is a
 * normal answer, not an error.
 */
export type CliAccountsResult =
  | { accounts: CliAccountChoice[]; error?: never; detail?: never }
  | { accounts?: never; error: CliAccountsError; detail?: string };

/**
 * Local-CLI credential capability bundle. Present only on forges whose
 * official CLI stores a token Gitify can reuse (GitHub's `gh` today).
 */
export interface CliAuthSupport {
  /** Auth method recorded on accounts created from the CLI's credential. */
  authMethod: AuthMethod;
  /** List the identities the CLI holds for `hostname`. */
  listAccounts(hostname: Hostname): Promise<CliAccountsResult>;
  /**
   * Read the token the CLI holds for `hostname`.
   *
   * @param hostname - Host to read a token for.
   * @param identity - Identity to address; omitted for the CLI's active account.
   * @throws With a user-facing message when the CLI is absent, is not logged
   *         in to the host or identity, or failed.
   */
  resolveToken(hostname: Hostname, identity?: GitHubCliIdentity): Promise<Token>;
  /**
   * Map a resolved GitHub login onto one of the host's CLI identities. Used to
   * pin accounts created before identities were recorded.
   */
  identify?(hostname: Hostname, login: string): Promise<GitHubCliIdentity | undefined>;
}
