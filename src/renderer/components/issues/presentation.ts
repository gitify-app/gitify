import type { Icon } from '@primer/octicons-react';
import {
  CheckCircleIcon,
  CommentDiscussionIcon,
  IssueOpenedIcon,
  MentionIcon,
  PersonIcon,
} from '@primer/octicons-react';

import type { IssueViewId } from '../../utils/forges/types';

export interface IssueViewPresentation {
  labelKey: string;
  defaultLabel: string;
  icon: Icon;
}

export const ISSUE_VIEW_PRESENTATION: Record<IssueViewId, IssueViewPresentation> = {
  assigned: {
    labelKey: 'issues.views.assigned',
    defaultLabel: 'Assigned to me',
    icon: PersonIcon,
  },
  created: {
    labelKey: 'issues.views.created',
    defaultLabel: 'Created by me',
    icon: IssueOpenedIcon,
  },
  mentioned: {
    labelKey: 'issues.views.mentioned',
    defaultLabel: 'Mentioned',
    icon: MentionIcon,
  },
  involves: {
    labelKey: 'issues.views.involves',
    defaultLabel: 'Involves me',
    icon: CommentDiscussionIcon,
  },
  done: {
    labelKey: 'issues.views.done',
    defaultLabel: 'Done',
    icon: CheckCircleIcon,
  },
};
