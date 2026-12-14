import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { setNotificationsOverrides } from '../__helpers__/hook-mocks';
import {
  mockBitbucketAccount,
  mockGitHubCliAccount,
  mockGitHubCloudAccount,
} from '../__mocks__/account-mocks';

import { Constants } from '../constants';

import { useAccountsStore } from '../stores';

import type { AccountNotifications, ClientID, Token } from '../types';
import type { AccountCreationOptions, DeviceFlowSession } from '../utils/auth/types';

import { notificationsKeys } from '../utils/api/queryKeys';
import { getAdapter } from '../utils/forges/registry';
import { useLogins } from './useLogins';

// Exercise the real hook implementation (globally mocked in vitest.setup)
vi.unmock('./useLogins');

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const renderLoginsHook = () => renderHook(() => useLogins(), { wrapper: createWrapper() });

describe('renderer/hooks/useLogins.ts', () => {
  const removeAccountNotificationsMock = vi.fn();
  let createAccountSpy: ReturnType<typeof vi.spyOn>;
  let removeAccountSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    removeAccountNotificationsMock.mockReset();
    setNotificationsOverrides({ removeAccountNotifications: removeAccountNotificationsMock });

    createAccountSpy = vi
      .spyOn(useAccountsStore.getState(), 'createAccount')
      .mockResolvedValue(undefined);
    createAccountSpy.mockClear();
    removeAccountSpy = vi.spyOn(useAccountsStore.getState(), 'removeAccount');
    removeAccountSpy.mockClear();
  });

  it('loginWithDeviceFlowStart delegates to the forge adapter', async () => {
    const adapter = getAdapter('github');
    const startSpy = vi.spyOn(adapter.deviceFlow!, 'start').mockImplementation(vi.fn());

    const { result } = renderLoginsHook();

    await act(async () => {
      void result.current.loginWithDeviceFlowStart('github');
    });

    expect(startSpy).toHaveBeenCalled();
  });

  it('clears old CLI notifications only after the replacement account is created', async () => {
    useAccountsStore.setState({ accounts: [mockGitHubCliAccount] });
    vi.spyOn(getAdapter('github').cliAuth!, 'resolveToken').mockResolvedValue('cli-token' as Token);
    createAccountSpy.mockImplementation(async () => {
      expect(removeAccountNotificationsMock).not.toHaveBeenCalled();
    });
    const { result } = renderLoginsHook();

    await act(async () => {
      await result.current.loginWithCli('github', Constants.GITHUB_HOSTNAME);
    });

    expect(createAccountSpy).toHaveBeenCalledWith('GitHub CLI', '', 'github.com', 'github');
    expect(removeAccountNotificationsMock).toHaveBeenCalledWith(mockGitHubCliAccount);
  });

  it('keeps old CLI notifications when replacement login fails', async () => {
    useAccountsStore.setState({ accounts: [mockGitHubCliAccount] });
    vi.spyOn(getAdapter('github').cliAuth!, 'resolveToken').mockResolvedValue('cli-token' as Token);
    createAccountSpy.mockRejectedValueOnce(new Error('CLI login failed'));
    const { result } = renderLoginsHook();

    await expect(result.current.loginWithCli('github', Constants.GITHUB_HOSTNAME)).rejects.toThrow(
      'CLI login failed',
    );

    expect(removeAccountNotificationsMock).not.toHaveBeenCalled();
    expect(useAccountsStore.getState().accounts).toEqual([mockGitHubCliAccount]);
  });

  it('loginWithDeviceFlowPoll delegates to the forge adapter', async () => {
    const adapter = getAdapter('github');
    const pollSpy = vi.spyOn(adapter.deviceFlow!, 'poll').mockImplementation(vi.fn());

    const { result } = renderLoginsHook();

    await act(async () => {
      void result.current.loginWithDeviceFlowPoll(
        'github',
        'session' as unknown as DeviceFlowSession,
      );
    });

    expect(pollSpy).toHaveBeenCalledWith('session', undefined);
  });

  it('forwards cancellation and custom inputs through the device-flow adapter', async () => {
    const adapter = getAdapter('github').deviceFlow!;
    const session = { hostname: Constants.GITHUB_HOSTNAME } as DeviceFlowSession;
    const start = vi.spyOn(adapter, 'start').mockResolvedValue(session);
    const poll = vi.spyOn(adapter, 'poll').mockResolvedValue(null);
    const options = { signal: new AbortController().signal };
    const clientId = 'custom-client' as ClientID;
    const { result } = renderLoginsHook();

    await result.current.loginWithDeviceFlowStart(
      'github',
      Constants.GITHUB_HOSTNAME,
      ['notifications'],
      clientId,
      options,
    );
    await result.current.loginWithDeviceFlowPoll('github', session, options);

    expect(start).toHaveBeenCalledWith(
      Constants.GITHUB_HOSTNAME,
      ['notifications'],
      clientId,
      options,
    );
    expect(poll).toHaveBeenCalledWith(session, options);
  });

  it('loginWithDeviceFlowComplete records the built-in Gitify OAuth App account', async () => {
    const { result } = renderLoginsHook();

    await act(async () => {
      await result.current.loginWithDeviceFlowComplete(
        'github',
        'token' as Token,
        Constants.GITHUB_HOSTNAME,
      );
    });

    expect(createAccountSpy).toHaveBeenCalledWith(
      'Gitify OAuth App',
      'token',
      'github.com',
      'github',
      undefined,
      undefined,
      expect.objectContaining({ onCommit: expect.any(Function) }),
    );
  });

  it('loginWithDeviceFlowComplete records a custom app client ID', async () => {
    const { result } = renderLoginsHook();

    await act(async () => {
      await result.current.loginWithDeviceFlowComplete(
        'github',
        'token' as Token,
        Constants.GITHUB_HOSTNAME,
        'CUSTOM_CLIENT_ID_123' as ClientID,
      );
    });

    expect(createAccountSpy).toHaveBeenCalledWith(
      'Custom OAuth App',
      'token',
      'github.com',
      'github',
      undefined,
      'CUSTOM_CLIENT_ID_123',
      expect.objectContaining({ onCommit: expect.any(Function) }),
    );
  });

  it('loginWithDeviceFlowStart throws when the forge does not support device flow', async () => {
    const { result } = renderLoginsHook();

    await expect(result.current.loginWithDeviceFlowStart('gitea')).rejects.toThrow(
      /Device flow is not supported for forge "gitea"/,
    );
  });

  it('only clears notifications at commit and does not await background refetch', async () => {
    const queryClient = new QueryClient();
    const key = [...notificationsKeys.all, 'auth-test'];
    const previous: AccountNotifications = {
      account: mockGitHubCloudAccount,
      notifications: [],
      error: null,
    };
    queryClient.setQueryData(key, [previous]);
    const prepare = Promise.withResolvers<void>();
    const refresh = Promise.withResolvers<void>();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries').mockReturnValue(refresh.promise);
    const onCommit = vi.fn();
    createAccountSpy.mockImplementation(async (...args: unknown[]) => {
      await prepare.promise;
      (args[6] as AccountCreationOptions).onCommit?.([mockGitHubCloudAccount]);
    });
    const { result } = renderHook(() => useLogins(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    });
    const login = result.current.loginWithDeviceFlowComplete(
      'github',
      'token' as Token,
      Constants.GITHUB_HOSTNAME,
      undefined,
      { onCommit },
    );
    expect(queryClient.getQueryData(key)).toEqual([previous]);
    prepare.resolve();
    await login;
    expect(onCommit).toHaveBeenCalledExactlyOnceWith([mockGitHubCloudAccount]);
    expect(queryClient.getQueryData(key)).toEqual([]);
    expect(invalidate).toHaveBeenCalledTimes(1);
    refresh.resolve();
    queryClient.clear();
  });

  it('preserves notifications when device-flow preparation is cancelled', async () => {
    createAccountSpy.mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'));
    const { result } = renderLoginsHook();
    const onCommit = vi.fn();
    await expect(
      result.current.loginWithDeviceFlowComplete(
        'github',
        'token' as Token,
        Constants.GITHUB_HOSTNAME,
        undefined,
        { onCommit },
      ),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(onCommit).not.toHaveBeenCalled();
    expect(removeAccountNotificationsMock).not.toHaveBeenCalled();
  });

  it('loginWithDeviceFlowPoll throws when the forge does not support device flow', async () => {
    const { result } = renderLoginsHook();

    await expect(
      result.current.loginWithDeviceFlowPoll('gitea', {} as DeviceFlowSession),
    ).rejects.toThrow(/Device flow is not supported for forge "gitea"/);
  });

  it('loginWithDeviceFlowComplete throws when the forge does not support device flow', async () => {
    const { result } = renderLoginsHook();

    await expect(
      result.current.loginWithDeviceFlowComplete(
        'gitea',
        'token' as Token,
        Constants.GITHUB_HOSTNAME,
      ),
    ).rejects.toThrow(/does not support device flow/);
  });

  it('logoutFromAccount calls removeAccountNotifications, removeAccount', async () => {
    useAccountsStore.setState({ accounts: [mockGitHubCloudAccount] });

    const { result } = renderLoginsHook();

    await act(async () => {
      result.current.logoutFromAccount(mockGitHubCloudAccount);
    });

    expect(removeAccountNotificationsMock).toHaveBeenCalledWith(mockGitHubCloudAccount);
    expect(removeAccountSpy).toHaveBeenCalledWith(mockGitHubCloudAccount);
  });

  it('loginWithPersonalAccessToken forwards username for Bitbucket accounts', async () => {
    vi.spyOn(getAdapter('bitbucket').accountOps, 'fetchAuthenticatedUser').mockResolvedValue({
      user: {
        id: mockBitbucketAccount.user!.id,
        login: mockBitbucketAccount.user!.login,
        name: mockBitbucketAccount.user!.name,
        avatar: mockBitbucketAccount.user!.avatar!,
      },
    });

    const { result } = renderLoginsHook();

    await act(async () => {
      await result.current.loginWithPersonalAccessToken({
        token: mockBitbucketAccount.token,
        hostname: mockBitbucketAccount.hostname,
        forge: 'bitbucket',
        username: 'user@example.com',
      });
    });

    expect(createAccountSpy).toHaveBeenCalledWith(
      'Personal Access Token',
      mockBitbucketAccount.token,
      mockBitbucketAccount.hostname,
      'bitbucket',
      'user@example.com',
    );
  });
});
