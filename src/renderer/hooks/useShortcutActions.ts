import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useQueryClient } from '@tanstack/react-query';

import { useAccountsStore, useSettingsStore } from '../stores';

import { getNavItem } from '../nav';
import { issueViewsKeys, pullRequestViewsKeys } from '../utils/api/queryKeys';
import { quitApp } from '../utils/system/comms';
import { openHostNotifications } from '../utils/system/links';
import { useNotifications } from './useNotifications';

type ShortcutName =
  | 'home'
  | 'myNotifications'
  | 'focusedMode'
  | 'inbox'
  | 'pullRequests'
  | 'issues'
  | 'filters'
  | 'refresh'
  | 'settings'
  | 'quit'
  | 'accounts';

type ShortcutConfig = {
  /** Shortcut key */
  key: string;
  /** If the shortcut key is enabled */
  isAllowed: boolean;
  /** Action the shortcut key should take */
  action: () => void;
};

type ShortcutConfigs = Record<ShortcutName, ShortcutConfig>;

/**
 * Centralized shortcut actions + enabled state + hotkeys.
 * Used by both the global shortcuts component and UI buttons to avoid duplication.
 */
export function useShortcutActions(): { shortcuts: ShortcutConfigs } {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const { refetchNotifications: fetchNotifications, status } = useNotifications();

  const isLoggedIn = useAccountsStore((s) => s.isLoggedIn());
  const hasPullRequestViews = useAccountsStore((s) => s.hasPullRequestViews());
  const hasIssueViews = useAccountsStore((s) => s.hasIssueViews());
  const primaryAccount = useAccountsStore((s) => s.primaryAccount());

  const participating = useSettingsStore((s) => s.participating);
  const updateSetting = useSettingsStore((s) => s.updateSetting);

  const isOnFiltersRoute = location.pathname.startsWith('/filters');
  const isOnSettingsRoute = location.pathname.startsWith('/settings');
  const isOnInboxRoute = location.pathname === '/inbox';
  const isOnPullRequestsRoute = location.pathname === '/pull-requests';
  const isOnIssuesRoute = location.pathname === '/issues';
  const isOnViewRoute = isOnInboxRoute || isOnPullRequestsRoute || isOnIssuesRoute;
  const isLoading = status === 'loading';

  const home = getNavItem('home');
  const inbox = getNavItem('inbox');
  const pullRequests = getNavItem('pullRequests');
  const issues = getNavItem('issues');
  const filters = getNavItem('filters');
  const settings = getNavItem('settings');

  const shortcuts: ShortcutConfigs = useMemo(() => {
    return {
      home: {
        key: home.shortcutKey,
        isAllowed: true,
        action: () => navigate(home.path, { replace: true }),
      },
      myNotifications: {
        key: 'n',
        isAllowed: isLoggedIn,
        action: () => primaryAccount && openHostNotifications(primaryAccount),
      },
      focusedMode: {
        key: 'w',
        isAllowed: isLoggedIn && !isLoading,
        action: () => updateSetting('participating', !participating),
      },
      filters: {
        key: filters.shortcutKey,
        isAllowed: isLoggedIn,
        action: () => {
          if (isOnFiltersRoute) {
            void navigate(home.path, { replace: true });
          } else {
            void navigate(filters.path);
          }
        },
      },
      inbox: {
        key: inbox.shortcutKey,
        isAllowed: isLoggedIn && hasPullRequestViews,
        action: () => navigate(inbox.path),
      },
      pullRequests: {
        key: pullRequests.shortcutKey,
        isAllowed: isLoggedIn && hasPullRequestViews,
        action: () => navigate(pullRequests.path),
      },
      issues: {
        key: issues.shortcutKey,
        isAllowed: isLoggedIn && hasIssueViews,
        action: () => navigate(issues.path),
      },
      refresh: {
        key: 'r',
        isAllowed: isOnViewRoute || !isLoading,
        action: () => {
          if (isOnInboxRoute || isOnPullRequestsRoute) {
            void queryClient.invalidateQueries({ queryKey: pullRequestViewsKeys.all });
            return;
          }

          if (isOnIssuesRoute) {
            void queryClient.invalidateQueries({ queryKey: issueViewsKeys.all });
            return;
          }

          if (isLoading) {
            return;
          }

          void navigate(home.path, { replace: true });
          void fetchNotifications();
        },
      },
      settings: {
        key: settings.shortcutKey,
        isAllowed: isLoggedIn,
        action: () => {
          if (isOnSettingsRoute) {
            void navigate(home.path, { replace: true });
            void fetchNotifications();
          } else {
            void navigate(settings.path);
          }
        },
      },
      accounts: {
        key: 'a',
        isAllowed: isLoggedIn && isOnSettingsRoute,
        action: () => navigate('/accounts'),
      },
      quit: {
        key: 'q',
        isAllowed: !isLoggedIn || isOnSettingsRoute,
        action: () => quitApp(),
      },
    };
    // oxlint-disable-next-line react/exhaustive-deps -- navigate is stable
  }, [
    participating,
    isLoggedIn,
    hasPullRequestViews,
    hasIssueViews,
    isLoading,
    isOnFiltersRoute,
    isOnInboxRoute,
    isOnIssuesRoute,
    isOnPullRequestsRoute,
    isOnSettingsRoute,
    isOnViewRoute,
    fetchNotifications,
    queryClient,
    updateSetting,
    primaryAccount,
  ]);

  return { shortcuts };
}
