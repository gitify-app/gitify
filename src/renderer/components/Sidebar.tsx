import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import {
  BellIcon,
  CrosshairsIcon,
  EyeIcon,
  FilterIcon,
  GearIcon,
  GitPullRequestIcon,
  InboxIcon,
  IssueOpenedIcon,
  SyncIcon,
  XCircleIcon,
} from '@primer/octicons-react';
import { IconButton, Stack } from '@primer/react';

import { useIsFetching } from '@tanstack/react-query';

import { APPLICATION } from '../../shared/constants';

import { useNotifications } from '../hooks/useNotifications';
import { useShortcutActions } from '../hooks/useShortcutActions';
import { useAccountsStore, useFiltersStore, useSettingsStore } from '../stores';

import { LogoIcon } from '../icons/LogoIcon';
import { getNavItem } from '../nav';
import { issueViewsKeys, pullRequestViewsKeys } from '../utils/api/queryKeys';

export function Sidebar() {
  const { t } = useTranslation();
  const location = useLocation();
  const { status, notificationCount, hasUnreadNotifications, isFetching } = useNotifications();

  const { shortcuts } = useShortcutActions();

  const isLoggedIn = useAccountsStore((s) => s.isLoggedIn());
  const hasPullRequestViews = useAccountsStore((s) => s.hasPullRequestViews());
  const hasIssueViews = useAccountsStore((s) => s.hasIssueViews());

  const hasFilters = useFiltersStore((s) => s.hasActiveFilters());

  const fetchReadNotifications = useSettingsStore((s) => s.fetchReadNotifications);
  const participating = useSettingsStore((s) => s.participating);

  const isLoading = status === 'loading';

  const isOnIssuesRoute = location.pathname === '/issues';
  const isOnViewRoute =
    location.pathname === '/inbox' || location.pathname === '/pull-requests' || isOnIssuesRoute;
  const viewFetchingCount = useIsFetching({
    queryKey: isOnIssuesRoute ? issueViewsKeys.all : pullRequestViewsKeys.all,
  });
  const isRefreshLoading = isOnViewRoute ? viewFetchingCount > 0 : isLoading || isFetching;

  const home = getNavItem('home');
  const inbox = getNavItem('inbox');
  const pullRequests = getNavItem('pullRequests');
  const issues = getNavItem('issues');
  const filters = getNavItem('filters');
  const settings = getNavItem('settings');

  // Literal t() keys keep the labels discoverable by the i18n extractor.
  const copy = {
    filters: {
      label: t('sidebar.filters', 'Filters'),
      description: t('sidebar.filter_notifications', 'Filter notifications'),
    },
    home: {
      description: t('sidebar.home', 'Home'),
    },
    settings: {
      label: t('sidebar.settings', 'Settings'),
      description: t('settings.title', 'Settings'),
    },
  };

  const isActive = (path: string, exact = false) =>
    exact
      ? location.pathname === path
      : location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <Stack
      className="gitify-sidebar fixed w-sidebar h-full bg-gitify-sidebar [&_svg]:text-white"
      direction="vertical"
      justify="space-between"
    >
      <Stack
        align="center"
        className="w-full"
        direction="vertical"
        gap="condensed"
        padding="condensed"
      >
        <IconButton
          aria-current={isActive(home.path, home.exact) ? 'page' : undefined}
          aria-label={APPLICATION.NAME}
          description={copy.home.description}
          icon={<LogoIcon />}
          keybindingHint={shortcuts.home.key}
          onClick={() => shortcuts.home.action()}
          size="small"
          tooltipDirection="e"
          variant="invisible"
        />

        {isLoggedIn && (
          <>
            <IconButton
              aria-label={t('sidebar.notifications', 'Notifications')}
              description={
                fetchReadNotifications
                  ? t('sidebar.notifications_count', '{{count}} notifications ↗', {
                      count: notificationCount,
                    })
                  : t('sidebar.unread_notifications_count', '{{count}} unread notifications ↗', {
                      count: notificationCount,
                    })
              }
              icon={BellIcon}
              keybindingHint={shortcuts.myNotifications.key}
              onClick={() => shortcuts.myNotifications.action()}
              size="small"
              tooltipDirection="e"
              variant={hasUnreadNotifications ? 'primary' : 'invisible'}
            />

            <IconButton
              aria-label={t('sidebar.focused_mode', 'Toggle focused mode')}
              description={
                participating
                  ? t('sidebar.focused', 'Focused (participating only)')
                  : t('sidebar.participating_watching', 'Participating and watching')
              }
              icon={participating ? CrosshairsIcon : EyeIcon}
              keybindingHint={shortcuts.focusedMode.key}
              onClick={() => shortcuts.focusedMode.action()}
              size="small"
              tooltipDirection="e"
              variant={participating ? 'primary' : 'invisible'}
            />

            <IconButton
              aria-current={isActive(filters.path) ? 'page' : undefined}
              aria-label={copy.filters.label}
              description={copy.filters.description}
              icon={FilterIcon}
              keybindingHint={shortcuts.filters.key}
              onClick={() => shortcuts.filters.action()}
              size="small"
              tooltipDirection="e"
              variant={hasFilters ? 'primary' : 'invisible'}
            />

            <div
              aria-hidden="true"
              className="my-1 h-px w-5 bg-white/25"
              data-testid="sidebar-views-divider"
            />

            {hasPullRequestViews && (
              <IconButton
                aria-current={isActive(inbox.path) ? 'page' : undefined}
                aria-label={t('sidebar.inbox', 'Inbox')}
                description={t('sidebar.inbox', 'Inbox')}
                icon={InboxIcon}
                keybindingHint={shortcuts.inbox.key}
                onClick={() => shortcuts.inbox.action()}
                size="small"
                tooltipDirection="e"
                variant="invisible"
              />
            )}

            {hasIssueViews && (
              <IconButton
                aria-current={isActive(issues.path) ? 'page' : undefined}
                aria-label={t('sidebar.issues', 'Issues')}
                description={t('sidebar.issues', 'Issues')}
                icon={IssueOpenedIcon}
                keybindingHint={shortcuts.issues.key}
                onClick={() => shortcuts.issues.action()}
                size="small"
                tooltipDirection="e"
                variant="invisible"
              />
            )}

            {hasPullRequestViews && (
              <IconButton
                aria-current={isActive(pullRequests.path) ? 'page' : undefined}
                aria-label={t('sidebar.pull_requests', 'Pull requests')}
                description={t('sidebar.pull_requests', 'Pull requests')}
                icon={GitPullRequestIcon}
                keybindingHint={shortcuts.pullRequests.key}
                onClick={() => shortcuts.pullRequests.action()}
                size="small"
                tooltipDirection="e"
                variant="invisible"
              />
            )}
          </>
        )}
      </Stack>

      <Stack
        align="center"
        className="w-full"
        direction="vertical"
        gap="condensed"
        padding="condensed"
      >
        {isLoggedIn && (
          <>
            <IconButton
              aria-label={t('sidebar.refresh', 'Refresh')}
              description={
                isOnViewRoute
                  ? t('sidebar.refresh_view', 'Refresh current view')
                  : t('sidebar.refresh_notifications', 'Refresh notifications')
              }
              loading={isRefreshLoading}
              disabled={isRefreshLoading}
              icon={SyncIcon}
              keybindingHint={shortcuts.refresh.key}
              onClick={() => shortcuts.refresh.action()}
              size="small"
              tooltipDirection="e"
              variant="invisible"
            />

            <IconButton
              aria-current={isActive(settings.path) ? 'page' : undefined}
              aria-label={copy.settings.label}
              description={copy.settings.description}
              icon={GearIcon}
              keybindingHint={shortcuts.settings.key}
              onClick={() => shortcuts.settings.action()}
              size="small"
              tooltipDirection="e"
              variant="invisible"
            />
          </>
        )}

        {!isLoggedIn && (
          <IconButton
            aria-label={t('settings.footer.quit', 'Quit {{appName}}', {
              appName: APPLICATION.NAME,
            })}
            icon={XCircleIcon}
            keybindingHint={shortcuts.quit.key}
            onClick={() => shortcuts.quit.action()}
            size="small"
            tooltipDirection="e"
            variant="invisible"
          />
        )}
      </Stack>
    </Stack>
  );
}
