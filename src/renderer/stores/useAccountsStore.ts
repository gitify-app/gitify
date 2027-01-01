import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { GitHubCliIdentity } from '../../shared/events';

import { Constants } from '../constants';

import type { Account, ClientID, Forge, Hostname, Token } from '../types';
import type { AccountCreationOptions, AuthMethod } from '../utils/auth/types';
import type { AccountsState, AccountsStore } from './types';

import i18n from '../i18n';
import { isValidHostname, normalizeSite, sanitizeCliIdentity } from '../utils/auth/identity';
import { assertAuthActive } from '../utils/auth/lifecycle';
import { externallyManagedScopes, hasRequiredScopes } from '../utils/auth/scopes';
import { getAccountUUID, refreshAccount } from '../utils/auth/utils';
import { rendererLogError, rendererLogInfo, rendererLogWarn, toError } from '../utils/core/logger';
import { getAccountAdapter, getAdapter, isKnownForge } from '../utils/forges/registry';
import { decryptValue, encryptValue } from '../utils/system/comms';
import { DEFAULT_ACCOUNTS_STATE } from './defaults';

/**
 * Map a persisted auth-method label onto the current vocabulary.
 *
 * Accounts stored before the custom OAuth app flow moved to the device flow
 * carry the retired `GitHub App` / `OAuth App` labels; relabel them so their
 * existing tokens keep working without forcing a re-login.
 */
function migrateLegacyAuthMethod(method: string): AuthMethod {
  switch (method) {
    case 'GitHub App':
      return 'Gitify OAuth App';
    case 'OAuth App':
      return 'Custom OAuth App';
    default:
      return method as AuthMethod;
  }
}

/** Case-insensitive key for a CLI identity, or `undefined` when none is pinned. */
function cliIdentityKey(identity: GitHubCliIdentity | undefined): string | undefined {
  if (!identity) {
    return undefined;
  }

  return identity.kind === 'account' ? `account:${identity.login.toLowerCase()}` : 'environment';
}

/**
 * Whether a stored CLI account and an incoming CLI login represent the same
 * identity. Different `gh` logins are different users, but the same user can be
 * reachable through the environment credential and a stored login, so a shared
 * user id also counts as the same account.
 */
function sharesCliIdentity(existing: Account, incoming: Account): boolean {
  const existingKey = cliIdentityKey(existing.cliIdentity);
  const incomingKey = cliIdentityKey(incoming.cliIdentity);

  if (existingKey && incomingKey && existingKey === incomingKey) {
    return true;
  }

  return existing.user?.id !== undefined && existing.user.id === incoming.user?.id;
}

/**
 * Sanitise persisted accounts state. Persisted JSON is untrusted (XSS, malicious
 * extension, file-system tampering), so we project only the known fields,
 * coerce `forge` to a registered value, migrate retired auth-method labels, and
 * drop accounts with a structurally invalid hostname before the renderer ever
 * touches them.
 */
export function sanitizeAccounts(accounts: Account[]): Account[] {
  return accounts.flatMap((a) => {
    const forge = isKnownForge(a.forge) ? a.forge : 'github';
    if (!a.hostname || !getAdapter(forge).validateHostname(a.hostname)) {
      return [];
    }
    const site = typeof a.site === 'string' ? normalizeSite(a.site) : undefined;
    const sanitised: Account = {
      forge,
      method: migrateLegacyAuthMethod(a.method as string),
      platform: a.platform,
      version: a.version,
      hostname: a.hostname,
      token: a.token,
      clientId: a.clientId,
      username: a.username,
      site: site && isValidHostname(site) ? site : undefined,
      cliIdentity: sanitizeCliIdentity(a.cliIdentity),
      user: a.user,
      scopes: a.scopes,
    };
    return [sanitised];
  });
}

/**
 * Gitify Accounts store.
 *
 * Automatically persisted to local storage.
 * Tokens are encrypted via safeStorage before storage.
 */
