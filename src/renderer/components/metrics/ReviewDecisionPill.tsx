import { useTranslation } from 'react-i18next';

import { CheckIcon, EyeIcon, XIcon } from '@primer/octicons-react';

import type { TFunction } from 'i18next';

import type { GitifyReviewDecision } from '../../types';
import { IconColor } from '../../types';

import { MetricPill } from './MetricPill';

export interface ReviewDecisionPillProps {
  reviewDecision?: GitifyReviewDecision;
}

const REVIEW_DECISION_DISPLAY = {
  APPROVED: {
    icon: CheckIcon,
    color: IconColor.GREEN,
    labelKey: 'pull_requests.review.approved',
    defaultLabel: 'Approved',
  },
  CHANGES_REQUESTED: {
    icon: XIcon,
    color: IconColor.RED,
    labelKey: 'pull_requests.review.changes_requested',
    defaultLabel: 'Changes requested',
  },
  REVIEW_REQUIRED: {
    icon: EyeIcon,
    color: IconColor.YELLOW,
    labelKey: 'pull_requests.review.required',
    defaultLabel: 'Review required',
  },
} as const;

function getReviewDecisionLabel(
  reviewDecision: NonNullable<ReviewDecisionPillProps['reviewDecision']>,
  t: TFunction,
): string {
  switch (reviewDecision) {
    case 'APPROVED':
      return t('pull_requests.review.approved', 'Approved');
    case 'CHANGES_REQUESTED':
      return t('pull_requests.review.changes_requested', 'Changes requested');
    case 'REVIEW_REQUIRED':
      return t('pull_requests.review.required', 'Review required');
    default:
      return reviewDecision;
  }
}

export function ReviewDecisionPill({ reviewDecision }: Readonly<ReviewDecisionPillProps>) {
  const { t } = useTranslation();

  if (!reviewDecision) {
    return null;
  }

  const display = REVIEW_DECISION_DISPLAY[reviewDecision];
  const label = getReviewDecisionLabel(reviewDecision, t);

  return (
    <MetricPill
      ariaLabel={label}
      color={display.color}
      contents={label}
      icon={display.icon}
      metric={label}
    />
  );
}
