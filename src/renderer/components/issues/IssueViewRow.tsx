import type { KeyboardEvent, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import { IssueClosedIcon, IssueOpenedIcon, LinkExternalIcon } from '@primer/octicons-react';
import { RelativeTime, Stack, Text, Tooltip } from '@primer/react';

import { cn } from 'cn';
import type { TFunction } from 'i18next';

import { useSettingsStore } from '../../stores';

import { HoverButton } from '../primitives/HoverButton';
import { HoverGroup } from '../primitives/HoverGroup';

import type { GitifyIssueViewItem } from '../../types';
import { GroupBy, IconColor, Opacity, Size } from '../../types';

import { openExternalLink } from '../../utils/system/comms';
import { openRepository, openUserProfile } from '../../utils/system/links';
import { AvatarWithFallback } from '../avatars/AvatarWithFallback';
import { CommentsPill } from '../metrics/CommentsPill';
import { LabelsPill } from '../metrics/LabelsPill';
import { MetricPills } from '../metrics/MetricPills';
import { NotificationTitle } from '../notifications/NotificationTitle';

export interface IssueViewRowProps {
  item: GitifyIssueViewItem;
}

const STATE_DISPLAY = {
  OPEN: {
    icon: IssueOpenedIcon,
    color: IconColor.GREEN,
  },
  CLOSED: {
    icon: IssueClosedIcon,
    color: IconColor.PURPLE,
  },
} as const;

function getStateLabel(state: GitifyIssueViewItem['state'], t: TFunction): string {
  switch (state) {
    case 'OPEN':
      return t('issues.states.open', 'Open');
    case 'CLOSED':
      return t('issues.states.closed', 'Closed');
    default:
      return state;
  }
}

export function IssueViewRow({ item }: Readonly<IssueViewRowProps>) {
  const { t } = useTranslation();
  const showNumber = useSettingsStore((s) => s.showNumber);
  const showPills = useSettingsStore((s) => s.showPills);
  const groupBy = useSettingsStore((s) => s.groupBy);
  const wrapNotificationTitle = useSettingsStore((s) => s.wrapNotificationTitle);

  const stateDisplay = STATE_DISPLAY[item.state];
  const StateIcon = stateDisplay.icon;
  const stateLabel = getStateLabel(item.state, t);

  const open = () => openExternalLink(item.url);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  };

  const pills = showPills
    ? [
        item.commentCount ? <CommentsPill commentCount={item.commentCount} key="comments" /> : null,
        item.labels?.length ? (
          <LabelsPill key="labels" labelCount={item.labelCount} labels={item.labels} />
        ) : null,
      ].filter((pill) => pill !== null)
    : [];

  return (
    <div
      className={cn(
        'group relative border-b',
        'pl-2.75 pr-1 py-0.75',
        'text-gitify-font border-gitify-notification-border hover:bg-gitify-notification-hover focus-within:bg-gitify-notification-hover',
        'min-h-0 min-w-0',
      )}
      data-testid="issue-view-row"
    >
      <Stack align="center" className="gitify-row-content" direction="horizontal" gap="condensed">
        <Tooltip direction="e" text={stateLabel}>
          <button aria-label={stateLabel} type="button">
            <StateIcon className={stateDisplay.color} size={Size.LARGE} />
          </button>
        </Tooltip>

        <Stack
          className={cn(
            'cursor-pointer text-sm w-full min-w-0',
            !wrapNotificationTitle && 'truncate',
          )}
          direction="vertical"
          gap="none"
          onClick={open}
          onKeyDown={onKeyDown}
          role="button"
          tabIndex={0}
        >
          {groupBy !== GroupBy.REPOSITORY && (
            <div className="py-0.5">
              <Stack align="center" direction="horizontal" gap="condensed">
                <button
                  className="text-xs font-medium"
                  data-testid="issue-view-repository"
                  onClick={(event) => {
                    event.stopPropagation();
                    openRepository(item.repository);
                  }}
                  title={t('repository.open', 'Open repository ↗')}
                  type="button"
                >
                  <AvatarWithFallback
                    alt={item.repository.fullName}
                    name={item.repository.fullName}
                    size={Size.SMALL}
                    src={item.repository.owner.avatarUrl}
                    userType={item.repository.owner.type}
                  />
                </button>
              </Stack>
            </div>
          )}

          <Stack
            align="start"
            className={cn('mb-0.5', !wrapNotificationTitle && 'truncate')}
            data-testid="issue-view-row-content"
            direction="horizontal"
            gap="condensed"
            justify="space-between"
            title={item.title}
          >
            <NotificationTitle title={item.title} />

            <Text
              className={cn(
                'text-xxs ml-auto mr-2 group-hover:invisible group-focus-within:invisible',
                Opacity.READ,
                !showNumber && 'hidden',
              )}
              data-hidden={!showNumber || undefined}
            >
              #{item.number}
            </Text>
          </Stack>

          <IssueViewFooter item={item} pills={pills} />
        </Stack>
      </Stack>

      <HoverGroup bgColor="group-hover:bg-gitify-notification-hover" fullHeight>
        <HoverButton
          action={open}
          icon={LinkExternalIcon}
          label={t('issues.open_issue', 'Open issue on GitHub')}
          testid="issue-view-open"
        />
      </HoverGroup>
    </div>
  );
}

interface IssueViewFooterProps {
  item: GitifyIssueViewItem;
  pills: ReactElement[];
}

function IssueViewFooter({ item, pills }: Readonly<IssueViewFooterProps>) {
  const { t } = useTranslation();
  const author = item.author;

  return (
    <div className="pr-[3.5rem]">
      <Stack
        align="center"
        className={cn('text-xs', Opacity.MEDIUM)}
        direction="horizontal"
        gap="condensed"
        wrap="wrap"
      >
        {author ? (
          <button
            data-testid="issue-view-profile"
            onClick={(event) => {
              event.stopPropagation();
              openUserProfile(author);
            }}
            title={author.login}
            type="button"
          >
            <AvatarWithFallback
              alt={author.login}
              size={Size.SMALL}
              src={author.avatarUrl}
              userType={author.type}
            />
          </button>
        ) : (
          <Stack align="center" direction="horizontal" gap="condensed">
            <AvatarWithFallback size={Size.SMALL} userType="User" />
            <Text>{t('issues.unknown_author', 'Unknown author')}</Text>
          </Stack>
        )}

        <Stack direction="horizontal" gap="none">
          <RelativeTime datetime={item.updatedAt} />
        </Stack>

        {pills.length > 0 && <MetricPills pills={pills} />}
      </Stack>
    </div>
  );
}
