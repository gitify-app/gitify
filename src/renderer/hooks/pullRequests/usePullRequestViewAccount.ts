import { useCallback, useMemo, useState } from 'react';

import { useAccountsStore } from '../../stores';

import type { Account, AccountUUID } from '../../types';

import { getAccountUUID } from '../../utils/auth/utils';
import { getAccountAdapter } from '../../utils/forges/registry';

export interface PullRequestViewAccountState {
  /** Accounts whose host supports the pull request view searches. */
  accounts: Account[];
  /** The selected account, or the first supported account when none is selected. */
  selectedAccount: Account | undefined;
  selectAccount: (account: Account) => void;
}

/**
 * Resolve the account scope for the pull request views dashboard.
 *
 * The selected account is session-local and falls back to the first supported
 * account, so removing the selected account does not leave the dashboard
 * pointing at a stale account.
 */
export function usePullRequestViewAccount(): PullRequestViewAccountState {
  const accounts = useAccountsStore((state) => state.accounts);
  const [selectedUUID, setSelectedUUID] = useState<AccountUUID | null>(null);

  const supportedAccounts = useMemo(
    () => accounts.filter((account) => getAccountAdapter(account).pullRequestViews !== undefined),
    [accounts],
  );

  const selectedAccount = useMemo(
    () =>
      supportedAccounts.find((account) => getAccountUUID(account) === selectedUUID) ??
      supportedAccounts[0],
    [selectedUUID, supportedAccounts],
  );

  const selectAccount = useCallback((account: Account) => {
    setSelectedUUID(getAccountUUID(account));
  }, []);

  return {
    accounts: supportedAccounts,
    selectedAccount,
    selectAccount,
  };
}
