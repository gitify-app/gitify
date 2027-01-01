import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { mockBitbucketAccount } from '../../../__mocks__/account-mocks';

import type { Hostname } from '../../../types';

import {
  clearCloudIdCache,
  fetchBitbucketAuthenticatedUser,
  listRawBitbucketNotifications,
  markBitbucketNotificationsAsRead,
  markBitbucketNotificationsAsUnread,
} from './client';
import {
  InfluentsNotificationCategory,
  InfluentsNotificationReadState,
} from './graphql/generated/graphql';

vi.mock('../../system/comms', () => ({
  decryptValue: vi.fn().mockResolvedValue({ token: 'decrypted-token' }),
}));

const makeRawNode = (registrationProduct: string) => ({
  groupId: 'g1',
  groupSize: 1,
  additionalActors: [],
  headNotification: {
    notificationId: 'n1',
    timestamp: '2024-01-01T00:00:00Z',
    readState: InfluentsNotificationReadState.Unread,
    category: InfluentsNotificationCategory.Direct,
    content: {
      type: 'pr:comment:added',
      message: 'Someone commented',
      url: 'https://bitbucket.org/org/repo/pull-requests/1',
      entity: {
        title: 'PR title',
        iconUrl: null,
        url: 'https://bitbucket.org/org/repo/pull-requests/1',
      },
      path: null,
      actor: { displayName: 'Bob', avatarURL: null },
    },
    analyticsAttributes: [{ key: 'registrationProduct', value: registrationProduct }],
  },
});

describe('listRawBitbucketNotifications', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('filters out non-Bitbucket notifications', async () => {
    const mockResponse = {
      data: {
        notifications: {
          unseenNotificationCount: 2,
          notificationFeed: {
            pageInfo: { hasNextPage: false },
            nodes: [makeRawNode('bitbucket'), makeRawNode('jira'), makeRawNode('confluence')],
          },
        },
      },
    };

    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    const result = await listRawBitbucketNotifications(mockBitbucketAccount);
    expect(result).toHaveLength(1);
    expect(
      result[0].headNotification.analyticsAttributes?.find((a) => a.key === 'registrationProduct')
        ?.value,
    ).toBe('bitbucket');
  });

  it('returns empty array when no notifications', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          notifications: {
            unseenNotificationCount: 0,
            notificationFeed: { pageInfo: { hasNextPage: false }, nodes: [] },
          },
        },
      }),
    } as Response);

    const result = await listRawBitbucketNotifications(mockBitbucketAccount);
    expect(result).toHaveLength(0);
  });

  it('throws on non-OK HTTP response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
    } as Response);

    await expect(listRawBitbucketNotifications(mockBitbucketAccount)).rejects.toThrow(
      'Atlassian API 401 Unauthorized',
    );
  });

  it('throws on GraphQL errors in response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        errors: [{ message: 'Unauthorized' }],
        data: null,
      }),
    } as Response);

    await expect(listRawBitbucketNotifications(mockBitbucketAccount)).rejects.toThrow(
      'Atlassian GraphQL errors',
    );
  });

  it('throws when account has no username', async () => {
    const accountWithoutUsername = { ...mockBitbucketAccount, username: undefined };
    await expect(listRawBitbucketNotifications(accountWithoutUsername)).rejects.toThrow(
      'Bitbucket account is missing username',
    );
  });
});

