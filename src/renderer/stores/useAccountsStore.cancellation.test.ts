import { mockGitHubCloudAccount, mockGitifyOAuthAppAccount } from '../__mocks__/account-mocks';

import type { Token } from '../types';

import { AuthTimeoutError } from '../utils/auth/lifecycle';
import { getAdapter } from '../utils/forges/registry';
import useAccountsStore from './useAccountsStore';

const profile = { id: 123, login: 'auth-user', name: 'Auth User', avatar_url: '' };
const profileResponse = () =>
  Response.json(profile, { headers: { 'x-oauth-scopes': 'notifications,read:user,repo' } });

describe('account preparation cancellation', () => {
  beforeEach(() => {
    useAccountsStore.setState({ accounts: [mockGitHubCloudAccount] });
    vi.mocked(fetch).mockResolvedValue(profileResponse());
  });

  describe.each(['cancel', 'timeout'] as const)('%s before commit', (ending) => {
    it.each(['encryption', 'version', 'decryption', 'profile'] as const)(
      'does not commit after cancellation during %s',
      async (stage) => {
        const entered = Promise.withResolvers<void>();
        const gate = Promise.withResolvers<void>();
        const wait = () => {
          entered.resolve();
          return gate.promise;
        };
        switch (stage) {
          case 'encryption':
            vi.mocked(window.gitify.encryptValue).mockImplementationOnce(async () => {
              await wait();
              return 'encrypted';
            });
            break;
          case 'version':
            vi.mocked(window.gitify.app.version).mockImplementationOnce(async () => {
              await wait();
              return 'test';
            });
            break;
          case 'decryption':
            vi.mocked(window.gitify.decryptValue).mockImplementationOnce(async () => {
              await wait();
              return { token: 'test-token' };
            });
            break;
          default:
            vi.mocked(fetch).mockImplementationOnce(async () => {
              await wait();
              return profileResponse();
            });
        }
        const controller = new AbortController();
        const deadline = Date.now() + 1000;
        const onCommit = vi.fn();
        const tokenChange = vi.spyOn(getAdapter('github').accountOps, 'onAccountTokenChange');
        const result = useAccountsStore
          .getState()
          .createAccount(
            'Gitify OAuth App',
            'test-token' as Token,
            mockGitHubCloudAccount.hostname,
            'github',
            undefined,
            undefined,
            undefined,
            { signal: controller.signal, deadline, onCommit },
          );
        const outcome = result.catch((error: unknown) => error);
        await entered.promise;
        if (ending === 'cancel') {
          controller.abort();
        } else {
          vi.spyOn(Date, 'now').mockReturnValue(deadline);
        }
        gate.resolve();
        expect(await outcome).toMatchObject({
          name: ending === 'cancel' ? 'AbortError' : 'AuthTimeoutError',
        });
        expect(useAccountsStore.getState().accounts).toEqual([mockGitHubCloudAccount]);
        expect(onCommit).not.toHaveBeenCalled();
        expect(tokenChange).not.toHaveBeenCalled();
        expect(fetch).toHaveBeenCalledTimes(stage === 'profile' ? 1 : 0);
      },
    );
  });

  it('checks the completion deadline after profile retrieval even before the watchdog runs', async () => {
    const entered = Promise.withResolvers<void>();
    const gate = Promise.withResolvers<Response>();
    vi.mocked(fetch).mockImplementationOnce(() => {
      entered.resolve();
      return gate.promise;
    });
    const deadline = Date.now() + 1000;
    const onCommit = vi.fn();
    const result = useAccountsStore
      .getState()
      .createAccount(
        'Gitify OAuth App',
        'test-token' as Token,
        mockGitHubCloudAccount.hostname,
        'github',
        undefined,
        undefined,
        undefined,
        { deadline, onCommit },
      );
    const outcome = result.catch((error: unknown) => error);
    await entered.promise;
    vi.spyOn(Date, 'now').mockReturnValue(deadline);
    gate.resolve(profileResponse());
    expect(await outcome).toBeInstanceOf(AuthTimeoutError);
    expect(useAccountsStore.getState().accounts).toEqual([mockGitHubCloudAccount]);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('forwards the signal through registry and adapter to the authenticated GET and commits once', async () => {
    const controller = new AbortController();
    const onCommit = vi.fn(() => controller.abort());
    await useAccountsStore
      .getState()
      .createAccount(
        'Gitify OAuth App',
        'test-token' as Token,
        mockGitHubCloudAccount.hostname,
        'github',
        undefined,
        undefined,
        undefined,
        { signal: controller.signal, onCommit },
      );
    expect(vi.mocked(fetch).mock.calls[0][1]?.signal).toBe(controller.signal);
    expect(onCommit).toHaveBeenCalledExactlyOnceWith([]);
    expect(useAccountsStore.getState().accounts).toHaveLength(2);
    expect(useAccountsStore.getState().accounts[1].user?.login).toBe('auth-user');
  });

  it('preserves the existing token and client cache when re-authentication is cancelled', async () => {
    const original = {
      ...mockGitifyOAuthAppAccount,
      user: { ...mockGitifyOAuthAppAccount.user!, id: '123' },
    };
    useAccountsStore.setState({ accounts: [original] });
    const pending = Promise.withResolvers<Response>();
    const entered = Promise.withResolvers<void>();
    vi.mocked(fetch).mockImplementationOnce(() => {
      entered.resolve();
      return pending.promise;
    });
    const tokenChange = vi.spyOn(getAdapter('github').accountOps, 'onAccountTokenChange');
    const controller = new AbortController();
    const result = useAccountsStore
      .getState()
      .createAccount(
        'Gitify OAuth App',
        'replacement' as Token,
        original.hostname,
        'github',
        undefined,
        undefined,
        undefined,
        { signal: controller.signal },
      )
      .catch((error: unknown) => error);
    await entered.promise;
    controller.abort();
    pending.resolve(profileResponse());
    expect(await result).toMatchObject({ name: 'AbortError' });
    expect(useAccountsStore.getState().accounts).toEqual([original]);
    expect(tokenChange).not.toHaveBeenCalled();
  });
});
