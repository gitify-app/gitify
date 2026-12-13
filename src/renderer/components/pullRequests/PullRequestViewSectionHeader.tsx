import { useTranslation } from 'react-i18next';

import { LinkExternalIcon, SyncIcon } from '@primer/octicons-react';
import { CounterLabel, Spinner, Stack } from '@primer/react';

import { cn } from 'cn';

import { HoverButton } from '../primitives/HoverButton';
import { HoverGroup } from '../primitives/HoverGroup';

import { Size } from '../../types';
import type { PullRequestViewDefinition } from '../../utils/forges/types';

import { getChevronIcon } from '../../utils/ui/icons';
import { getPullRequestViewLabel, PULL_REQUEST_VIEW_PRESENTATION } from './presentation';

export interface PullRequestViewSectionHeaderProps {
  definition: PullRequestViewDefinition;
  count: number | undefined;
  isCollapsed: boolean;
  isFetching: boolean;
  onToggle: () => void;
  onRefresh: () => void;
  onOpenSearch: () => void;
}

export function PullRequestViewSectionHeader({
  definition,
  count,
  isCollapsed,
  isFetching,
  onToggle,
  onRefresh,
  onOpenSearch,
}: Readonly<PullRequestViewSectionHeaderProps>) {
  const { t } = useTranslation();
  const ViewIcon = PULL_REQUEST_VIEW_PRESENTATION[definition.id].icon;
  const label = getPullRequestViewLabel(definition.id, t);

  return (
    <Stack
      className={cn('group relative pr-1 py-0.5', 'bg-gitify-repository', 'min-h-0 min-w-0')}
      direction="horizontal"
    >
      <button
        aria-expanded={!isCollapsed}
        className="flex grow min-h-8 min-w-0 items-center gap-1 px-2 py-0.5 text-left"
        data-testid="pull-request-view-header-toggle"
        onClick={onToggle}
        type="button"
      >
        <ViewIcon className="shrink-0 text-gitify-icon-muted" size={Size.SMALL} />
        <span className="truncate text-xs font-semibold">{label}</span>
        {count !== undefined && <CounterLabel>{count}</CounterLabel>}
        {isFetching && <Spinner size="small" />}
      </button>

      <HoverGroup bgColor="group-hover:bg-gitify-repository">
        <HoverButton
          action={onRefresh}
          icon={SyncIcon}
          label={t('pull_requests.refresh_view', 'Refresh {{view}}', { view: label })}
          testid="pull-request-view-refresh"
        />

        <HoverButton
          action={onOpenSearch}
          icon={LinkExternalIcon}
          label={t('pull_requests.open_on_github', 'Open on GitHub')}
          testid="pull-request-view-open-search"
        />

        <HoverButton
          action={onToggle}
          expanded={!isCollapsed}
          icon={getChevronIcon(isCollapsed ? 'right' : 'down')}
          label={
            isCollapsed
              ? t('pull_requests.show_section', 'Show {{view}}', { view: label })
              : t('pull_requests.hide_section', 'Hide {{view}}', { view: label })
          }
          testid="pull-request-view-toggle"
        />
      </HoverGroup>
    </Stack>
  );
}
