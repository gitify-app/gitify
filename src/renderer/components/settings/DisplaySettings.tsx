import { Trans, useTranslation } from 'react-i18next';

import {
  CheckIcon,
  CommentIcon,
  GitCommitIcon,
  GitPullRequestIcon,
  IssueOpenedIcon,
  ListUnorderedIcon,
  MilestoneIcon,
  ReleaseIcon,
  SmileyIcon,
  TagIcon,
} from '@primer/octicons-react';
import { Stack, Text } from '@primer/react';

import { useSettingsStore } from '../../stores';

import { SectionHeading } from '../primitives/SectionHeading';

import { GroupBy, Size } from '../../types';

import { SettingsChoice } from './controls/SettingsChoice';
import { SettingsList } from './controls/SettingsList';
import { SettingsToggle } from './controls/SettingsToggle';

export function DisplaySettings() {
  const { t } = useTranslation();

  const toggleSetting = useSettingsStore((s) => s.toggleSetting);
  const updateSetting = useSettingsStore((s) => s.updateSetting);

  const groupBy = useSettingsStore((s) => s.groupBy);
  const showPills = useSettingsStore((s) => s.showPills);
  const showNumber = useSettingsStore((s) => s.showNumber);
  const wrapNotificationTitle = useSettingsStore((s) => s.wrapNotificationTitle);

  return (
    <fieldset>
      <SectionHeading as="legend" icon={ListUnorderedIcon}>
        {t('settings.display.title', 'Display')}
      </SectionHeading>

      <SettingsList>
        <SettingsChoice
          label={t('settings.display.group_by', 'Group by')}
          name="groupBy"
          onChange={(value) => updateSetting('groupBy', value as GroupBy)}
          options={[
            {
              label: t('settings.display.group_by_repository', 'Repository'),
              value: GroupBy.REPOSITORY,
            },
            { label: t('settings.display.group_by_date', 'Date'), value: GroupBy.DATE },
          ]}
          tooltip={
            <Stack direction="vertical" gap="condensed">
              <Text>
                {t(
                  'settings.display.group_by_help',
                  'Choose how notifications and the Inbox, Issues, and Pull requests views are displayed.',
                )}
              </Text>
              <Text>
                <Trans
                  i18nKey="settings.display.group_by_repository_help"
                  components={[<Text as="strong" key={0} />]}
                  defaults="<0>Repository</0> groups notifications and the Inbox, Issues, and Pull requests views by repository name."
                />
              </Text>
              <Text>
                <Trans
                  i18nKey="settings.display.group_by_date_help"
                  components={[<Text as="strong" key={0} />]}
                  defaults="<0>Date</0> shows notifications and the Inbox, Issues, and Pull requests views in chronological order."
                />
              </Text>
            </Stack>
          }
          value={groupBy}
        />

        <SettingsToggle
          checked={wrapNotificationTitle}
          label={t('settings.display.show_full_titles', 'Show full titles')}
          name="wrapNotificationTitle"
          onChange={() => toggleSetting('wrapNotificationTitle')}
          tooltip={t(
            'settings.display.show_full_titles_help',
            'Wrap long titles in notifications and the Inbox, Issues, and Pull requests views onto multiple lines instead of truncating them.',
          )}
        />

        <SettingsToggle
          checked={showNumber}
          label={t('settings.display.show_reference', 'Show reference')}
          name="showNumber"
          onChange={() => toggleSetting('showNumber')}
          tooltip={
            <Stack direction="vertical" gap="condensed">
              <Text>
                {t(
                  'settings.display.show_reference_help',
                  'Show the reference where available in notifications and the Inbox, Issues, and Pull requests views:',
                )}
              </Text>
              <div className="pl-2">
                <Stack direction="vertical" gap="none">
                  <Stack align="center" direction="horizontal" gap="condensed">
                    <CommentIcon size={Size.SMALL} />
                    <Text>{t('settings.display.reference_discussion', 'Discussion')}</Text>
                    <Text className="text-gitify-icon-muted">#123</Text>
                  </Stack>
                  <Stack align="center" direction="horizontal" gap="condensed">
                    <IssueOpenedIcon size={Size.SMALL} />
                    <Text>{t('settings.display.reference_issue', 'Issue')}</Text>
                    <Text className="text-gitify-icon-muted">#123</Text>
                  </Stack>
                  <Stack align="center" direction="horizontal" gap="condensed">
                    <GitPullRequestIcon size={Size.SMALL} />
                    <Text>{t('settings.display.reference_pull_request', 'Pull request')}</Text>
                    <Text className="text-gitify-icon-muted">#123</Text>
                  </Stack>
                  <Stack align="center" direction="horizontal" gap="condensed">
                    <GitCommitIcon size={Size.SMALL} />
                    <Text>{t('settings.display.reference_commit', 'Commit')}</Text>
                    <Text className="text-gitify-icon-muted">a1b2c3d</Text>
                  </Stack>
                  <Stack align="center" direction="horizontal" gap="condensed">
                    <ReleaseIcon size={Size.SMALL} />
                    <Text>{t('settings.display.reference_release', 'Release')}</Text>
                    <Text className="text-gitify-icon-muted">v1.2.3</Text>
                  </Stack>
                </Stack>
              </div>
            </Stack>
          }
        />

        <SettingsToggle
          checked={showPills}
          label={t('settings.display.show_metrics', 'Show metrics')}
          name="showPills"
          onChange={() => toggleSetting('showPills')}
          tooltip={
            <Stack direction="vertical" gap="condensed">
              <Text>
                {t(
                  'settings.display.show_metrics_help',
                  'Show metrics for notifications and the Inbox, Issues, and Pull requests views:',
                )}
              </Text>
              <div className="pl-2">
                <Stack direction="vertical" gap="none">
                  <Stack direction="horizontal" gap="condensed">
                    <IssueOpenedIcon size={Size.SMALL} />
                    {t('settings.notifications.pill_linked_issues', 'linked issues')}
                  </Stack>
                  <Stack direction="horizontal" gap="condensed">
                    <SmileyIcon size={Size.SMALL} />
                    {t('settings.notifications.pill_reactions', 'reactions')}
                  </Stack>
                  <Stack direction="horizontal" gap="condensed">
                    <CheckIcon size={Size.SMALL} />
                    {t('settings.notifications.pill_pr_reviews', 'pull request reviews')}
                  </Stack>
                  <Stack direction="horizontal" gap="condensed">
                    <CommentIcon size={Size.SMALL} />
                    {t('settings.notifications.pill_comments', 'comments')}
                  </Stack>
                  <Stack direction="horizontal" gap="condensed">
                    <TagIcon size={Size.SMALL} />
                    {t('settings.notifications.pill_labels', 'labels')}
                  </Stack>
                  <Stack direction="horizontal" gap="condensed">
                    <MilestoneIcon size={Size.SMALL} />
                    {t('settings.notifications.pill_milestones', 'milestones')}
                  </Stack>
                </Stack>
              </div>
            </Stack>
          }
        />
      </SettingsList>
    </fieldset>
  );
}
