import { useTranslation } from 'react-i18next';

import { CommentIcon } from '@primer/octicons-react';

import { IconColor } from '../../types';

import { MetricPill } from './MetricPill';

export interface CommentsPillProps {
  commentCount: number;
}

export function CommentsPill({ commentCount }: Readonly<CommentsPillProps>) {
  const { t } = useTranslation();
  if (!commentCount) {
    return null;
  }

  const description =
    commentCount === 1
      ? t('metrics.comments_one', '{{count}} comment', { count: commentCount })
      : t('metrics.comments_other', '{{count}} comments', { count: commentCount });

  return (
    <MetricPill
      ariaLabel={description}
      color={IconColor.GRAY}
      contents={description}
      icon={CommentIcon}
      metric={commentCount}
    />
  );
}