describe('Atlassian site routing', () => {
  beforeEach(() => {
    clearCloudIdCache();
  });

  const mockResponses = (...bodies: unknown[]) => {
    const fetchMock = vi.fn();
    for (const data of bodies) {
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ data }) } as Response);
    }
    vi.stubGlobal('fetch', fetchMock);
  };

  const requestVariables = (call: number) =>
    JSON.parse((vi.mocked(fetch).mock.calls[call][1] as RequestInit).body as string).variables;

  const emptyFeed = {
    notifications: {
      unseenNotificationCount: 0,
      notificationFeed: { pageInfo: { hasNextPage: false }, nodes: [] },
    },
  };

  const accountWithSite = (site: string) => ({ ...mockBitbucketAccount, site: site as Hostname });

  it('sends no routing when the account has no site', async () => {
    mockResponses(emptyFeed);

    await listRawBitbucketNotifications(mockBitbucketAccount);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(requestVariables(0)).not.toHaveProperty('collabContextRoutingAri');
  });

  it('routes the feed to the site and looks the site up only once', async () => {
    mockResponses(
      { tenantContexts: [{ cloudId: 'cloud-feed', hostName: 'feed.atlassian.net' }] },
      emptyFeed,
      emptyFeed,
    );
    const account = accountWithSite('feed.atlassian.net');

    await listRawBitbucketNotifications(account);
    await listRawBitbucketNotifications(account);

    expect(fetch).toHaveBeenCalledTimes(3);
    expect(requestVariables(0)).toEqual({ hostNames: ['feed.atlassian.net'] });
    for (const call of [1, 2]) {
      expect(requestVariables(call).collabContextRoutingAri).toBe(
        'ari:cloud:platform::site/cloud-feed',
      );
    }
  });

  it('shares one site lookup between concurrent requests', async () => {
    mockResponses(
      { tenantContexts: [{ cloudId: 'cloud-1', hostName: 'your-domain.atlassian.net' }] },
      emptyFeed,
      { notifications: {} },
    );
    const account = accountWithSite('your-domain.atlassian.net');

    await Promise.all([
      listRawBitbucketNotifications(account),
      markBitbucketNotificationsAsRead(account, ['n1']),
    ]);

    expect(fetch).toHaveBeenCalledTimes(3);
    for (const call of [1, 2]) {
      expect(requestVariables(call).collabContextRoutingAri).toBe(
        'ari:cloud:platform::site/cloud-1',
      );
    }
  });

  it('retries the site lookup after a failure', async () => {
    mockResponses(
      { tenantContexts: [] },
      { tenantContexts: [{ cloudId: 'cloud-1', hostName: 'your-domain.atlassian.net' }] },
      emptyFeed,
    );
    const account = accountWithSite('your-domain.atlassian.net');

    await expect(listRawBitbucketNotifications(account)).rejects.toThrow('was not found');
    await expect(listRawBitbucketNotifications(account)).resolves.toEqual([]);

    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('does not fail an account when another account on the same site fails its lookup', async () => {
    const revoked = {
      ...accountWithSite('your-domain.atlassian.net'),
      username: 'revoked@example.com',
    };
    const revokedAuth = `Basic ${btoa('revoked@example.com:decrypted-token')}`;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        if ((init.headers as Record<string, string>).Authorization === revokedAuth) {
          return { ok: false, status: 401, statusText: 'Unauthorized' } as Response;
        }
        const isLookup = 'hostNames' in JSON.parse(init.body as string).variables;
        const data = isLookup ? { tenantContexts: [{ cloudId: 'cloud-1' }] } : emptyFeed;
        return { ok: true, json: async () => ({ data }) } as Response;
      }),
    );

    const [revokedResult, validResult] = await Promise.allSettled([
      listRawBitbucketNotifications(revoked),
      listRawBitbucketNotifications(accountWithSite('your-domain.atlassian.net')),
    ]);

    expect(revokedResult.status).toBe('rejected');
    expect(validResult).toEqual({ status: 'fulfilled', value: [] });
  });

  it.each([
    ['read', markBitbucketNotificationsAsRead],
    ['unread', markBitbucketNotificationsAsUnread],
  ])('routes mark as %s to the site', async (state, mark) => {
    const site = `${state}.atlassian.net`;
    mockResponses(
      { tenantContexts: [{ cloudId: `cloud-${state}`, hostName: site }] },
      { notifications: {} },
    );

    await mark(accountWithSite(site), ['n1']);

    expect(requestVariables(1)).toEqual({
      notificationIDs: ['n1'],
      collabContextRoutingAri: `ari:cloud:platform::site/cloud-${state}`,
    });
  });

  it.each([
    ['null', null],
    ['an empty list', []],
    ['a null entry', [null]],
    ['no cloud ID', [{ cloudId: null, hostName: null }]],
  ])('rejects sign in when the site lookup returns %s', async (_, tenantContexts) => {
    mockResponses({ tenantContexts });

    await expect(
      fetchBitbucketAuthenticatedUser(accountWithSite('missing.atlassian.net')),
    ).rejects.toThrow('Atlassian site missing.atlassian.net was not found');
  });
});

describe('markBitbucketNotificationsAsRead', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('calls the MarkAsRead mutation and resolves', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          notifications: { markNotificationsByIdsAsRead: 'ok' },
        },
      }),
    } as Response);

    await expect(
      markBitbucketNotificationsAsRead(mockBitbucketAccount, ['n1', 'n2']),
    ).resolves.toBeUndefined();

    expect(fetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse((vi.mocked(fetch).mock.calls[0][1] as RequestInit).body as string);
    expect(body.variables.notificationIDs).toEqual(['n1', 'n2']);
  });

  it('throws on non-OK HTTP response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 403,
      statusText: 'Forbidden',
    } as Response);

    await expect(markBitbucketNotificationsAsRead(mockBitbucketAccount, ['n1'])).rejects.toThrow(
      'Atlassian API 403 Forbidden',
    );
  });
});

describe('markBitbucketNotificationsAsUnread', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('calls the MarkAsUnread mutation and resolves', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          notifications: { markNotificationsByIdsAsUnread: 'ok' },
        },
      }),
    } as Response);

    await expect(
      markBitbucketNotificationsAsUnread(mockBitbucketAccount, ['n1']),
    ).resolves.toBeUndefined();

    expect(fetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse((vi.mocked(fetch).mock.calls[0][1] as RequestInit).body as string);
    expect(body.variables.notificationIDs).toEqual(['n1']);
  });

  it('throws on non-OK HTTP response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    } as Response);

    await expect(markBitbucketNotificationsAsUnread(mockBitbucketAccount, ['n1'])).rejects.toThrow(
      'Atlassian API 500 Internal Server Error',
    );
  });
});

describe('fetchBitbucketAuthenticatedUser', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('returns the me query response on success', async () => {
    const mockResponse = {
      data: {
        me: {
          user: {
            accountId: 'atlas-001',
            name: 'Test User',
            picture: 'https://example.com/avatar.png',
          },
        },
      },
    };

    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    const result = await fetchBitbucketAuthenticatedUser(mockBitbucketAccount);

    expect(result.me?.user).toMatchObject({
      accountId: 'atlas-001',
      name: 'Test User',
      picture: 'https://example.com/avatar.png',
    });
  });

  it('throws on non-OK HTTP response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
    } as Response);

    await expect(fetchBitbucketAuthenticatedUser(mockBitbucketAccount)).rejects.toThrow(
      'Atlassian API 401 Unauthorized',
    );
  });

  it('throws when account has no username', async () => {
    const accountWithoutUsername = { ...mockBitbucketAccount, username: undefined };
    await expect(fetchBitbucketAuthenticatedUser(accountWithoutUsername)).rejects.toThrow(
      'Bitbucket account is missing username',
    );
  });
});
