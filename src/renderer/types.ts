import type { FC } from 'react';

import type { Icon, OcticonProps } from '@primer/octicons-react';
import type { Button } from '@primer/react';

import type { AutomaticUpdates, GitHubCliIdentity, TrayIconAppearance } from '../shared/events';

// Derived from public @primer/react component props rather than internal types
export type VariantType = NonNullable<React.ComponentPropsWithoutRef<typeof Button>['variant']>;

import type { AuthMethod, PlatformType } from './utils/auth/types';

import type {
  DiscussionStateReason,
  IssueState,
  IssueStateReason,
  LabelFieldsFragment,
  MilestoneFieldsFragment,
  PullRequestReviewDecision,
  PullRequestReviewState,
  PullRequestState,
  ReactionGroupFieldsFragment,
} from './utils/forges/github/graphql/generated/graphql';

declare const __brand: unique symbol;

type Brand<B> = { [__brand]: B };

export type Branded<T, B> = T & Brand<B>;

export type Token = Branded<string, 'Token'>;

export type ClientID = Branded<string, 'ClientID'>;

export type Hostname = Branded<string, 'Hostname'>;

export type Link = Branded<string, 'WebUrl'>;

/**
 * Cast a plain string into the branded `Link` type. Use at adapter
 * boundaries where forge responses produce raw URL strings — calling out
 * the cast in one place is more honest than scattering `as Link` everywhere.
 */
export function toLink(value: string): Link {
  return value as Link;
}

/** Variant of `toLink` that preserves null. */
export function toLinkOrNull(value: string | null | undefined): Link | null {
  return value ? (value as Link) : null;
}

export type SearchToken = Branded<string, 'SearchToken'>;

export type Status = 'loading' | 'offline' | 'paused' | 'success' | 'error';

export type Percentage = Branded<number, 'Percentage'>;

export type AccountUUID = Branded<string, 'AccountUUID'>;

export type KeyboardAcceleratorShortcut = Branded<string, 'KeyboardAcceleratorShortcut'>;

/** Code hosting provider for an account. New forges register themselves here. */
export type Forge = 'github' | 'gitea' | 'bitbucket' | 'gitlab';

export interface Account {
  forge: Forge;
  method: AuthMethod;
  platform: PlatformType;
  version?: string;
  hostname: Hostname;
  token: Token;
  /**
   * OAuth app client ID for an account authorized through a user-supplied
   * custom OAuth app; absent for Gitify's own preconfigured app.
   */
  clientId?: ClientID;
  /** Atlassian account email — required for Bitbucket Basic Auth (email:token). */
  username?: string;
  /**
   * Identity this GitHub CLI account is pinned to. Absent for accounts created
   * before identities were recorded (and for non-CLI methods); those resolve
   * whichever account the CLI currently treats as active.
   */
  cliIdentity?: GitHubCliIdentity;
  user: GitifyUser | null;
  scopes?: string[];
}

/**
 * All allowed Config Settings keys to be stored in the application.
 */
export type SettingsState = AppearanceSettingsState &
  NotificationSettingsState &
  TraySettingsState &
  SystemSettingsState;

/**
 * Settings related to the appearance of the application.
 */
export interface AppearanceSettingsState {
  designLanguage: DesignLanguage;
  /** The color-mode axis (color scheme / accessibility palette). */
  theme: Theme;
  /** High-contrast Primer schemes for Classic; also honours the OS setting. */
  increaseContrast: boolean;
  /** Colours the status icons under Glass, which renders them monochrome by default. */
  showStatusIconColors: boolean;
  zoomPercentage: Percentage;
  showAccountHeader: boolean;
  wrapNotificationTitle: boolean;
}

/**
 * Settings related to the notifications within the application.
 */
export interface NotificationSettingsState {
  groupBy: GroupBy;
  fetchInterval: number;
  fetchAllNotifications: boolean;
  detailedNotifications: boolean;
  showPills: boolean;
  showNumber: boolean;
  participating: boolean;
  fetchReadNotifications: boolean;
  markAsDoneOnOpen: boolean;
  markAsDoneOnUnsubscribe: boolean;
  delayNotificationState: boolean;
}

/**
 * Settings related to the tray / menu bar behavior.
 */
