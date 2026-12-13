import { act, renderHook } from '@testing-library/react';

import {
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
  mockGiteaAccount,
} from '../../__mocks__/account-mocks';

import { useAccountsStore } from '../../stores';

import type { Account, Hostname } from '../../types';

import { usePullRequestViewAccount } from './usePullRequestViewAccount';

// Exercise the real hook implementation (globally mocked in vitest.setup)
vi.unmock('./usePullRequestViewAccount');

const dataResidencyAccount: Account = {
  ...mockGitHubCloudAccount,
  hostname: 'acme.ghe.com' as Hostname,
  platform: 'GitHub Enterprise Cloud with Data Residency',
};

describe('renderer/hooks/pullRequests/usePullRequestViewAccount.ts', () => {
  it('defaults to the first supported account', () => {
    useAccountsStore.setState({
      accounts: [mockGitHubEnterpriseServerAccount, mockGitHubCloudAccount, mockGiteaAccount],
    });

    const { result } = renderHook(() => usePullRequestViewAccount());

    expect(result.current.accounts).toEqual([mockGitHubCloudAccount]);
    expect(result.current.selectedAccount).toBe(mockGitHubCloudAccount);
  });

  it('switches to another supported account', () => {
    useAccountsStore.setState({ accounts: [mockGitHubCloudAccount, dataResidencyAccount] });

    const { result } = renderHook(() => usePullRequestViewAccount());

    act(() => {
      result.current.selectAccount(dataResidencyAccount);
    });

    expect(result.current.selectedAccount).toBe(dataResidencyAccount);
  });

  it('falls back when the selected account is removed', () => {
    useAccountsStore.setState({ accounts: [mockGitHubCloudAccount, dataResidencyAccount] });

    const { result } = renderHook(() => usePullRequestViewAccount());

    act(() => {
      result.current.selectAccount(dataResidencyAccount);
    });
    expect(result.current.selectedAccount).toBe(dataResidencyAccount);

    act(() => {
      useAccountsStore.setState({ accounts: [mockGitHubCloudAccount] });
    });

    expect(result.current.selectedAccount).toBe(mockGitHubCloudAccount);
  });

  it('excludes accounts whose host does not support the views', () => {
    useAccountsStore.setState({
      accounts: [mockGitHubEnterpriseServerAccount, mockGiteaAccount],
    });

    const { result } = renderHook(() => usePullRequestViewAccount());

    expect(result.current.accounts).toEqual([]);
    expect(result.current.selectedAccount).toBeUndefined();
  });
});
