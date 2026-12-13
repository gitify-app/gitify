import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import {
  BellIcon,
  ChecklistIcon,
  DashIcon,
  DownloadIcon,
  MarkGithubIcon,
  PlusIcon,
  SyncIcon,
} from '@primer/octicons-react';
import { Banner, Button, ButtonGroup, IconButton, Stack, Text } from '@primer/react';

import { formatDuration } from 'date-fns/formatDuration';
import { millisecondsToMinutes } from 'date-fns/millisecondsToMinutes';

import { APPLICATION } from '../../../shared/constants';

import { Constants } from '../../constants';

import { useAccountsStore, useSettingsStore } from '../../stores';

import { SectionHeading } from '../primitives/SectionHeading';

import { isMarkAsDoneFeatureSupported } from '../../utils/api/features';
import { hasAlternateScopes, hasRecommendedScopes } from '../../utils/auth/scopes';
import { openGitHubParticipatingDocs } from '../../utils/system/links';
import { SettingsList } from './controls/SettingsList';
import { SettingsRow } from './controls/SettingsRow';
import { SettingsToggle } from './controls/SettingsToggle';
import { SettingsGroupHeading } from './SettingsGroupHeading';

export function NotificationSettings() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Account store values
  const accounts = useAccountsStore((s) => s.accounts);
  const hasMultipleAccounts = useAccountsStore((s) => s.hasMultipleAccounts());
  const hasGitHubAccount = accounts.some((account) => account.forge === 'github');
  const hasMarkAsDoneAccount = accounts.some(isMarkAsDoneFeatureSupported);

  // Setting store actions
  const toggleSetting = useSettingsStore((s) => s.toggleSetting);
  const updateSetting = useSettingsStore((s) => s.updateSetting);

  // Setting store values
  const fetchInterval = useSettingsStore((s) => s.fetchInterval);
  const fetchAllNotifications = useSettingsStore((s) => s.fetchAllNotifications);
  const fetchReadNotifications = useSettingsStore((s) => s.fetchReadNotifications);
  const participating = useSettingsStore((s) => s.participating);
  const detailedNotifications = useSettingsStore((s) => s.detailedNotifications);
  const showAccountHeader = useSettingsStore((s) => s.showAccountHeader);
  const markAsDoneOnOpen = useSettingsStore((s) => s.markAsDoneOnOpen);
  const markAsDoneOnUnsubscribe = useSettingsStore((s) => s.markAsDoneOnUnsubscribe);
  const delayNotificationState = useSettingsStore((s) => s.delayNotificationState);

  return (
    <fieldset>
      <SectionHeading as="legend" icon={BellIcon}>
        {t('settings.inbox.title', 'Notifications')}
      </SectionHeading>

      <div>
        <SettingsGroupHeading icon={DownloadIcon}>
          {t('settings.inbox.group_fetch', 'Fetch')}
        </SettingsGroupHeading>

        <SettingsList>
          <SettingsRow
            label={t('settings.inbox.fetch_interval', 'Fetch interval')}
            name="fetchInterval"
            tooltip={t(
              'settings.inbox.fetch_interval_help',
              'Check for new notifications at this interval. Shorter intervals keep the list fresher but spend more API requests.',
            )}
          >
            <ButtonGroup>
              <IconButton
                aria-label={t(
                  'settings.notifications.fetch_interval_decrease',
                  'Decrease fetch interval',
                )}
                icon={DashIcon}
                onClick={() => {
                  const newInterval = Math.max(
                    fetchInterval - Constants.FETCH_NOTIFICATIONS_INTERVAL_STEP_MS,
                    Constants.MIN_FETCH_NOTIFICATIONS_INTERVAL_MS,
                  );

                  if (newInterval !== fetchInterval) {
                    updateSetting('fetchInterval', newInterval);
                  }
                }}
                size="small"
                unsafeDisableTooltip={true}
              />

              <Button
                aria-label={t('settings.notifications.fetch_interval_display', 'Fetch interval')}
                className="pointer-events-none"
                size="small"
                tabIndex={-1}
              >
                {formatDuration({
                  minutes: millisecondsToMinutes(fetchInterval),
                })}
              </Button>

              <IconButton
                aria-label={t(
                  'settings.notifications.fetch_interval_increase',
                  'Increase fetch interval',
                )}
                icon={PlusIcon}
                onClick={() => {
                  const newInterval = Math.min(
                    fetchInterval + Constants.FETCH_NOTIFICATIONS_INTERVAL_STEP_MS,
                    Constants.MAX_FETCH_NOTIFICATIONS_INTERVAL_MS,
                  );

                  if (newInterval !== fetchInterval) {
                    updateSetting('fetchInterval', newInterval);
                  }
                }}
                size="small"
                unsafeDisableTooltip={true}
              />

              <IconButton
                aria-label={t(
                  'settings.notifications.fetch_interval_reset',
                  'Reset fetch interval',
                )}
                icon={SyncIcon}
                onClick={() => {
                  updateSetting('fetchInterval', Constants.DEFAULT_FETCH_NOTIFICATIONS_INTERVAL_MS);
                }}
                size="small"
                unsafeDisableTooltip={true}
                variant="danger"
              />
            </ButtonGroup>
          </SettingsRow>

          <SettingsToggle
            checked={fetchAllNotifications}
            label={t('settings.inbox.fetch_all', 'Fetch all notifications')}
            name="fetchAllNotifications"
            onChange={() => toggleSetting('fetchAllNotifications')}
            tooltip={
              <Stack direction="vertical" gap="condensed">
                <Text>
                  {t(
                    'settings.inbox.fetch_all_help',
                    'When checked, fetch all notifications from your inbox.',
                  )}
                </Text>
                <Text>
                  {t(
                    'settings.inbox.fetch_all_help_unchecked',
                    'When unchecked, fetch only the first page of notifications.',
                  )}
                </Text>
              </Stack>
            }
          />

          <SettingsToggle
            checked={fetchReadNotifications}
            label={t('settings.inbox.fetch_read', 'Fetch read and done notifications')}
            name="fetchReadNotifications"
            onChange={() => toggleSetting('fetchReadNotifications')}
            tooltip={
              <Stack direction="vertical" gap="condensed">
                <Text>
                  {t(
                    'settings.inbox.fetch_read_help',
                    'Fetch all notifications including read and done.',
                  )}
                </Text>
                <Text className="text-gitify-caution">
                  {t(
                    'settings.inbox.fetch_read_done_caution',
                    "GitHub's API does not distinguish between read and done states, so Mark as done actions are unavailable while this is enabled.",
                  )}
                </Text>
                <Text className="text-gitify-caution">
                  {t(
                    'settings.inbox.fetch_read_rate_caution',
                    'This increases API usage and may cause rate limiting for users with many notifications.',
                  )}
                </Text>
              </Stack>
            }
          />
        </SettingsList>

        <SettingsGroupHeading icon={ChecklistIcon}>
          {t('settings.inbox.group_behavior', 'Behavior')}
        </SettingsGroupHeading>

        <SettingsList>
          <SettingsToggle
            checked={showAccountHeader}
            label={t('settings.inbox.show_account_header', 'Show account header')}
            name="showAccountHeader"
            onChange={() => toggleSetting('showAccountHeader')}
            tooltip={t(
              'settings.inbox.show_account_header_help',
              'Show your avatar, username, and quick links above the notifications list.',
            )}
            visible={!hasMultipleAccounts}
          />

          <SettingsToggle
            checked={delayNotificationState}
            label={t('settings.inbox.delay_state', 'Delay notification removal')}
            name="delayNotificationState"
            onChange={() => toggleSetting('delayNotificationState')}
            tooltip={t(
              'settings.inbox.delay_state_help',
              'Keep the notification in {{appName}} after interacting with it until the next refresh window.',
              { appName: APPLICATION.NAME },
            )}
          />
        </SettingsList>

        {hasGitHubAccount ? (
          <>
            <SettingsGroupHeading icon={MarkGithubIcon}>
              {t('settings.inbox.group_github', 'GitHub')}
            </SettingsGroupHeading>

            <SettingsList>
              <SettingsToggle
                checked={participating}
                label={t('settings.inbox.participating', 'Fetch only participating')}
                name="showOnlyParticipating"
                onChange={() => toggleSetting('participating')}
                tooltip={
                  <Stack direction="vertical" gap="condensed">
                    <Text>
                      {t(
                        'settings.inbox.participating_help',
                        'When checked, fetch only participating notifications.',
                      )}
                    </Text>
                    <Text>
                      {t(
                        'settings.inbox.participating_help_unchecked',
                        'When unchecked, fetch participating and watching notifications.',
                      )}
                    </Text>
                    <button
                      className="text-gitify-link cursor-pointer"
                      onClick={(event: MouseEvent<HTMLElement>) => {
                        event.stopPropagation();
                        openGitHubParticipatingDocs();
                      }}
                      title={t(
                        'settings.notifications.participating_docs_title',
                        'Open GitHub documentation for participating and watching notifications',
                      )}
                      type="button"
                    >
                      {t('settings.inbox.learn_more', 'Learn more')}
                    </button>
                  </Stack>
                }
              />

              <SettingsToggle
                checked={detailedNotifications}
                label={t('settings.inbox.fetch_detailed', 'Fetch detailed notifications')}
                name="detailedNotifications"
                onChange={() => toggleSetting('detailedNotifications')}
                tooltip={
                  <Stack direction="vertical" gap="condensed">
                    <Text>
                      {t(
                        'settings.inbox.fetch_detailed_help',
                        'Enrich notifications with detailed user and state information. Metrics are controlled in Display.',
                      )}
                    </Text>
                    <Text className="text-gitify-caution">
                      {t(
                        'settings.inbox.fetch_detailed_caution',
                        'Users with a large number of unread notifications may experience rate limiting.',
                      )}
                    </Text>
                  </Stack>
                }
              />

              {detailedNotifications &&
                accounts.some(
                  (account) =>
                    account.forge === 'github' &&
                    !hasRecommendedScopes(account) &&
                    !hasAlternateScopes(account),
                ) && (
                  <Banner
                    data-testid="settings-scope-warning"
                    description={
                      <Stack direction="vertical" gap="condensed">
                        <Text>
                          {t(
                            'settings.inbox.scope_warning',
                            'One or more accounts are missing scopes required for notification enrichment. Notification details may be incomplete.',
                          )}
                        </Text>
                        <Button onClick={() => navigate('/accounts')} size="small">
                          {t('settings.inbox.review_account_scopes', 'Review account scopes')}
                        </Button>
                      </Stack>
                    }
                    title={t('settings.inbox.scope_warning_title', 'Missing notification scopes')}
                    variant="warning"
                  />
                )}

              <SettingsToggle
                caption={
                  !hasMarkAsDoneAccount
                    ? t(
                        'settings.inbox.mark_done_caption',
                        'Requires GitHub Cloud or GitHub Enterprise Server 3.13 or later.',
                      )
                    : undefined
                }
                checked={markAsDoneOnOpen}
                disabled={!hasMarkAsDoneAccount}
                label={t('settings.inbox.mark_done_open', 'Mark as done on open')}
                name="markAsDoneOnOpen"
                onChange={() => toggleSetting('markAsDoneOnOpen')}
                tooltip={t(
                  'settings.inbox.mark_done_help',
                  'Mark as done is supported by GitHub Cloud and GitHub Enterprise Server 3.13 or later.',
                )}
              />

              <SettingsToggle
                caption={
                  !hasMarkAsDoneAccount
                    ? t(
                        'settings.inbox.mark_done_caption',
                        'Requires GitHub Cloud or GitHub Enterprise Server 3.13 or later.',
                      )
                    : undefined
                }
                checked={markAsDoneOnUnsubscribe}
                disabled={!hasMarkAsDoneAccount}
                label={t('settings.inbox.mark_done_unsubscribe', 'Mark as done on unsubscribe')}
                name="markAsDoneOnUnsubscribe"
                onChange={() => toggleSetting('markAsDoneOnUnsubscribe')}
                tooltip={t(
                  'settings.inbox.mark_done_help',
                  'Mark as done is supported by GitHub Cloud and GitHub Enterprise Server 3.13 or later.',
                )}
              />
            </SettingsList>
          </>
        ) : (
          <Text className="text-xs text-gitify-icon-muted">
            {t(
              'settings.inbox.github_requires_account',
              'GitHub-specific options require a GitHub account.',
            )}
          </Text>
        )}
      </div>
    </fieldset>
  );
}
