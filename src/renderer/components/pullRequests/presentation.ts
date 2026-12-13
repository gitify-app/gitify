import type { Icon } from '@primer/octicons-react';
import {
  AlertIcon,
  CheckCircleIcon,
  ClockIcon,
  CommentDiscussionIcon,
  EyeIcon,
  GitPullRequestDraftIcon,
  GitPullRequestIcon,
  PeopleIcon,
  PersonIcon,
} from '@primer/octicons-react';

import type { TFunction } from 'i18next';

import type { PullRequestViewGroup, PullRequestViewId } from '../../utils/forges/types';

export interface PullRequestViewPresentation {
  labelKey: string;
  icon: Icon;
}

export interface PullRequestViewGroupPresentation {
  headingKey: string;
}

export const PULL_REQUEST_VIEW_GROUP_PRESENTATION: Record<
  PullRequestViewGroup,
  PullRequestViewGroupPresentation
> = {
  inbox: { headingKey: 'pull_requests.groups.inbox' },
  saved: { headingKey: 'pull_requests.groups.saved' },
};

export const PULL_REQUEST_VIEW_PRESENTATION: Record<
  PullRequestViewId,
  PullRequestViewPresentation
> = {
  'needs-review': { labelKey: 'pull_requests.views.needs_review', icon: EyeIcon },
  'team-review': { labelKey: 'pull_requests.views.team_review', icon: PeopleIcon },
  drafts: { labelKey: 'pull_requests.views.drafts', icon: GitPullRequestDraftIcon },
  waiting: { labelKey: 'pull_requests.views.waiting', icon: ClockIcon },
  'needs-action': { labelKey: 'pull_requests.views.needs_action', icon: AlertIcon },
  ready: { labelKey: 'pull_requests.views.ready', icon: CheckCircleIcon },
  authored: { labelKey: 'pull_requests.views.authored', icon: GitPullRequestIcon },
  assigned: { labelKey: 'pull_requests.views.assigned', icon: PersonIcon },
  involves: { labelKey: 'pull_requests.views.involves', icon: CommentDiscussionIcon },
  'review-requests': { labelKey: 'pull_requests.views.review_requests', icon: EyeIcon },
  done: { labelKey: 'pull_requests.views.done', icon: CheckCircleIcon },
};

/**
 * Translate a view label through literal `t()` calls so the i18n extractor can
 * discover the keys even though the id is dynamic.
 */
export function getPullRequestViewLabel(id: PullRequestViewId, t: TFunction): string {
  switch (id) {
    case 'needs-review':
      return t('pull_requests.views.needs_review', 'Needs your review');
    case 'team-review':
      return t('pull_requests.views.team_review', "Needs your team's review");
    case 'drafts':
      return t('pull_requests.views.drafts', 'Your drafts');
    case 'waiting':
      return t('pull_requests.views.waiting', 'Waiting for review or checks');
    case 'needs-action':
      return t('pull_requests.views.needs_action', 'Needs action');
    case 'ready':
      return t('pull_requests.views.ready', 'Ready to merge');
    case 'authored':
      return t('pull_requests.views.authored', 'Authored by me');
    case 'assigned':
      return t('pull_requests.views.assigned', 'Assigned to me');
    case 'involves':
      return t('pull_requests.views.involves', 'Involves me');
    case 'review-requests':
      return t('pull_requests.views.review_requests', 'Review requests');
    case 'done':
      return t('pull_requests.views.done', 'Done');
    default:
      return id;
  }
}

export function getPullRequestViewGroupLabel(group: PullRequestViewGroup, t: TFunction): string {
  switch (group) {
    case 'inbox':
      return t('pull_requests.groups.inbox', 'Inbox');
    case 'saved':
      return t('pull_requests.groups.saved', 'Saved views');
    default:
      return group;
  }
}
