import { useCallback, useState } from 'react';
import { Navigate } from 'react-router';

import { useIssueViewAccount } from '../hooks/issues/useIssueViewAccount';
import { useIssueViews } from '../hooks/issues/useIssueViews';

import { IssueViewList } from '../components/issues/IssueViewList';
import { Page } from '../components/layout/Page';
import { PullRequestViewAccountSwitcher } from '../components/pullRequests/PullRequestViewAccountSwitcher';

import type { IssueViewId } from '../utils/forges/types';

import { openHostIssueSearch } from '../utils/system/links';

const EMPTY_COLLAPSED_VIEW_IDS: ReadonlySet<IssueViewId> = new Set();

export function IssuesRoute() {
  const { accounts, selectedAccount, selectAccount } = useIssueViewAccount();
  const [collapsed, setCollapsed] = useState<ReadonlySet<IssueViewId>>(EMPTY_COLLAPSED_VIEW_IDS);

  const { definitions, sections } = useIssueViews(selectedAccount);

  const toggle = useCallback((viewId: IssueViewId) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(viewId)) {
        next.add(viewId);
      }
      return next;
    });
  }, []);

  const refresh = useCallback(
    (viewId: IssueViewId) => {
      const section = sections.find((candidate) => candidate.definition.id === viewId);
      if (section) {
        void section.refetch();
      }
    },
    [sections],
  );

  const openSearch = useCallback(
    (definition: { query: string; webPath?: string }) => {
      if (selectedAccount) {
        openHostIssueSearch(selectedAccount, definition);
      }
    },
    [selectedAccount],
  );

  if (!selectedAccount) {
    return <Navigate replace to="/" />;
  }

  return (
    <Page testId="issues">
      {accounts.length > 1 && (
        <div className="px-4 pt-3 pb-1">
          <PullRequestViewAccountSwitcher
            accounts={accounts}
            onSelect={selectAccount}
            selectedAccount={selectedAccount}
          />
        </div>
      )}

      <IssueViewList
        collapsed={collapsed}
        definitions={definitions}
        onOpenSearch={openSearch}
        onRefresh={refresh}
        onToggle={toggle}
        sections={sections}
      />
    </Page>
  );
}
