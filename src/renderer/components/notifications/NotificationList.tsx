import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { LegendList, type LegendListRef } from '@legendapp/list/react';

import { useAccountsStore, useSettingsStore } from '../../stores';

import { type AccountNotifications, type GitifyNotification } from '../../types';

import { getAccountUUID } from '../../utils/auth/utils';
import {
  buildAccountItems,
  type BuildItemsContext,
  getItemKey,
  getItemType,
  type ListItem,
} from '../../utils/notifications/listItems';
import { AllRead } from '../AllRead';
import { Oops } from '../Oops';
import { AccountHeader } from './AccountHeader';
import { NotificationRow } from './NotificationRow';
import { RepositoryHeader, type RepositoryHeaderProps } from './RepositoryHeader';

interface RepositoryListHeaderProps extends RepositoryHeaderProps {
  listRef: RefObject<LegendListRef | null>;
  repoKey: string;
  sticky: boolean;
  index: number;
  items: ListItem[];
}

// Changing pinning replaces the virtualized header. Restore the same action
// after React commits the replacement, without pulling a scrolled-away row back.
function preserveHeaderFocus(header: HTMLDivElement | null) {
  if (!header) {
    return;
  }
  return () => {
    const active = document.activeElement;
    if (!active?.ariaLabel || !header.contains(active)) {
      return;
    }
    queueMicrotask(() => {
      const replacement = document.getElementById(header.id);
      if (!replacement || document.activeElement !== document.body) {
        return;
      }
      const { x, y, width, height } = replacement.getBoundingClientRect();
      if (replacement.contains(document.elementFromPoint(x + width / 2, y + height / 2))) {
        Array.from(replacement.querySelectorAll('button'))
          .find((button) => button.ariaLabel === active.ariaLabel)
          ?.focus({ preventScroll: true });
      }
    });
  };
}

function RepositoryListHeader({
  listRef,
  repoKey,
  sticky,
  index,
  items,
  onToggle,
  ...props
}: Readonly<RepositoryListHeaderProps>) {
  const rowCount = props.isCollapsed ? 0 : props.repoNotifications.length;
  const nextKey = items[index + 1 + rowCount]?.key;

  useEffect(() => {
    if (!sticky) {
      return;
    }

    const list = listRef.current;
    const state = list?.getState();
    const header = state?.elementAtIndex(index);
    if (!list || !state || !nextKey || !(header instanceof HTMLElement)) {
      return;
    }

    // LegendList pins to the entire list on web. A sticky box's end margin
    // limits its travel, so end it at the next repository or account instead.
    const updateBoundary = () => {
      const layout = list.getState();
      const end = layout.positionByKey(nextKey);
      if (end !== undefined) {
        header.style.marginBlockEnd = `${layout.contentLength - end}px`;
      }
    };
    updateBoundary();
    const unsubscribeSize = state.listen('totalSize', updateBoundary);
    const unsubscribePosition = state.listenToPosition(nextKey, updateBoundary);
    return () => {
      unsubscribeSize();
      unsubscribePosition();
      header.style.marginBlockEnd = '';
    };
  }, [index, listRef, nextKey, sticky]);

  const toggle = () => {
    const list = listRef.current;
    const layout = list?.getState();
    // Keep the focused toggle in view when the rows under a pinned header disappear.
    if (
      list &&
      layout &&
      !props.isCollapsed &&
      layout.activeStickyIndex === index &&
      layout.scroll > layout.positionAtIndex(index)
    ) {
      void list.scrollToIndex({ index, animated: false });
    }
    onToggle();
  };

  return (
    <div
      className={sticky ? 'gitify-repository-header bg-gitify-background' : undefined}
      id={`repository-header-${repoKey}`}
      ref={preserveHeaderFocus}
    >
      <RepositoryHeader {...props} onToggle={sticky ? toggle : onToggle} />
    </div>
  );
}

export interface NotificationListProps {
  accountNotifications: AccountNotifications[];
  showAccountHeader: boolean;
}

/**
 * Flattened so one virtualizer windows across group boundaries, and so collapse
 * and exit-animation state survives rows unmounting on scroll.
 */
