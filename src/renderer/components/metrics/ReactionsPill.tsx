import { useTranslation } from 'react-i18next';

import { SmileyIcon } from '@primer/octicons-react';
import { IssueLabelToken, LabelGroup } from '@primer/react';

import { type GitifyReactionGroup, IconColor } from '../../types';

import { MetricPill } from './MetricPill';

export interface ReactionsPillProps {
  reactionsCount: number;
  reactionGroups: GitifyReactionGroup[];
}

const reactionEmojiMap: Record<string, string> = {
  THUMBS_UP: '👍',
  THUMBS_DOWN: '👎',
  LAUGH: '😆',
  HOORAY: '🎉',
  CONFUSED: '😕',
  ROCKET: '🚀',
  EYES: '👀',
  HEART: '❤️',
};

export function ReactionsPill({ reactionsCount, reactionGroups }: Readonly<ReactionsPillProps>) {
  const { t } = useTranslation();
  if (!reactionsCount) {
    return null;
  }

  const visibleReactionGroups = reactionGroups.filter(
    (rg) => !!rg.reactors && rg.reactors.totalCount > 0,
  );

  const reactionsContent = (
    <LabelGroup>
      {visibleReactionGroups.map((rg) => {
        const emoji = reactionEmojiMap[rg.content];
        const total = rg.reactors.totalCount;

        return (
          <IssueLabelToken
            fillColor="#24292e" // Same as sidebar color from tailwind config
            key={rg.content}
            size="small"
            text={`${emoji} ${total}`}
          />
        );
      })}
    </LabelGroup>
  );

  const reactions = visibleReactionGroups
    .map((rg) => `${reactionEmojiMap[rg.content]} ${rg.reactors.totalCount}`)
    .join(', ');
  const reactionsDescription =
    reactionsCount === 1
      ? t('metrics.reactions_one', '{{count}} reaction: {{reactions}}', {
          count: reactionsCount,
          reactions,
        })
      : t('metrics.reactions_other', '{{count}} reactions: {{reactions}}', {
          count: reactionsCount,
          reactions,
        });

  return (
    <MetricPill
      ariaLabel={reactionsDescription}
      color={IconColor.GRAY}
      contents={reactionsContent}
      icon={SmileyIcon}
      metric={reactionsCount}
    />
  );
}
