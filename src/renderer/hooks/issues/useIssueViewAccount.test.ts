import { act, renderHook } from '@testing-library/react';

import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
  mockGiteaAccount,
} from '../../__mocks__/account-mocks';

import { useAccountsStore } from '../../stores';

import type { Account, Hostname } from '../../types';

import { useIssueViewAccount } from './useIssueViewAccount';

vi.unmock('./useIssueViewAccount');

const dataResidencyAccount: Account = {
  ...mockGitHubCloudAccount,
  hostname: 'acme.ghe.com' as Hostname,
  platform: 'GitHub Enterprise Cloud with Data Residency',
};

describe('renderer/hooks/issues/useIssueViewAccount.ts', () => {
  it('defaults to the first supported account', () => {
    useAccountsStore.setState({
      accounts: [mockGitHubEnterpriseServerAccount, mockGitHubCloudAccount, mockGiteaAccount],
    });

    const { result } = renderHook(() => useIssueViewAccount());

    expect(result.current.accounts).toEqual([mockGitHubCloudAccount]);
    expect(result.current.selectedAccount).toBe(mockGitHubCloudAccount);
  });

  it('switches and falls back when the selected account is removed', () => {
    useAccountsStore.setState({ accounts: [mockGitHubCloudAccount, dataResidencyAccount] });

    const { result } = renderHook(() => useIssueViewAccount());

    act(() => {
      result.current.selectAccount(dataResidencyAccount);
    });
    expect(result.current.selectedAccount).toBe(dataResidencyAccount);

    act(() => {
      useAccountsStore.setState({ accounts: [mockGitHubCloudAccount] });
    });

    expect(result.current.selectedAccount).toBe(mockGitHubCloudAccount);
  });

  it('excludes accounts whose host does not support issue views', () => {
    useAccountsStore.setState({
      accounts: [mockGitHubEnterpriseServerAccount, mockGiteaAccount],
    });

    const { result } = renderHook(() => useIssueViewAccount());

    expect(result.current.accounts).toEqual([]);
    expect(result.current.selectedAccount).toBeUndefined();
  });
});
