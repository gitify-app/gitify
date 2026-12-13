import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LegendList } from '@legendapp/list/react';

import { useSettingsStore } from '../../stores';

import type { PullRequestViewDefinition, PullRequestViewId } from '../../utils/forges/types';

import {
  buildPullRequestViewItems,
  getPullRequestViewItemKey,
  getPullRequestViewItemType,
  type PullRequestViewSectionInput,
} from '../../utils/pullRequests/listItems';
import { ViewLinkRow } from '../views/ViewLinkRow';
import { ViewRepositoryHeader } from '../views/ViewRepositoryHeader';
import { getPullRequestViewLabel, PULL_REQUEST_VIEW_PRESENTATION } from './presentation';
import { PullRequestViewGroupHeader } from './PullRequestViewGroupHeader';
import { PullRequestViewMore } from './PullRequestViewMore';
import { PullRequestViewRow } from './PullRequestViewRow';
import { PullRequestViewSectionHeader } from './PullRequestViewSectionHeader';
import { PullRequestViewStatus } from './PullRequestViewStatus';

export interface PullRequestViewListProps {
  definitions: readonly PullRequestViewDefinition[];
  sections: readonly PullRequestViewSectionInput[];
  collapsed: ReadonlySet<PullRequestViewId>;
  onToggle: (viewId: PullRequestViewId) => void;
  onRefresh: (viewId: PullRequestViewId) => void;
  onOpenSearch: (definition: PullRequestViewDefinition) => void;
  showGroupHeaders?: boolean;
}

export function PullRequestViewList({
  definitions,
  sections,
  collapsed,
  onToggle,
  onRefresh,
  onOpenSearch,
  showGroupHeaders = true,
}: Readonly<PullRequestViewListProps>) {
  const { t } = useTranslation();
  const groupBy = useSettingsStore((s) => s.groupBy);
  const [collapsedRepositories, setCollapsedRepositories] = useState<ReadonlySet<string>>(
    new Set(),
  );

  const toggleRepository = useCallback((repoKey: string) => {
    setCollapsedRepositories((current) => {
      const next = new Set(current);
      if (!next.delete(repoKey)) {
        next.add(repoKey);
      }
      return next;
    });
  }, []);

  const items = useMemo(
    () =>
      buildPullRequestViewItems({
        definitions,
        sections,
        collapsed,
        collapsedRepositories,
        groupBy,
        showGroupHeaders,
      }),
    [collapsed, collapsedRepositories, definitions, groupBy, sections, showGroupHeaders],
  );

  const labelFor = (definition: PullRequestViewDefinition) =>
    getPullRequestViewLabel(definition.id, t);

  if (items.length === 0) {
    return (
      <div className="grow min-h-0 overflow-y-auto px-4 py-6 text-sm text-gitify-fg-muted">
        {t('pull_requests.unsupported', 'No pull request views are available for this account.')}
      </div>
    );
  }

  return (
    <div className="grow min-h-0 overflow-hidden">
      <LegendList
        className="overflow-y-auto"
        data={items}
        estimatedItemSize={58}
        getItemType={getPullRequestViewItemType}
        keyExtractor={getPullRequestViewItemKey}
        renderItem={({ item }) => (
          <>
            {item.kind === 'group' && <PullRequestViewGroupHeader group={item.group} />}

            {item.kind === 'link' && (
              <ViewLinkRow
                icon={PULL_REQUEST_VIEW_PRESENTATION[item.definition.id].icon}
                label={getPullRequestViewLabel(item.definition.id, t)}
                onOpen={() => onOpenSearch(item.definition)}
                testId="pull-request-view-link"
              />
            )}

            {item.kind === 'section' && (
              <PullRequestViewSectionHeader
                count={item.count}
                definition={item.definition}
                isCollapsed={item.isCollapsed}
                isFetching={item.isFetching}
                onOpenSearch={() => onOpenSearch(item.definition)}
                onRefresh={() => onRefresh(item.definition.id)}
                onToggle={() => onToggle(item.definition.id)}
              />
            )}

            {item.kind === 'repository' && (
              <ViewRepositoryHeader
                count={item.count}
                isCollapsed={item.isCollapsed}
                onToggle={() => toggleRepository(item.repoKey)}
                repository={item.repository}
                repoName={item.repoName}
                testId="pull-request-view-repository-header"
              />
            )}

            {item.kind === 'row' && <PullRequestViewRow item={item.item} />}

            {item.kind === 'status' && (
              <PullRequestViewStatus
                error={item.error}
                onRetry={() => onRefresh(item.definition.id)}
                status={item.status}
                viewLabel={labelFor(item.definition)}
              />
            )}

            {item.kind === 'more' && (
              <PullRequestViewMore
                onOpenSearch={() => onOpenSearch(item.definition)}
                totalCount={item.totalCount}
                visibleCount={item.visibleCount}
              />
            )}
          </>
        )}
        style={{ height: '100%', overflowX: 'hidden' }}
      />
    </div>
  );
}
