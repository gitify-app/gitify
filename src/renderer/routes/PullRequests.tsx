import { useCallback, useState } from 'react';
import { Navigate } from 'react-router';

import { usePullRequestViewAccount } from '../hooks/pullRequests/usePullRequestViewAccount';
import { usePullRequestViews } from '../hooks/pullRequests/usePullRequestViews';

import { Page } from '../components/layout/Page';
import { PullRequestViewAccountSwitcher } from '../components/pullRequests/PullRequestViewAccountSwitcher';
import { PullRequestViewList } from '../components/pullRequests/PullRequestViewList';

import type { PullRequestViewGroup, PullRequestViewId } from '../utils/forges/types';

import { openHostPullRequestSearch } from '../utils/system/links';

const EMPTY_COLLAPSED_VIEW_IDS: ReadonlySet<PullRequestViewId> = new Set();

interface PullRequestViewsPageProps {
  group: PullRequestViewGroup;
  testId: string;
}

function PullRequestViewsPage({ group, testId }: Readonly<PullRequestViewsPageProps>) {
  const { accounts, selectedAccount, selectAccount } = usePullRequestViewAccount();
  const [collapsed, setCollapsed] =
    useState<ReadonlySet<PullRequestViewId>>(EMPTY_COLLAPSED_VIEW_IDS);

  const { definitions, sections } = usePullRequestViews(selectedAccount, group);
  const groupDefinitions = definitions.filter((definition) => definition.group === group);
  const groupSections = sections.filter((section) => section.definition.group === group);

  const toggle = useCallback((viewId: PullRequestViewId) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(viewId)) {
        next.add(viewId);
      }
      return next;
    });
  }, []);

  const refresh = useCallback(
    (viewId: PullRequestViewId) => {
      const section = groupSections.find((candidate) => candidate.definition.id === viewId);
      if (section) {
        void section.refetch();
      }
    },
    [groupSections],
  );

  const openSearch = useCallback(
    (definition: { query: string; webPath?: string }) => {
      if (selectedAccount) {
        openHostPullRequestSearch(selectedAccount, definition);
      }
    },
    [selectedAccount],
  );

  if (!selectedAccount) {
    return <Navigate replace to="/" />;
  }

  return (
    <Page testId={testId}>
      {accounts.length > 1 && (
        <div className="px-4 pt-3 pb-1">
          <PullRequestViewAccountSwitcher
            accounts={accounts}
            onSelect={selectAccount}
            selectedAccount={selectedAccount}
          />
        </div>
      )}

      <PullRequestViewList
        collapsed={collapsed}
        definitions={groupDefinitions}
        onOpenSearch={openSearch}
        onRefresh={refresh}
        onToggle={toggle}
        sections={groupSections}
        showGroupHeaders={false}
      />
    </Page>
  );
}

export function InboxRoute() {
  return <PullRequestViewsPage group="inbox" testId="inbox" />;
}

export function PullRequestsRoute() {
  return <PullRequestViewsPage group="saved" testId="pull-requests" />;
}
