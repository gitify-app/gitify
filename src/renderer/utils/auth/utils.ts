import type { Account, Link } from '../../types';
import type { AuthOperationOptions } from './types';

import { rendererLogError, rendererLogWarn, toError } from '../core/logger';
import { getAccountAdapter } from '../forges/registry';
import { assertAuthActive } from './lifecycle';
import { hasRequiredScopes } from './scopes';

export { getAccountUUID, isValidHostname, normalizeSite } from './identity';

/**
 * Refresh an account's user profile, version, and OAuth scopes from the API.
 *
 * Mutates the `account` object in-place and returns it.
 * Re-throws any error encountered so callers can handle auth failures.
 *
 * @param account - The account to refresh.
 * @param options - Optional cancellation/deadline for authentication preparation.
 * @returns The same account object with updated user, version, and scopes.
 * @throws If the API call fails.
 */
export async function refreshAccount(
  account: Account,
  options?: AuthOperationOptions,
): Promise<Account> {
  assertAuthActive(options);
  try {
    const refreshed = await getAccountAdapter(account).fetchAuthenticatedUser(options);
    assertAuthActive(options);

    account.user = {
      id: refreshed.user.id,
      login: refreshed.user.login,
      name: refreshed.user.name,
      avatar: refreshed.user.avatar as Link,
    };
    account.version = refreshed.version;
    account.scopes = refreshed.scopes ?? [];

    if (!hasRequiredScopes(account)) {
      rendererLogWarn(
        'refreshAccount',
        `account for user ${account.user.login} is missing required scopes`,
      );
    }
  } catch (err) {
    assertAuthActive(options);
    rendererLogError(
      'refreshAccount',
      `failed to refresh account for user ${account.user?.login ?? account.hostname}`,
      toError(err),
    );
    throw err;
  }

  return account;
}
