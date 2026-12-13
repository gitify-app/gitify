import type { KeyboardEvent, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import {
  GitMergeIcon,
  GitPullRequestClosedIcon,
  GitPullRequestDraftIcon,
  GitPullRequestIcon,
  LinkExternalIcon,
} from '@primer/octicons-react';
import { RelativeTime, Stack, Text, Tooltip } from '@primer/react';

import { cn } from 'cn';
import type { TFunction } from 'i18next';

import { useSettingsStore } from '../../stores';

import { HoverButton } from '../primitives/HoverButton';
import { HoverGroup } from '../primitives/HoverGroup';

import type { GitifyPullRequestViewItem } from '../../types';
import { GroupBy, IconColor, Opacity, Size } from '../../types';

import { openExternalLink } from '../../utils/system/comms';
import { openRepository, openUserProfile } from '../../utils/system/links';
import { AvatarWithFallback } from '../avatars/AvatarWithFallback';
import { ChecksStatePill } from '../metrics/ChecksStatePill';
import { CommentsPill } from '../metrics/CommentsPill';
import { LabelsPill } from '../metrics/LabelsPill';
import { MetricPills } from '../metrics/MetricPills';
import { ReviewDecisionPill } from '../metrics/ReviewDecisionPill';
import { NotificationTitle } from '../notifications/NotificationTitle';

export interface PullRequestViewRowProps {
  item: GitifyPullRequestViewItem;
}

const STATE_DISPLAY = {
  OPEN: {
    icon: GitPullRequestIcon,
    color: IconColor.GREEN,
  },
  DRAFT: {
    icon: GitPullRequestDraftIcon,
    color: IconColor.GRAY,
  },
  MERGED: {
    icon: GitMergeIcon,
    color: IconColor.PURPLE,
  },
  CLOSED: {
    icon: GitPullRequestClosedIcon,
    color: IconColor.RED,
  },
} as const;

function getStateLabel(state: GitifyPullRequestViewItem['state'], t: TFunction): string {
  switch (state) {
    case 'OPEN':
      return t('pull_requests.states.open', 'Open');
    case 'DRAFT':
      return t('pull_requests.states.draft', 'Draft');
    case 'MERGED':
      return t('pull_requests.states.merged', 'Merged');
    case 'CLOSED':
      return t('pull_requests.states.closed', 'Closed');
    default:
      return state;
  }
}

export function PullRequestViewRow({ item }: Readonly<PullRequestViewRowProps>) {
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
        item.reviewDecision ? (
          <ReviewDecisionPill key="review-decision" reviewDecision={item.reviewDecision} />
        ) : null,
        item.checksState ? <ChecksStatePill checksState={item.checksState} key="checks" /> : null,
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
      data-testid="pull-request-view-row"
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
                  data-testid="pull-request-view-repository"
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
            data-testid="pull-request-view-row-content"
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

          <PullRequestViewFooter item={item} pills={pills} />
        </Stack>
      </Stack>

      <HoverGroup bgColor="group-hover:bg-gitify-notification-hover" fullHeight>
        <HoverButton
          action={open}
          icon={LinkExternalIcon}
          label={t('pull_requests.open_pull_request', 'Open pull request on GitHub')}
          testid="pull-request-view-open"
        />
      </HoverGroup>
    </div>
  );
}

interface PullRequestViewFooterProps {
  item: GitifyPullRequestViewItem;
  pills: ReactElement[];
}

function PullRequestViewFooter({ item, pills }: Readonly<PullRequestViewFooterProps>) {
  const { t } = useTranslation();
  const author = item.author;

  return (
    // Reserve the action rail's width so the footer never runs beneath it.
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
            data-testid="pull-request-view-profile"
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
            <Text>{t('pull_requests.unknown_author', 'Unknown author')}</Text>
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