export function NotificationList({
  accountNotifications,
  showAccountHeader,
}: Readonly<NotificationListProps>) {
  const groupBy = useSettingsStore((s) => s.groupBy);
  const stickyRepositoryHeaders = useSettingsStore((s) => s.stickyRepositoryHeaders);
  const listRef = useRef<LegendListRef>(null);
  const hasMultipleAccounts = useAccountsStore((s) => s.hasMultipleAccounts());

  const [animatingNotifications, setAnimatingNotifications] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [collapsedAccounts, setCollapsedAccounts] = useState<ReadonlySet<string>>(new Set());
  const [collapsedRepositories, setCollapsedRepositories] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [animatingRepositories, setAnimatingRepositories] = useState<
    ReadonlyMap<string, ReadonlySet<string>>
  >(new Map());

  const toggleCollapsedAccount = useCallback((accountUUID: string) => {
    setCollapsedAccounts((current) => {
      const next = new Set(current);

      if (!next.delete(accountUUID)) {
        next.add(accountUUID);
      }

      return next;
    });
  }, []);

  const toggleCollapsedRepository = useCallback((repoKey: string) => {
    setCollapsedRepositories((current) => {
      const next = new Set(current);

      if (!next.delete(repoKey)) {
        next.add(repoKey);
      }

      return next;
    });
  }, []);

  const setRepositoryAnimatingExit = useCallback(
    (repoKey: string, notifications: GitifyNotification[], animate: boolean) => {
      setAnimatingRepositories((current) => {
        const next = new Map(current);

        if (animate) {
          next.set(
            repoKey,
            new Set(
              notifications.map(
                (notification) => `${getAccountUUID(notification.account)}:${notification.id}`,
              ),
            ),
          );
        } else {
          next.delete(repoKey);
        }

        return next;
      });
    },
    [],
  );

  const setNotificationAnimatingExit = useCallback((key: string, animate: boolean) => {
    setAnimatingNotifications((current) => {
      const next = new Set(current);
      if (animate) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  }, []);

  const items = useMemo(() => {
    const context: BuildItemsContext = {
      showAccountHeader,
      hasMultipleAccounts,
      collapsedAccounts,
      collapsedRepositories,
      animatingNotifications,
      animatingRepositories,
      groupBy,
      stickyRepositoryHeaders,
    };

    return accountNotifications.flatMap((item) => buildAccountItems(item, context));
  }, [
    accountNotifications,
    animatingNotifications,
    animatingRepositories,
    collapsedAccounts,
    collapsedRepositories,
    groupBy,
    hasMultipleAccounts,
    showAccountHeader,
    stickyRepositoryHeaders,
  ]);

  const stickyHeaderIndices = useMemo(() => {
    const indices: number[] = [];
    if (!stickyRepositoryHeaders) {
      return indices;
    }

    items.forEach((item, index) => {
      if (item.kind === 'repository') {
        indices.push(index);
      }
    });
    return indices;
  }, [items, stickyRepositoryHeaders]);

  return (
    // LegendList gives sticky rows a z-index of 1000 or more. Isolate them so they
    // stay below Primer's portaled overlays, which mount at z-index 1.
    <div className="isolate grow min-h-0 overflow-hidden">
      <LegendList
        className="overflow-y-auto"
        data={items}
        estimatedItemSize={58}
        getItemType={getItemType}
        keyExtractor={getItemKey}
        recycleItems={false}
        ref={listRef}
        renderItem={({ item, index }) => (
          <>
            {item.kind === 'account' && (
              <AccountHeader
                account={item.account}
                error={item.error}
                isCollapsed={collapsedAccounts.has(getAccountUUID(item.account))}
                notificationCount={item.count}
                onToggle={() => toggleCollapsedAccount(getAccountUUID(item.account))}
              />
            )}

            {item.kind === 'error' && <Oops error={item.error} fullHeight={item.fullHeight} />}

            {item.kind === 'all-read' && <AllRead fullHeight={false} />}

            {item.kind === 'repository' && (
              <RepositoryListHeader
                index={index}
                isAnimatingExit={item.isAnimatingExit}
                isCollapsed={collapsedRepositories.has(item.repoKey)}
                items={items}
                listRef={listRef}
                onAnimateExit={(animate) =>
                  setRepositoryAnimatingExit(item.repoKey, item.notifications, animate)
                }
                onToggle={() => toggleCollapsedRepository(item.repoKey)}
                repoKey={item.repoKey}
                repoName={item.repoName}
                repoNotifications={item.notifications}
                sticky={stickyRepositoryHeaders}
              />
            )}

            {item.kind === 'notification' && (
              <NotificationRow
                isAnimatingExit={item.isAnimatingExit}
                onAnimateExit={(animate) =>
                  setNotificationAnimatingExit(
                    `${getAccountUUID(item.notification.account)}:${item.notification.id}`,
                    animate,
                  )
                }
                notification={item.notification}
              />
            )}
          </>
        )}
        stickyHeaderIndices={stickyHeaderIndices}
        style={{
          height: '100%',
          overflowX: 'hidden',
          scrollPaddingTop: stickyHeaderIndices.length ? 32 : 0,
        }}
      />
    </div>
  );
}
