import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Stack } from '@primer/react';

import { cn } from 'cn';

import { HoverButton } from '../primitives/HoverButton';
import { HoverGroup } from '../primitives/HoverGroup';

import { type GitifyRepository, Size } from '../../types';

import { openRepository } from '../../utils/system/links';
import { getChevronIcon } from '../../utils/ui/icons';
import { AvatarWithFallback } from '../avatars/AvatarWithFallback';

export interface ViewRepositoryHeaderProps {
  repository: GitifyRepository;
  repoName: string;
  count: number;
  isCollapsed: boolean;
  onToggle: () => void;
  testId: string;
}

/**
 * Collapsible repository heading for the Inbox, Pull requests, and Issues
 * dashboards when the Group by setting is Repository.
 */
export function ViewRepositoryHeader({
  repository,
  repoName,
  count,
  isCollapsed,
  onToggle,
  testId,
}: Readonly<ViewRepositoryHeaderProps>) {
  const { t } = useTranslation();

  return (
    <Stack
      className={cn('group relative pr-1 py-0.5', 'bg-gitify-repository', 'min-h-0 min-w-0')}
      data-testid={testId}
      direction="horizontal"
      onClick={onToggle}
    >
      <Button
        alignContent="center"
        aria-label={`Open repository ${repoName}`}
        count={count}
        data-testid={`${testId}-open`}
        onClick={(event: MouseEvent<HTMLElement>) => {
          // Don't trigger onClick of parent element.
          event.stopPropagation();
          openRepository(repository);
        }}
        title={t('repository.open', 'Open repository ↗')}
        variant="invisible"
      >
        <AvatarWithFallback
          alt={repoName}
          name={repoName}
          size={Size.LARGE}
          src={repository.owner.avatarUrl}
          userType={repository.owner.type}
        />
      </Button>

      <HoverGroup bgColor="group-hover:bg-gitify-repository">
        <HoverButton
          action={onToggle}
          expanded={!isCollapsed}
          icon={getChevronIcon(isCollapsed ? 'right' : 'down')}
          label={
            isCollapsed
              ? t('repository.show_items', 'Show repository items')
              : t('repository.hide_items', 'Hide repository items')
          }
          testid={`${testId}-toggle`}
        />
      </HoverGroup>
    </Stack>
  );
}