const useAccountsStore = create<AccountsStore>()(
  persist(
    (set, get) => ({
      ...DEFAULT_ACCOUNTS_STATE,

      createAccount: async (
        method: AuthMethod,
        token: Token,
        hostname: Hostname,
        forge: Forge = 'github',
        username?: string,
        clientId?: ClientID,
        cliIdentity?: GitHubCliIdentity,
        options?: AccountCreationOptions,
      ) => {
        assertAuthActive(options);
        const encryptedToken = (await encryptValue(token)) as Token;
        assertAuthActive(options);

        let newAccount: Account = {
          forge,
          hostname: hostname,
          method: method,
          platform: getAdapter(forge).getPlatform(hostname),
          token: encryptedToken,
          clientId,
          username,
          site: options?.site && normalizeSite(options.site),
          cliIdentity,
          user: null, // Will be updated during the refresh call below
        };

        newAccount = await refreshAccount(newAccount, options);
        assertAuthActive(options);
        const adapter = getAdapter(forge);
        const isCliAccount = method === adapter.cliAuth?.authMethod;
        const managedScopes = isCliAccount ? externallyManagedScopes(newAccount) : undefined;
        if (managedScopes && !hasRequiredScopes(newAccount)) {
          throw new Error(
            i18n.t(
              'login.cli.missing_notification_scope',
              'This account needs notification access. Run `{{command}}` for this account, then retry.',
              { command: managedScopes.command },
            ),
          );
        }

        const newAccountUUID = getAccountUUID(newAccount);
        const accounts = get().accounts;
        const replacesAccount = (account: Account) => {
          if (isCliAccount) {
            return (
              account.forge === forge &&
              account.hostname === hostname &&
              account.method === method &&
              sharesCliIdentity(account, newAccount)
            );
          }
          if (adapter.getOrigin) {
            return (
              account.forge === forge &&
              adapter.getOrigin(account.hostname) === adapter.getOrigin(hostname) &&
              account.user?.id === newAccount.user?.id &&
              account.method === method
            );
          }
          return getAccountUUID(account) === newAccountUUID;
        };
        const existingAccountIndex = accounts.findIndex(replacesAccount);
        const existingAccount = accounts[existingAccountIndex];
        const replacedAccounts = accounts.filter(replacesAccount);

        // No await between this check and mutation: this is the commit boundary.
        assertAuthActive(options);
        if (existingAccount) {
          newAccount.hostname = existingAccount.hostname;
          // Drop any forge-specific HTTP client cache so the new token is used.
          for (const account of replacedAccounts) {
            getAccountAdapter(account).onAccountTokenChange?.();
          }

          // Replace the existing account (e.g. re-authentication with a new token)
          rendererLogInfo(
            'createAccount',
            `updating existing account for user ${newAccount.user?.login}`,
          );

          set({
            accounts: accounts.flatMap((account, index) => {
              if (!replacesAccount(account)) {
                return [account];
              }
              return index === existingAccountIndex ? [newAccount] : [];
            }),
          });
        } else {
          set({ accounts: [...accounts, newAccount] });
        }
        options?.onCommit?.(replacedAccounts);
      },

      refreshAccount: async (account: Account): Promise<Account> => {
        const refreshed = await refreshAccount(account);

        const { cliAuth } = getAdapter(refreshed.forge);
        if (refreshed.method === cliAuth?.authMethod && !refreshed.cliIdentity && refreshed.user) {
          try {
            refreshed.cliIdentity = await cliAuth.identify?.(
              refreshed.hostname,
              refreshed.user.login,
            );
          } catch (err) {
            // Leave the account on the legacy active-account path; its normal
            // authentication error surface still applies.
            rendererLogError(
              'refreshAccount',
              `failed to pin CLI identity for ${refreshed.hostname}`,
              toError(err),
            );
          }
        }

        const refreshedUUID = getAccountUUID(refreshed);

        // Persist the refreshed account details
        set((state) => ({
          accounts: state.accounts.map((a) =>
            getAccountUUID(a) === refreshedUUID ? refreshed : a,
          ),
        }));

        return refreshed;
      },

      removeAccount: (account) => {
        // Drop any forge-specific HTTP client state for the removed account.
        getAccountAdapter(account).onAccountTokenChange?.();

        const removedUUID = getAccountUUID(account);

        set((state) => ({
          accounts: state.accounts.filter((a) => getAccountUUID(a) !== removedUUID),
        }));
      },

      persistRotatedAccountTokens: async () => {
        const accounts = get().accounts;

        const rotatedAccounts = await Promise.all(
          accounts.map(async (account) => {
            try {
              const { reEncryptedToken } = await decryptValue(account.token);
              if (reEncryptedToken) {
                return { ...account, token: reEncryptedToken as Token };
              }
            } catch {
              // Tokens are expected to already be encrypted at rest; plaintext
              // tokens from pre-encryption releases are no longer migrated.
              // Leave the account unchanged (the user must re-authenticate).
              rendererLogWarn(
                'persistRotatedAccountTokens',
                `token for account ${account.user?.login ?? account.hostname} could not be decrypted; the account may need to be re-authenticated`,
              );
            }
            return account;
          }),
        );

        const tokensRotated = rotatedAccounts.some(
          (account, index) => account.token !== accounts[index]?.token,
        );

        if (tokensRotated) {
          set({ accounts: rotatedAccounts });
        }
      },

      isLoggedIn: () => {
        return get().accounts.length > 0;
      },

      hasMultipleAccounts: () => {
        return get().accounts.length > 1;
      },

      primaryAccount: () => {
        return get().accounts[0];
      },

      reset: () => {
        // Drop forge-specific HTTP client state (e.g. cached authenticated
        // Octokit clients) for every account being wiped.
        for (const account of get().accounts) {
          getAccountAdapter(account).onAccountTokenChange?.();
        }

        set({ ...DEFAULT_ACCOUNTS_STATE });
      },
    }),
    {
      name: Constants.STORAGE.ACCOUNTS,
      merge: (persisted, current) => {
        const persistedState = (persisted ?? {}) as Partial<AccountsState>;

        return {
          ...current,
          ...persistedState,
          accounts: sanitizeAccounts(persistedState.accounts ?? []),
        };
      },
    },
  ),
);

export default useAccountsStore;
