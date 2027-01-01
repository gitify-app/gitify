import { z } from 'zod';

import { SUPPORTED_LANGUAGES } from './i18n/types';

import {
  DesignLanguage,
  GroupBy,
  OpenPreference,
  polling,
  Theme,
  TRAY_APPEARANCES,
  UPDATE_MODES,
} from './configValues';

// Defaults belong to the app and editor. Zod's .default() would also fill
// omitted keys when reading a sparse file or validating a one-key patch.
function preference<T extends z.ZodType>(schema: T, value: z.input<T>, description: string) {
  return schema.exactOptional().meta({ default: value, description });
}

function toggle(value: boolean, description: string) {
  return preference(z.boolean(), value, description);
}

function filter<T extends z.ZodString | z.ZodEnum>(item: T, description: string) {
  return z
    .array(item)
    .refine((items) => new Set(items).size === items.length, { params: { uniqueItems: true } })
    .exactOptional()
    .meta({ default: [], description, uniqueItems: true });
}

const settings = z.strictObject({
  language: z
    .enum(SUPPORTED_LANGUAGES)
    .exactOptional()
    .describe('Language for the app and native menus. Omit to use the system language.'),
  designLanguage: preference(
    z.enum(DesignLanguage),
    DesignLanguage.CLASSIC,
    'Visual style for the window and controls.',
  ),
  theme: preference(
    z.enum(Theme),
    Theme.SYSTEM,
    'Color scheme. SYSTEM follows the operating system.',
  ),
  increaseContrast: toggle(false, 'Use a high-contrast color scheme with Classic.'),
  showStatusIconColors: toggle(false, 'Show colored status icons with Glass.'),
  zoomPercentage: preference(
    z.int().min(0).max(120).brand<'Percentage'>(),
    100,
    'Window zoom percentage. 100 is the original size.',
  ),
  showAccountHeader: toggle(false, 'Show account details and quick links above the inbox.'),
  hideInboxSsoWarning: toggle(false, 'Hide the GitHub SSO authorization warning in the inbox.'),
  wrapNotificationTitle: toggle(false, 'Wrap long notification titles onto multiple lines.'),
  groupBy: preference(
    z.enum(GroupBy),
    GroupBy.REPOSITORY,
    'Group notifications by repository or show them chronologically.',
  ),
  stickyRepositoryHeaders: toggle(
    true,
    'Keep the current repository header visible while scrolling notifications grouped by repository.',
  ),
  fetchInterval: preference(
    z
      .int()
      .min(polling.MIN_FETCH_NOTIFICATIONS_INTERVAL_MS)
      .max(polling.MAX_FETCH_NOTIFICATIONS_INTERVAL_MS)
      .multipleOf(polling.FETCH_NOTIFICATIONS_INTERVAL_STEP_MS),
    polling.DEFAULT_FETCH_NOTIFICATIONS_INTERVAL_MS,
    'Polling interval in milliseconds, in whole minutes from 1 to 60.',
  ),
  fetchAllNotifications: toggle(
    true,
    'Fetch every page of the inbox. Disable to fetch only the first page.',
  ),
  detailedNotifications: toggle(
    true,
    'Fetch extra details for metrics and advanced filters. This uses additional API requests.',
  ),
  showPills: toggle(true, 'Show metrics on detailed notifications.'),
  showNumber: toggle(true, 'Show item numbers or abbreviated commit identifiers.'),
  participating: toggle(false, 'Limit GitHub notifications to threads you participate in.'),
  fetchReadNotifications: toggle(false, 'Include read and done notifications.'),
  markAsDoneOnOpen: toggle(
    false,
    'Mark notifications as done when opened on supported GitHub hosts.',
  ),
  markAsDoneOnUnsubscribe: toggle(
    false,
    'Mark notifications as done when unsubscribing on supported GitHub hosts.',
  ),
  delayNotificationState: toggle(
    false,
    'Keep notifications in the inbox after an action until the next refresh.',
  ),
  showNotificationsCountInTray: toggle(
    true,
    'Show the unread count in the tray on macOS and Linux.',
  ),
  useUnreadActiveIcon: toggle(true, 'Highlight the tray icon when notifications are unread.'),
  trayIconAppearance: preference(
    z.enum(TRAY_APPEARANCES),
    'auto',
    'Idle tray icon color, independent of the window theme.',
  ),
  openLinks: preference(
    z.enum(OpenPreference),
    OpenPreference.FOREGROUND,
    'Choose whether opening a link activates the browser.',
  ),
  keyboardShortcut: toggle(true, 'Enable the global shortcut to toggle the Gitify window.'),
  openGitifyShortcut: preference(
    z
      .string()
      .regex(
        new RegExp(
          "^CommandOrControl\\+(?:Shift\\+)?(?:Alt\\+)?(?:[A-Z0-9=\\[\\]\\\\;',./`-]|Space|Tab|F(?:[1-9]|1[0-9]|2[0-4]))$",
        ),
      )
      .brand<'KeyboardAcceleratorShortcut'>(),
    'CommandOrControl+Shift+Alt+G',
    'CommandOrControl, optional Shift then Alt, and a letter, digit, punctuation key, Space, Tab or F1\u2013F24. Separate keys with +.',
  ),
  showNotifications: toggle(true, 'Show desktop notifications for new unread items.'),
  playSound: toggle(true, 'Play the notification sound.'),
  notificationVolume: preference(
    z.int().min(0).max(100).brand<'Percentage'>(),
    20,
    'Notification sound volume as a percentage.',
  ),
  keepWindowOnBlur: toggle(false, 'Keep the window open when it loses focus.'),
  automaticUpdates: preference(
    z.enum(UPDATE_MODES),
    'default',
    'Use installation-specific update behavior or explicitly enable or disable automatic updates.',
  ),
  showUpdateNotifications: toggle(true, 'Notify when an application update is ready.'),
  useX11Backend: toggle(false, 'Use X11 or XWayland on Linux. Restart Gitify to apply changes.'),
});

