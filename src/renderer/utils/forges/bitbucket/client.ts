import type { Account, Hostname } from '../../../types';
import {
  ATLASSIAN_GRAPHQL_URL,
  type AtlassianNotificationFragment,
  BITBUCKET_REGISTRATION_PRODUCT,
  MAX_NOTIFICATIONS,
} from './types';

import { decryptValue } from '../../system/comms';
import type {
  MarkAsReadMutation,
  MarkAsReadMutationVariables,
  MarkAsUnreadMutation,
  MarkAsUnreadMutationVariables,
  MeQuery,
  MeQueryVariables,
  MyNotificationsQuery,
  MyNotificationsQueryVariables,
  TenantContextsQuery,
  TenantContextsQueryVariables,
  TypedDocumentString,
} from './graphql/generated/graphql';
import {
  InfluentsNotificationReadState,
  MarkAsReadDocument,
  MarkAsUnreadDocument,
  MeDocument,
  MyNotificationsDocument,
  TenantContextsDocument,
} from './graphql/generated/graphql';

// Cloud IDs per Atlassian site hostname. A site keeps its cloud ID, so entries never expire.
const cloudIdCache = new Map<Hostname, string>();

async function buildAuthHeaders(account: Account): Promise<HeadersInit> {
  if (!account.username) {
    throw new Error(
      'Bitbucket account is missing username (Atlassian email). Cannot build auth headers.',
    );
  }
  const { token } = await decryptValue(account.token);
  const credentials = btoa(`${account.username}:${token}`);
  return {
    Accept: 'application/json',
    Authorization: `Basic ${credentials}`,
    'Cache-Control': 'no-cache',
    'Content-Type': 'application/json',
  };
}

async function performAtlassianRequest<TResult, TVariables>(
  account: Account,
  query: TypedDocumentString<TResult, TVariables>,
  variables?: TVariables,
): Promise<TResult> {
  const headers = await buildAuthHeaders(account);

  const response = await fetch(ATLASSIAN_GRAPHQL_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      query: query.toString(),
      variables: variables ?? {},
    }),
  });

  if (!response.ok) {
    throw new Error(`Atlassian API ${response.status} ${response.statusText}`);
  }

  const json = (await response.json()) as { data: TResult; errors?: unknown[] };

  if (json.errors?.length) {
    throw new Error(`Atlassian GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  return json.data;
}

/**
 * Build the routing variables that scope a notifications request to the account's site.
 *
 * Some Atlassian tenants return an empty feed, without an error, unless the
 * request names the site.
 *
 * @param account - The Bitbucket account making the request.
 * @returns The routing variables, or an empty object when the account has no site.
 * @throws When Atlassian does not know the site.
 */
async function getSiteRouting(account: Account): Promise<{ collabContextRoutingAri?: string }> {
  const { site } = account;
  if (!site) {
    return {};
  }

  let cloudId = cloudIdCache.get(site);
  if (!cloudId) {
    const data = await performAtlassianRequest<TenantContextsQuery, TenantContextsQueryVariables>(
      account,
      TenantContextsDocument,
      { hostNames: [site] },
    );
    cloudId = data.tenantContexts?.[0]?.cloudId ?? undefined;
    if (!cloudId) {
      throw new Error(`Atlassian site ${site} was not found`);
    }
    cloudIdCache.set(site, cloudId);
  }

  return { collabContextRoutingAri: `ari:cloud:platform::site/${cloudId}` };
}

export async function fetchBitbucketAuthenticatedUser(account: Account): Promise<MeQuery> {
  // Resolve the site up front so a mistyped one fails sign in, not every later poll.
  await getSiteRouting(account);

  return performAtlassianRequest<MeQuery, MeQueryVariables>(account, MeDocument);
}

export async function listRawBitbucketNotifications(
  account: Account,
  fetchOnlyUnread = true,
): Promise<AtlassianNotificationFragment[]> {
  const readState = fetchOnlyUnread ? InfluentsNotificationReadState.Unread : undefined;

  const data = await performAtlassianRequest<MyNotificationsQuery, MyNotificationsQueryVariables>(
    account,
    MyNotificationsDocument,
    {
      first: MAX_NOTIFICATIONS,
      flat: true,
      readState,
      ...(await getSiteRouting(account)),
    },
  );

  const nodes = data.notifications?.notificationFeed?.nodes ?? [];

  return nodes.filter((node) => {
    const registrationProduct = node.headNotification.analyticsAttributes
      ?.find((attr) => attr.key === 'registrationProduct')
      ?.value?.toLowerCase();
    return registrationProduct === BITBUCKET_REGISTRATION_PRODUCT;
  });
}

export async function markBitbucketNotificationsAsRead(
  account: Account,
  notificationIds: string[],
): Promise<void> {
  await performAtlassianRequest<MarkAsReadMutation, MarkAsReadMutationVariables>(
    account,
    MarkAsReadDocument,
    { notificationIDs: notificationIds, ...(await getSiteRouting(account)) },
  );
}

export async function markBitbucketNotificationsAsUnread(
  account: Account,
  notificationIds: string[],
): Promise<void> {
  await performAtlassianRequest<MarkAsUnreadMutation, MarkAsUnreadMutationVariables>(
    account,
    MarkAsUnreadDocument,
    { notificationIDs: notificationIds, ...(await getSiteRouting(account)) },
  );
}
