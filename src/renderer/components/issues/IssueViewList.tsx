import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LegendList } from '@legendapp/list/react';

import { useSettingsStore } from '../../stores';

import type { IssueViewDefinition, IssueViewId } from '../../utils/forges/types';

import {
  buildIssueViewItems,
  getIssueViewItemKey,
  getIssueViewItemType,
  type IssueViewSectionInput,
} from '../../utils/issueViews/listItems';
import { PullRequestViewMore } from '../pullRequests/PullRequestViewMore';
import { PullRequestViewStatus } from '../pullRequests/PullRequestViewStatus';
import { ViewLinkRow } from '../views/ViewLinkRow';
import { ViewRepositoryHeader } from '../views/ViewRepositoryHeader';
import { IssueViewRow } from './IssueViewRow';
import { IssueViewSectionHeader } from './IssueViewSectionHeader';
import { ISSUE_VIEW_PRESENTATION } from './presentation';

export interface IssueViewListProps {
  definitions: readonly IssueViewDefinition[];
  sections: readonly IssueViewSectionInput[];
  collapsed: ReadonlySet<IssueViewId>;
  onToggle: (viewId: IssueViewId) => void;
  onRefresh: (viewId: IssueViewId) => void;
  onOpenSearch: (definition: IssueViewDefinition) => void;
}

export function IssueViewList({
  definitions,
  sections,
  collapsed,
  onToggle,
  onRefresh,
  onOpenSearch,
}: Readonly<IssueViewListProps>) {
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
      buildIssueViewItems({
        definitions,
        sections,
        collapsed,
        collapsedRepositories,
        groupBy,
      }),
    [collapsed, collapsedRepositories, definitions, groupBy, sections],
  );

  const labelFor = (definition: IssueViewDefinition) =>
    t(
      ISSUE_VIEW_PRESENTATION[definition.id].labelKey,
      ISSUE_VIEW_PRESENTATION[definition.id].defaultLabel,
    );

  if (items.length === 0) {
    return (
      <div className="grow min-h-0 overflow-y-auto px-4 py-6 text-sm text-gitify-fg-muted">
        {t('issues.unsupported', 'No issue views are available for this account.')}
      </div>
    );
  }

  return (
    <div className="grow min-h-0 overflow-hidden">
      <LegendList
        className="overflow-y-auto"
        data={items}
        estimatedItemSize={58}
        getItemType={getIssueViewItemType}
        keyExtractor={getIssueViewItemKey}
        renderItem={({ item }) => (
          <>
            {item.kind === 'link' && (
              <ViewLinkRow
                icon={ISSUE_VIEW_PRESENTATION[item.definition.id].icon}
                label={labelFor(item.definition)}
                onOpen={() => onOpenSearch(item.definition)}
                testId="issue-view-link"
              />
            )}

            {item.kind === 'section' && (
              <IssueViewSectionHeader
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
                testId="issue-view-repository-header"
              />
            )}

            {item.kind === 'row' && <IssueViewRow item={item.item} />}

            {item.kind === 'status' && (
              <PullRequestViewStatus
                emptyMessage={t('issues.empty_view', 'No issues in {{view}}.', {
                  view: labelFor(item.definition),
                })}
                error={item.error}
                loadingMessage={t('issues.loading_view', 'Loading {{view}}…', {
                  view: labelFor(item.definition),
                })}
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