export interface TraySettingsState {
  showNotificationsCountInTray: boolean;
  useUnreadActiveIcon: boolean;
  trayIconAppearance: TrayIconAppearance;
}

/**
 * Settings related to the system behavior of the application.
 */
export interface SystemSettingsState {
  openLinks: OpenPreference;
  keyboardShortcut: boolean;
  /** Electron accelerator string for toggling the app window (e.g. CommandOrControl+Shift+G). */
  openGitifyShortcut: KeyboardAcceleratorShortcut;
  showNotifications: boolean;
  playSound: boolean;
  notificationVolume: Percentage;
  openAtStartup: boolean;
  keepWindowOnBlur: boolean;
  automaticUpdates: AutomaticUpdates;
  showUpdateNotifications: boolean;
  /** Linux only. Runs under X11/XWayland so the popup can be anchored to the tray icon. */
  useX11Backend: boolean;
}

/** Values are lower-cased because they double as the root `data-theme` attribute. */
export enum DesignLanguage {
  CLASSIC = 'classic',
  GLASS = 'glass',
}

export enum Theme {
  SYSTEM = 'SYSTEM',
  LIGHT = 'LIGHT',
  LIGHT_COLORBLIND = 'LIGHT_COLORBLIND',
  LIGHT_TRITANOPIA = 'LIGHT_TRITANOPIA',
  DARK = 'DARK',
  DARK_COLORBLIND = 'DARK_COLORBLIND',
  DARK_TRITANOPIA = 'DARK_TRITANOPIA',
  DARK_DIMMED = 'DARK_DIMMED',
}

export enum OpenPreference {
  FOREGROUND = 'FOREGROUND',
  BACKGROUND = 'BACKGROUND',
}

export enum GroupBy {
  REPOSITORY = 'REPOSITORY',
  DATE = 'DATE',
}

export interface AccountNotifications {
  account: Account;
  notifications: GitifyNotification[];
  error: GitifyError | null;
}

export interface GitifyUser {
  login: string;
  name: string | null;
  avatar: Link | null;
  id: string;
}

/**
 * Gitify error details.
 */
export interface GitifyError {
  /**
   * The type of error, used for comparison (see `isErrorType`).
   */
  type?: ErrorType;

  /**
   * The title of the error.
   */
  title: string;

  /**
   * The description paragraphs explaining the error.
   */
  descriptions: string[];

  /**
   * An array of emojis that suitably summarize the error message.
   */
  emojis: string[];

  /**
   * Optional actions that can be taken to resolve the error.
   */
  actions?: GitifyErrorAction[];
}

/**
 * An action that can be taken to resolve an error.
 */
export interface GitifyErrorAction {
  /**
   * The label for the error action button.
   */
  label: string;

  /**
   * The route to navigate to when the error action button is clicked.
   */
  route: string;

  /**
   * The visual variant of the error action button.
   */
  variant: VariantType;

  /**
   * The icon to display on the error action button.
   */
  icon: FC<OcticonProps>;
}

/**
 * The different types of errors which may be encountered.
 */
export type ErrorType =
  | 'ACTION_FORBIDDEN'
  | 'BAD_CREDENTIALS'
  | 'MISSING_SCOPES'
  | 'NETWORK'
  | 'OFFLINE'
  | 'RATE_LIMITED'
  | 'UNKNOWN';

export interface TypeDetails {
  title: string;
  description?: string;
}

export enum IconColor {
  GRAY = 'text-gitify-icon-muted',
  GREEN = 'text-gitify-icon-open',
  PURPLE = 'text-gitify-icon-done',
  RED = 'text-gitify-icon-closed',
  YELLOW = 'text-gitify-icon-attention',
}

export enum Opacity {
  READ = 'opacity-50',
  LOW = 'opacity-70',
  MEDIUM = 'opacity-80',
  HIGH = 'opacity-90',
}

export interface PullRequestApprovalIcon {
  type: FC<OcticonProps>;
  color: IconColor;
  description: string;
}

export enum Size {
  XSMALL = 12,
  SMALL = 14,
  MEDIUM = 16,
  LARGE = 18,
  XLARGE = 20,
}

/**
 * The direction a chevron points.
 */
