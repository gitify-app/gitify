vi.mock('@octokit/oauth-methods', async () => {
  const actual =
    await vi.importActual<typeof import('@octokit/oauth-methods')>('@octokit/oauth-methods');
  return {
    ...actual,
    createDeviceCode: vi.fn(),
    exchangeDeviceCode: vi.fn(),
  };
});

import { AgentIcon, CopilotIcon, KeyIcon, PersonIcon } from '@primer/octicons-react';

import { createDeviceCode } from '@octokit/oauth-methods';

import type { MockedFunction } from 'vite-plus/test';

import {
  mockGitHubCliAccount,
  mockGitHubCloudAccount,
  mockGitHubEnterpriseServerAccount,
} from '../../../__mocks__/account-mocks';
import { mockPartialGitifyNotification } from '../../../__mocks__/notifications-mocks';

import type { ClientID, GitifyNotificationUser, Hostname, Link, Token } from '../../../types';

import { githubAdapter } from './adapter';
import * as client from './client';
import * as octokit from './octokit';

describe('renderer/utils/forges/github/adapter.ts', () => {
  const createDeviceCodeMock = createDeviceCode as unknown as MockedFunction<
    typeof createDeviceCode
  >;

  describe('static fields', () => {
    it('identifies as github', () => {
      expect(githubAdapter.id).toBe('github');
      expect(githubAdapter.displayName).toBe('GitHub');
    });

    it('exposes the device-flow / PAT / CLI / OAuth login methods', () => {
      const ids = githubAdapter.loginMethods.map((m) => m.testId);
      expect(ids).toEqual([
        'login-github',
        'login-pat',
        'login-github-cli',
        'login-custom-oauth-app',
      ]);
    });

    it('defaults the PAT hostname to github.com', () => {
      expect(githubAdapter.defaultHostname).toBe('github.com');
    });

    it('exposes identity-aware CLI support', () => {
      expect(githubAdapter.cliAuth).toMatchObject({ authMethod: 'GitHub CLI' });
      expect(githubAdapter.cliAuth?.listAccounts).toBeTypeOf('function');
      expect(githubAdapter.cliAuth?.resolveToken).toBeTypeOf('function');
      expect(githubAdapter.cliAuth?.identify).toBeTypeOf('function');
    });

    it('validates a 40-character token', () => {
      expect(githubAdapter.validateToken('a'.repeat(40) as Token)).toBe(true);
      expect(githubAdapter.validateToken('short' as Token)).toBe(false);
    });

    it('builds the PAT settings URL via getNewTokenURL', () => {
      const url = githubAdapter.getPersonalAccessTokenSettingsUrl('github.com' as Hostname);
      expect(url).toContain('https://github.com/settings/tokens/new');
    });

    it('routes getAccountSettingsUrl through the auth-method helper', () => {
      expect(githubAdapter.accountOps.getAccountSettingsUrl(mockGitHubCloudAccount)).toBe(
        'https://github.com/settings/tokens',
      );
    });

    it('builds the issues, pull requests and notifications shortcut URLs', () => {
      expect(githubAdapter.accountOps.getIssuesUrl(mockGitHubCloudAccount)).toBe(
        'https://github.com/issues',
      );
      expect(githubAdapter.accountOps.getPullRequestsUrl(mockGitHubCloudAccount)).toBe(
        'https://github.com/pulls',
      );
      expect(githubAdapter.accountOps.getNotificationsUrl(mockGitHubCloudAccount)).toBe(
        'https://github.com/notifications',
      );
    });

    it('exposes pull request views on cloud hosts but not GitHub Enterprise Server', () => {
      const support = githubAdapter.accountOps.pullRequestViews;

      expect(support).toBeDefined();
      expect(support!.supports(mockGitHubCloudAccount)).toBe(true);
      expect(support!.supports(mockGitHubEnterpriseServerAccount)).toBe(false);
      expect(support!.definitions(mockGitHubCloudAccount)).toHaveLength(11);
    });

    it('exposes issue views on cloud hosts but not GitHub Enterprise Server', () => {
      const support = githubAdapter.accountOps.issueViews;

      expect(support).toBeDefined();
      expect(support!.supports(mockGitHubCloudAccount)).toBe(true);
      expect(support!.supports(mockGitHubEnterpriseServerAccount)).toBe(false);
      expect(support!.definitions(mockGitHubCloudAccount)).toHaveLength(5);
    });

    it('maps each auth method to its icon', () => {
      expect(githubAdapter.getAuthMethodIcon('Gitify OAuth App')).toBe(PersonIcon);
      expect(githubAdapter.getAuthMethodIcon('Custom OAuth App')).toBe(PersonIcon);
      expect(githubAdapter.getAuthMethodIcon('Personal Access Token')).toBe(KeyIcon);
    });

    it('forwards a custom client ID through the device-flow start', async () => {
      createDeviceCodeMock.mockResolvedValueOnce({
        data: {
          device_code: 'device-code',
          user_code: 'user-code',
          verification_uri: 'https://github.example.com/login/device',
          expires_in: 600,
          interval: 5,
        },
      } as unknown as Awaited<ReturnType<typeof createDeviceCode>>);

      const session = await githubAdapter.deviceFlow!.start(
        'github.example.com' as Hostname,
        undefined,
        'CUSTOM_CLIENT_ID_123' as ClientID,
      );

      expect(createDeviceCodeMock).toHaveBeenCalledWith({
        clientType: 'oauth-app',
        clientId: 'CUSTOM_CLIENT_ID_123',
        scopes: expect.anything(),
        request: expect.any(Function),
      });
      expect(session.clientId).toBe('CUSTOM_CLIENT_ID_123');
    });

    it('wires the device-flow and custom-OAuth-app methods so the context can dispatch via the adapter', () => {
      expect(githubAdapter.deviceFlow?.authMethod).toBe('Gitify OAuth App');
      expect(githubAdapter.deviceFlow?.start).toBeDefined();
      expect(githubAdapter.deviceFlow?.poll).toBeDefined();
      expect(githubAdapter.deviceFlow?.describeStartError).toBeDefined();
      expect(githubAdapter.deviceFlow?.getRevokeAccessUrl).toBeDefined();
      expect(githubAdapter.customOAuthApp?.authMethod).toBe('Custom OAuth App');
      expect(githubAdapter.customOAuthApp?.validateClientId).toBeDefined();
      expect(githubAdapter.customOAuthApp?.getNewOAuthAppUrl).toBeDefined();
    });
  });

  describe('formatNotificationUser', () => {
    const user: GitifyNotificationUser = {
      login: 'notification-author_gitify',
      name: 'Notification Author',
      avatarUrl: '' as Link,
      htmlUrl: 'https://github.com/notification-author_gitify' as Link,
      type: 'EnterpriseUserAccount',
    };

    it('uses a trimmed profile name for an enterprise managed user', () => {
      expect(
        githubAdapter.accountOps.formatNotificationUser(mockGitHubCloudAccount, {
          ...user,
          name: '  Notification Author  ',
        }),
      ).toBe('Notification Author (notification-author_gitify)');
    });

    it.each([null, undefined, '', '   '])(
      'falls back to the formatted login when the EMU name is %s',
      (name) => {
        expect(
          githubAdapter.accountOps.formatNotificationUser(mockGitHubCloudAccount, {
            ...user,
            name,
          }),
        ).toBe('notification-author_gitify');
      },
    );

    it('keeps the formatted login for a regular user with a profile name', () => {
      expect(
        githubAdapter.accountOps.formatNotificationUser(mockGitHubCloudAccount, {
          ...user,
          login: 'notification-author',
          type: 'User',
        }),
      ).toBe('notification-author');
    });

    it('uses the profile name for a managed actor returned as User', () => {
      const managedAccount = {
        ...mockGitHubCloudAccount,
        user: { ...mockGitHubCloudAccount.user!, login: 'octocat_gitify' },
      };

      expect(
        githubAdapter.accountOps.formatNotificationUser(managedAccount, { ...user, type: 'User' }),
      ).toBe('Notification Author (notification-author_gitify)');
    });
  });

  describe('fetchAuthenticatedUser', () => {
    it('normalises the GitHub REST response into the shared shape', async () => {
      vi.spyOn(client, 'fetchAuthenticatedUserDetails').mockResolvedValue({
        data: {
          id: 42,
          login: 'octocat',
          name: 'The Octocat',
          avatar_url: 'https://github.com/octocat.png',
        },
        headers: {
          'x-oauth-scopes': 'notifications, read:user',
          'x-github-enterprise-version': '3.13.0',
        },
      } as unknown as Awaited<ReturnType<typeof client.fetchAuthenticatedUserDetails>>);

      const result = await githubAdapter.accountOps.fetchAuthenticatedUser(mockGitHubCloudAccount);

      expect(result).toEqual({
        user: {
          id: '42',
          login: 'octocat',
          name: 'The Octocat',
          avatar: 'https://github.com/octocat.png',
        },
        version: '3.13.0',
        scopes: ['notifications', 'read:user'],
      });
    });

    it('returns version "latest" when the enterprise version header is absent', async () => {
      vi.spyOn(client, 'fetchAuthenticatedUserDetails').mockResolvedValue({
        data: { id: 1, login: 'octocat', name: null, avatar_url: '' },
        headers: {},
      } as unknown as Awaited<ReturnType<typeof client.fetchAuthenticatedUserDetails>>);

      const result = await githubAdapter.accountOps.fetchAuthenticatedUser(mockGitHubCloudAccount);

      expect(result.version).toBe('latest');
      expect(result.scopes).toBeUndefined();
    });
  });

  describe('listNotifications', () => {
    it('lists notifications and transforms them to GitifyNotification', async () => {
      vi.spyOn(client, 'listNotificationsForAuthenticatedUser').mockResolvedValue([
        {
          id: '1',
          unread: true,
          updated_at: '2024-01-01T00:00:00Z',
          reason: 'subscribed',
          subject: {
            title: 'Issue',
            type: 'Issue',
            url: 'https://api.github.com/x',
            latest_comment_url: null,
          },
          repository: {
            name: 'r',
            full_name: 'o/r',
            html_url: 'https://github.com/o/r',
            owner: {
              login: 'o',
              avatar_url: 'https://github.com/o.png',
              type: 'User',
            },
          },
        },
      ] as unknown as Awaited<ReturnType<typeof client.listNotificationsForAuthenticatedUser>>);

      const result = await githubAdapter.accountOps.listNotifications(mockGitHubCloudAccount);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('1');
      expect(result[0].subject.type).toBe('Issue');
      expect(result[0].repository.fullName).toBe('o/r');
    });
  });

  describe('thread mutation methods', () => {
    it('markThreadAsRead delegates to the GitHub client', async () => {
      const spy = vi.spyOn(client, 'markNotificationThreadAsRead').mockResolvedValue(undefined);

      await githubAdapter.accountOps.markThreadAsRead(mockGitHubCloudAccount, '7');

      expect(spy).toHaveBeenCalledWith(mockGitHubCloudAccount, '7');
    });

    it('markThreadAsDone delegates to the GitHub client', async () => {
      const spy = vi.spyOn(client, 'markNotificationThreadAsDone').mockResolvedValue(undefined);

      await githubAdapter.accountOps.markThreadAsDone(mockGitHubCloudAccount, '8');

      expect(spy).toHaveBeenCalledWith(mockGitHubCloudAccount, '8');
    });

    it('unsubscribeThread delegates to the GitHub client', async () => {
      const spy = vi
        .spyOn(client, 'ignoreNotificationThreadSubscription')
        .mockResolvedValue(
          undefined as unknown as Awaited<
            ReturnType<typeof client.ignoreNotificationThreadSubscription>
          >,
        );

      await githubAdapter.accountOps.unsubscribeThread(mockGitHubCloudAccount, '9');

      expect(spy).toHaveBeenCalledWith(mockGitHubCloudAccount, '9');
    });
  });

  describe('oauthScopes capability bundle', () => {
    function withScopes(scopes: string[]) {
      return { ...mockGitHubCloudAccount, scopes };
    }

    it('exposes the bundle (GitHub has an OAuth scope concept)', () => {
      expect(githubAdapter.accountOps.oauthScopes).toBeDefined();
    });

    it('hasRequired is true when notifications + read:user are present', () => {
      expect(
        githubAdapter.accountOps.oauthScopes!.hasRequired(
          withScopes(['notifications', 'read:user']),
        ),
      ).toBe(true);
    });

    it('hasRequired is false when a required scope is missing', () => {
      expect(githubAdapter.accountOps.oauthScopes!.hasRequired(withScopes(['notifications']))).toBe(
        false,
      );
    });

    it('hasRecommended requires the full repo scope set', () => {
      expect(
        githubAdapter.accountOps.oauthScopes!.hasRecommended(
          withScopes(['notifications', 'read:user', 'repo']),
        ),
      ).toBe(true);
      expect(
        githubAdapter.accountOps.oauthScopes!.hasRecommended(
          withScopes(['notifications', 'read:user']),
        ),
      ).toBe(false);
    });

    it('hasAlternate accepts public_repo as the legacy substitute', () => {
      expect(
        githubAdapter.accountOps.oauthScopes!.hasAlternate(
          withScopes(['notifications', 'read:user', 'public_repo']),
        ),
      ).toBe(true);
    });

    it('judges GitHub CLI accounts on notification access, not PAT scope names', () => {
      const oauthScopes = githubAdapter.accountOps.oauthScopes!;
      const withCliScopes = (scopes: string[]) => ({ ...mockGitHubCliAccount, scopes });

      // The scope set `gh` actually carries: no notifications, no read:user.
      expect(oauthScopes.hasRequired(mockGitHubCliAccount)).toBe(true);
      expect(oauthScopes.hasRecommended(mockGitHubCliAccount)).toBe(true);

      expect(oauthScopes.hasRequired(withCliScopes(['notifications']))).toBe(true);
      expect(oauthScopes.hasRequired(withCliScopes(['gist', 'public_repo']))).toBe(false);

      // `gh auth token` can return an exported GH_TOKEN, which may be any PAT.
      expect(oauthScopes.hasRecommended(withCliScopes(['notifications', 'public_repo']))).toBe(
        false,
      );
      expect(oauthScopes.hasAlternate(withCliScopes(['notifications', 'public_repo']))).toBe(true);
      expect(oauthScopes.hasAlternate(withCliScopes(['notifications']))).toBe(false);
    });

    it('reports CLI scopes as owned by the CLI, and PAT scopes as Gitify-owned', () => {
      const oauthScopes = githubAdapter.accountOps.oauthScopes!;

      expect(oauthScopes.externallyManaged(mockGitHubCliAccount)).toEqual({
        label: 'Managed by the GitHub CLI',
        detail: 'The repo scope grants notification access.',
        command: 'gh auth refresh -s notifications',
      });
      expect(oauthScopes.externallyManaged(mockGitHubCloudAccount)).toBeUndefined();
    });
  });

  describe('followUrl', () => {
    it('issues a generic GET via Octokit and returns the response data', async () => {
      const requestMock = vi.fn().mockResolvedValue({
        data: { html_url: 'https://github.com/o/r/issues/1' },
      });
      vi.spyOn(octokit, 'createOctokitClient').mockResolvedValue({
        request: requestMock,
      } as unknown as Awaited<ReturnType<typeof octokit.createOctokitClient>>);

      const result = await githubAdapter.accountOps.followUrl(
        mockGitHubCloudAccount,
        'https://api.github.com/repos/o/r/issues/1' as Link,
      );

      expect(result).toEqual({ html_url: 'https://github.com/o/r/issues/1' });
      expect(requestMock).toHaveBeenCalledWith('GET {+url}', {
        url: 'https://api.github.com/repos/o/r/issues/1',
      });
    });
  });

  describe('getDisplayHelpers', () => {
    it('surfaces the agent-session handler icon, actor, and agents URL', () => {
      const notification = mockPartialGitifyNotification({ type: 'AgentSessionThread' });

      const helpers = githubAdapter.getDisplayHelpers(notification);

      expect(helpers.iconType).toBe(AgentIcon);
      expect(helpers.defaultUserType).toBe('Bot');
      expect(helpers.defaultUserIcon).toBe(CopilotIcon);
      expect(helpers.defaultUrl).toBe('https://github.com/gitify-app/notifications-test/agents');
    });
  });
});