const searchToken = z
  .string()
  // oxlint-disable-next-line no-control-regex -- Search tokens exclude ASCII control characters.
  .regex(/^(?:author|commenter|org|repo|title):[^\s\u0000-\u001f\u007f]+$/, { abort: true })
  .brand<'SearchToken'>()
  .meta({
    description: 'A lowercase qualifier followed by a colon and one nonblank word.',
    examples: [
      'org:gitify-app',
      'repo:gitify-app/gitify',
      'author:octocat',
      'commenter:octocat',
      'title:release',
    ],
  });

const filters = z
  .strictObject({
    includeSearchTokens: filter(
      searchToken,
      'Match at least one token per qualifier. Author and commenter require detailed notifications.',
    ),
    excludeSearchTokens: filter(
      searchToken,
      'Exclude notifications matching any token. Author and commenter require detailed notifications.',
    ),
    userTypes: filter(
      z.enum(['User', 'Bot', 'Organization', 'other']),
      'Author types. Requires detailed notifications.',
    ),
    subjectTypes: filter(
      z.enum([
        'AgentSessionThread',
        'BitbucketNotification',
        'CheckSuite',
        'Commit',
        'Discussion',
        'GitLabTodo',
        'Issue',
        'PullRequest',
        'Release',
        'RepositoryAdvisory',
        'RepositoryDependabotAlertsThread',
        'RepositoryInvitation',
        'RepositoryVulnerabilityAlert',
        'WorkflowRun',
        'other',
      ]),
      'Kinds of items in the inbox.',
    ),
    states: filter(
      z.enum(['open', 'closed', 'merged', 'draft', 'other']),
      'Item states. Requires detailed notifications.',
    ),
    issueStatuses: filter(
      z.enum([
        'backlog',
        'todo',
        'in_progress',
        'in_review',
        'done',
        'not_planned',
        'duplicate',
        'other',
      ]),
      'GitHub issue workflow statuses. Requires detailed notifications.',
    ),
    reasons: filter(
      z.enum([
        'agent_session_finished',
        'approval_requested',
        'assign',
        'author',
        'ci_activity',
        'comment',
        'invitation',
        'manual',
        'member_feature_requested',
        'mention',
        'review_requested',
        'security_advisory_credit',
        'security_alert',
        'state_change',
        'subscribed',
        'team_mention',
        'other',
      ]),
      'Reasons for receiving notifications.',
    ),
    reviewRequestTypes: filter(
      z.enum(['direct', 'team', 'other']),
      'How the review was requested. Requires detailed notifications.',
    ),
  })
  .describe('Leave a group empty to apply no restriction. Values within a group are alternatives.');

export const configSchema = z
  .strictObject({
    $schema: z.string().min(1).exactOptional().describe('Optional schema reference for editors.'),
    settings: settings.exactOptional(),
    filters: filters.exactOptional(),
  })
  .meta({
    title: 'Gitify configuration',
    description:
      'Portable Gitify preferences. Omit a setting to use its default. Accounts and credentials stay local.',
  });

// Vite embeds just these values in the renderer so it never loads Zod.
export function configDefaults() {
  const defaults = (shape: Record<string, z.ZodType>) =>
    Object.fromEntries(Object.entries(shape).map(([name, field]) => [name, field.meta()?.default]));
  const { language: _language, ...preferences } = settings.shape;
  return { settings: defaults(preferences), filters: defaults(filters.shape) };
}

// Only file reads tolerate unknown keys. Zod strips them at each object boundary.
export const configFileSchema = configSchema.strip().extend({
  settings: settings.strip().exactOptional(),
  filters: filters.strip().exactOptional(),
});

export function configJsonSchema() {
  return z.toJSONSchema(configSchema, { target: 'draft-7' });
}