export type ChevronDirection = 'down' | 'right';

/**
 * Details for Chevron header accordion.
 */
export interface Chevron {
  /**
   * The direction the chevron points.
   */
  direction: ChevronDirection;

  /**
   * The chevron label.
   */
  label: string;
}

export type FilterStateType = 'open' | 'closed' | 'merged' | 'draft' | 'other';

// ---------------------------------------------------------------------------
// Gitify notification types
//
// These types represent the clean, UI-focused notification structure used
// throughout the application. Raw forge responses are transformed into these
// types at the API boundary.
// ---------------------------------------------------------------------------

/**
 * Complete notification type for UI consumption.
 * Contains only fields actually used by components.
 */
export interface GitifyNotification {
  /** Unique notification ID from the account's forge */
  id: string;
  /** Whether the notification is unread */
  unread: boolean;
  /** When the notification was last updated */
  updatedAt: string;
  /** Reason for receiving the notification */
  reason: GitifyReason;
  /** Subject details (what the notification is about) */
  subject: GitifySubject;
  /** Repository context */
  repository: GitifyRepository;
  /** Account context (for API operations) */
  account: Account;
  /** UI ordering index */
  order: number;
  /** Formatted information for display/presentation to user. */
  display: GitifyNotificationDisplay;
}

/**
 * A notification that has been transformed from a forge response but not yet
 * formatted for display. The orchestrator pipeline (transform → base filter →
 * enrich → format → order) operates on this type; `formatNotification` is the
 * only place that widens it to `GitifyNotification` by populating `display`.
 * Detailed filtering runs later on the formatted notification in the query
 * selection layer.
 */
export type RawGitifyNotification = Omit<GitifyNotification, 'display'>;

/**
 * Notification reason details
 */
export interface GitifyReason {
  /** Reason code */
  code: Reason;
  /** Reason title */
  title: string;
  /** Reason description */
  description: string;
}

/**
 * Subject information combining REST and GraphQL enriched data.
 */
export interface GitifySubject {
  /** Subject title */
  title: string;
  /** Subject type (Issue, PullRequest, etc.) */
  type: SubjectType;
  /** API URL for the subject */
  url: Link | null;
  /** API URL for the latest comment */
  latestCommentUrl: Link | null;

  // Enriched fields (from additional GraphQL or REST API calls)
  /** Issue/PR/Discussion number */
  number?: number;
  /** Release tag (e.g. `v1.2.3`), when the subject is a release */
  tagName?: string;
  /** Commit SHA, when the subject is a commit */
  commitSha?: string;
  /** Parsed state */
  state?: GitifyNotificationState;
  /**
   * Identity shown for this notification in the UI (avatar, user-type filter).
   * Resolves to the most recent actor: the latest commenter, falling back to
   * the author.
   */
  user?: GitifyNotificationUser;
  /** Author who created the thread (pull request/issue/discussion/release/commit) */
  author?: GitifyNotificationUser;
  /** Author of the latest comment, when the subject has comments */
  commenter?: GitifyNotificationUser;
  /** Whether the current user was directly requested or via team */
  reviewRequested?: ReviewRequestType[];
  /** PR reviewer states and review thread resolution counts */
  reviewers?: GitifyPullRequestReviewer[];
  /** Overall PR review status, only set while the PR is open */
  reviewDecision?: GitifyReviewDecision;
  /** PRs closing issues */
  linkedIssues?: GitifyLinkedIssue[];
  /** CI check summary for the PR's head commit */
  checks?: GitifyCheckSummary;
  /** Total comment count */
  commentCount?: number;
  /** Labels names and colors */
  labels?: GitifyLabels[];
  /** Total label count, including labels beyond the fetched list */
  labelCount?: number;
  /** Whether the PR is part of a GitHub native stacked PR series */
  isStacked?: boolean;
  /** This PR's 1-indexed position in the stack, when part of a stacked PR series */
  stackPosition?: number;
  /** Total number of PRs in the stack, when part of a stacked PR series */
  stackDepth?: number;
  /** GitHub-native issue type (e.g. Bug, Feature, Task) */
  issueType?: GitifyIssueType;
  /** GitHub issue fields (e.g. Priority, Effort) with values set */
  issueFields?: GitifyIssueField[];
  /** Milestone state/title */
  milestone?: GitifyMilestone;
  /** Parent issue context when the issue is a sub-issue */
  parentIssue?: GitifyParentIssue;
  /** Sub-issue progress summary when the issue has sub-issues */
  subIssueProgress?: GitifySubIssueProgress;
  /** Deep link to notification thread */
  htmlUrl?: Link;
  /** Reaction counts */
  reactionsCount?: number;
  /** Reaction groups */
  reactionGroups?: GitifyReactionGroup[];
}

