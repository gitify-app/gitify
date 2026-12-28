import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { Banner } from '@primer/react';

import { useNotifications } from '../hooks/useNotifications';
import { useAccountsStore, useFiltersStore, useSettingsStore } from '../stores';

import { AllRead } from '../components/AllRead';
import { Page } from '../components/layout/Page';
import { Loading } from '../components/Loading';
import { NotificationList } from '../components/notifications/NotificationList';
import { Oops } from '../components/Oops';

import { getAccountUUID } from '../utils/auth/utils';
import { getErrorDetails } from '../utils/core/errors';
import { hasNoAccountErrors, requiresSso } from '../utils/notifications/status';

export function NotificationsRoute() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const accounts = useAccountsStore((s) => s.accounts);
  const { notifications, status, globalError, hasNotifications } = useNotifications();

  const filteredAccounts = useFiltersStore((s) => s.accounts);
  const hideInboxSsoWarning = useSettingsStore((s) => s.hideInboxSsoWarning);
  const showAccountHeader = useSettingsStore((s) => s.showAccountHeader);
  const hasMultipleAccounts = useAccountsStore((s) => s.hasMultipleAccounts());

  const visibleNotifications = useMemo(
    () =>
      filteredAccounts.length === 0
        ? notifications
        : notifications.filter((n) => filteredAccounts.includes(getAccountUUID(n.account))),
    [notifications, filteredAccounts],
  );

  const noAccountErrors = useMemo(
    () => hasNoAccountErrors(visibleNotifications),
    [visibleNotifications],
  );

  if (status === 'offline') {
    return <Oops error={getErrorDetails('OFFLINE')} />;
  }

  if (status === 'loading' || status === 'paused') {
    return <Loading />;
  }

  const showSsoWarning =
    !hideInboxSsoWarning &&
    visibleNotifications.some((group) => accounts.some((account) => requiresSso(group, account)));
  const ssoWarning = showSsoWarning && (
    <Banner
      actionsLayout="inline"
      flush
      layout="compact"
      primaryAction={
        <Banner.PrimaryAction onClick={() => navigate('/accounts')}>
          {t('errors.manage_accounts', 'Manage Accounts')}
        </Banner.PrimaryAction>
      }
      title={t('accounts.sso_required', 'Authorize SSO to see all notifications')}
      variant="warning"
    />
  );

  if (status === 'error') {
    return (
      <>
        {ssoWarning}
        <Oops error={globalError ?? getErrorDetails('UNKNOWN')} fullHeight={!showSsoWarning} />
      </>
    );
  }

  if (!hasNotifications && noAccountErrors) {
    return (
      <>
        {ssoWarning}
        <AllRead fullHeight={!showSsoWarning} />
      </>
    );
  }

  return (
    <Page testId="notifications">
      {ssoWarning}
      <NotificationList
        accountNotifications={visibleNotifications}
        showAccountHeader={hasMultipleAccounts || showAccountHeader}
      />
    </Page>
  );
}