/**
 * Minimal repository information needed for UI.
 */
export interface GitifyRepository {
  /** Repository name */
  name: string;
  /** Full repository name (owner/repo) */
  fullName: string;
  /** Repository web URL */
  htmlUrl: Link;
  /** Repository owner */
  owner: GitifyOwner;
}

/**
 * Minimal owner information for avatar and navigation.
 */
export interface GitifyOwner {
  /** Owner login name */
  login: string;
  /** Owner avatar URL */
  avatarUrl: Link;
  /** Owner type (User, Organization, Bot, etc.) */
  type: UserType;
}

/**
 * Minimal notification user information.
 */
export interface GitifyNotificationUser {
  /** Notification user login name */
  login: string;
  /** Notification user's optional profile name */
  name?: string | null;
  /**  Notification user avatar URL */
  avatarUrl: Link;
  /**  Notification user html URL */
  htmlUrl: Link;
  /** Notification user type (User, Organization, Bot, etc.) */
  type: UserType;
}

/**
 * Formatted fields ready for display / presentation to the user.
 */
export interface GitifyNotificationDisplay {
  /** Formatted notification title */
  title: string;
  /** Formatted notification type */
  type: string;
  /** Formatted notification identifier (a `#number`, a release tag, or a short SHA) */
  identifier: string;
  /** Notification icon and color to display */
  icon: {
    type: Icon;
    color: IconColor;
  };
  /** Notification default user type for fallback scenarios */
  defaultUserType: UserType;
  /** Optional actor icon for notifications without an enriched actor (e.g. Copilot). */
  defaultUserIcon?: FC<OcticonProps>;
}

/** GitHub-native issue type, normalized to a Gitify icon color token */
export interface GitifyIssueType {
  name: string;
  color: IconColor;
}

/** GitHub sub-issue parent context */
export interface GitifyLinkedIssue {
  number: number;
  url: Link;
}

export interface GitifyParentIssue {
  number: number;
  title: string;
  url: Link;
}

/** GitHub sub-issue progress summary */
export interface GitifySubIssueProgress {
  total: number;
  completed: number;
  percentCompleted: number;
}

/** GitHub issue field value, normalized for display */
export interface GitifyIssueField {
  /** Field name, e.g. "Priority" */
  name: string;
  /** Display value, e.g. "High", "5", "2026-09-01" */
  value: string;
  /** Option fill color when available */
  fillColor?: string;
}

export type GitifyMilestone = MilestoneFieldsFragment;

export type GitifyReactionGroup = ReactionGroupFieldsFragment;

export type GitifyLabels = LabelFieldsFragment;

export type GitifyReviewDecision = PullRequestReviewDecision;

export interface GitifyCheckSummary {
  state: 'SUCCESS' | 'FAILURE' | 'PENDING';
  passed: number;
  failed: number;
  pending: number;
  total: number;
}

/** Display state for a pull request row in the pull request views dashboard. */
export type GitifyPullRequestViewState = 'OPEN' | 'CLOSED' | 'MERGED' | 'DRAFT';

/**
 * A pull request returned by a pre-defined view search.
 *
 * This is deliberately not a `GitifyNotification`: a view row represents the
 * current state of a pull request, not an unread event or a notification
 * thread.
 */
export interface GitifyPullRequestViewItem {
  /** Stable GraphQL node id. */
  id: string;
  number: number;
  title: string;
  /** Web URL for the pull request. */
  url: Link;
  /** Display state, with draft and merged resolved from the GraphQL fields. */
  state: GitifyPullRequestViewState;
  isDraft: boolean;
  updatedAt: string;
  repository: GitifyRepository;
  author?: GitifyNotificationUser;
  /** Overall review status, when the search result includes one. */
  reviewDecision?: GitifyReviewDecision;
  /** Commit-status rollup state, when the search result includes one. */
  checksState?: GitifyCheckSummary['state'];
  commentCount?: number;
  labels?: GitifyLabels[];
  labelCount?: number;
}

/** Display state for an issue row in the issue views dashboard. */
export type GitifyIssueViewState = 'OPEN' | 'CLOSED';

/**
 * An issue returned by a pre-defined issue view search.
 */
export interface GitifyIssueViewItem {
  /** Stable GraphQL node id. */
  id: string;
  number: number;
  title: string;
  /** Web URL for the issue. */
  url: Link;
  state: GitifyIssueViewState;
  updatedAt: string;
  repository: GitifyRepository;
  author?: GitifyNotificationUser;
  commentCount?: number;
  labels?: GitifyLabels[];
  labelCount?: number;
}

export interface GitifyPullRequestReviewer {
  user: string;
  state?: PullRequestReviewState;
  threads: {
    resolved: number;
    total: number;
  };
}

export type GitifyDiscussionState = DiscussionStateReason | 'OPEN' | 'ANSWERED';

export type GitifyPullRequestState = PullRequestState | 'DRAFT' | 'MERGE_QUEUE';

export type GitifyIssueState = IssueState | IssueStateReason;

export type GitifyNotificationState =
  | GitifyCheckSuiteStatus
  | GitifyDiscussionState
  | GitifyIssueState
  | GitifyPullRequestState;

export type GitifyCheckSuiteStatus =
  | 'ACTION_REQUIRED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'FAILURE'
  | 'IN_PROGRESS'
  | 'PENDING'
  | 'QUEUED'
  | 'REQUESTED'
  | 'SKIPPED'
  | 'STALE'
  | 'SUCCESS'
  | 'TIMED_OUT'
  | 'WAITING';

// ---------------------------------------------------------------------------
// Gitify type enhancements
//
// Stronger typings for the string literal attributes used by the notification
// types above, so filters, display logic, and reason labels share one set of
// named values.
// ---------------------------------------------------------------------------

export type Reason =
  | 'agent_session_finished'
  | 'approval_requested'
  | 'assign'
  | 'author'
  | 'ci_activity'
  | 'comment'
  | 'invitation'
  | 'manual'
  | 'member_feature_requested'
  | 'mention'
  | 'review_requested'
  | 'security_advisory_credit'
  | 'security_alert'
  | 'state_change'
  | 'subscribed'
  | 'team_mention';

/**
 * Subject type filter option values. `'other'` is a catch-all bucket matching
 * subject types that are not otherwise enumerated (e.g. future forge types
 * that pass through the transform layer unmodelled).
 */
export type SubjectTypeFilterValue = SubjectType | 'other';

export type SubjectType =
  | 'AgentSessionThread'
  | 'BitbucketNotification'
  | 'CheckSuite'
  | 'Commit'
  | 'Discussion'
  | 'GitLabTodo'
  | 'Issue'
  | 'PullRequest'
  | 'Release'
  | 'RepositoryAdvisory'
  | 'RepositoryDependabotAlertsThread'
  | 'RepositoryInvitation'
  | 'RepositoryVulnerabilityAlert'
  | 'WorkflowRun';

export type UserType = 'Bot' | 'EnterpriseUserAccount' | 'Mannequin' | 'Organization' | 'User';

/**
 * User type filter option values. `'other'` is a catch-all bucket matching
 * authors that are not a User, Bot, or Organization (e.g. Mannequin) or that
 * have no author information.
 */
export type UserTypeFilterValue = Extract<UserType, 'User' | 'Bot' | 'Organization'> | 'other';

export type ReviewRequestType = 'direct' | 'team';

/**
 * Review request type filter option values. `'other'` is a catch-all bucket
 * matching notifications that are not a direct or team review request.
 */
export type ReviewRequestTypeFilterValue = ReviewRequestType | 'other';

/**
 * Reason filter option values. `'other'` is a catch-all bucket matching
 * notification reason codes that are not otherwise enumerated by the filter.
 */
export type ReasonFilterValue = Reason | 'other';
