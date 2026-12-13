import {
  mockBitbucketAccount,
  mockGiteaAccount,
  mockGitHubCloudAccount,
  mockGitLabAccount,
} from '../../__mocks__/account-mocks';
import { mockGitifyNotification } from '../../__mocks__/notifications-mocks';
import { mockGitifyNotificationUser } from '../../__mocks__/user-mocks';

import { Constants } from '../../constants';

import type { GitifyRepository, Hostname, Link } from '../../types';

import * as githubAuth from '../forges/github/auth';
import * as url from '../notifications/url';
import * as comms from './comms';
import {
  openAccountProfile,
  openAccountSettings,
  openHostIssueSearch,
  openHostIssues,
  openHostNotifications,
  openGitHubParticipatingDocs,
  openHostPullRequestSearch,
  openHostPulls,
  openGitifyReleaseNotes,
  openHost,
  openNotification,
  openRepository,
  openUserProfile,
} from './links';

describe('renderer/utils/links.ts', () => {
  const openExternalLinkSpy = vi.spyOn(comms, 'openExternalLink').mockImplementation(vi.fn());

  it('openGitifyReleaseNotes', () => {
    openGitifyReleaseNotes('v1.0.0');

    expect(openExternalLinkSpy).toHaveBeenCalledWith(
      'https://github.com/gitify-app/gitify/releases/tag/v1.0.0',
    );
  });

  it('openHostNotifications', () => {
    openHostNotifications(mockGitHubCloudAccount);

    expect(openExternalLinkSpy).toHaveBeenCalledWith('https://github.com/notifications');
  });

  it('openHostIssues', () => {
    openHostIssues(mockGitHubCloudAccount);

    expect(openExternalLinkSpy).toHaveBeenCalledWith('https://github.com/issues');
  });

  it('openHostPulls', () => {
    openHostPulls(mockGitHubCloudAccount);

    expect(openExternalLinkSpy).toHaveBeenCalledWith('https://github.com/pulls');
  });

  it('openHostPullRequestSearch opens the encoded host search', () => {
    const query = 'is:pr author:@me state:open archived:false sort:updated-desc';
    openHostPullRequestSearch(mockGitHubCloudAccount, { query });

    const opened = openExternalLinkSpy.mock.calls.at(-1)?.[0] as unknown as string;
    const url = new URL(opened);

    expect(url.origin).toBe('https://github.com');
    expect(url.pathname).toBe('/pulls');
    expect(url.searchParams.get('q')).toBe(query);
  });

  it('openHostPullRequestSearch prefers a pre-defined host route', () => {
    openHostPullRequestSearch(mockGitHubCloudAccount, {
      query: 'is:pr author:@me state:open archived:false sort:updated-desc',
      webPath: '/pulls/authored',
    });

    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('https://github.com/pulls/authored');
  });

  it('openHostIssueSearch opens the encoded host search', () => {
    openHostIssueSearch(mockGitHubCloudAccount, {
      query: 'is:issue state:open archived:false author:@me',
    });

    const opened = openExternalLinkSpy.mock.calls.at(-1)?.[0] as unknown as string;
    const url = new URL(opened);

    expect(url.origin).toBe('https://github.com');
    expect(url.pathname).toBe('/issues');
    expect(url.searchParams.get('q')).toBe('is:issue state:open archived:false author:@me');
  });

  it('openHostIssueSearch prefers a pre-defined host route', () => {
    openHostIssueSearch(mockGitHubCloudAccount, {
      query: 'is:issue state:open archived:false author:@me',
      webPath: '/issues/created',
    });

    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('https://github.com/issues/created');
  });

  it('openHostIssueSearch is inert for a forge without the capability', () => {
    openExternalLinkSpy.mockClear();
    openHostIssueSearch(mockGiteaAccount, { query: 'is:issue author:@me' });
    expect(openExternalLinkSpy).not.toHaveBeenCalled();
  });

  it('openHostPullRequestSearch is inert for a forge without the capability', () => {
    openExternalLinkSpy.mockClear();
    openHostPullRequestSearch(mockGiteaAccount, { query: 'is:pr author:@me' });
    expect(openExternalLinkSpy).not.toHaveBeenCalled();
  });

  it('openHostIssues/openHostPulls/openHostNotifications use GitLab paths', () => {
    openHostIssues(mockGitLabAccount);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith(
      'https://gitlab.com/dashboard/issues?assignee_username=octocat',
    );

    openHostPulls(mockGitLabAccount);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith(
      'https://gitlab.com/dashboard/merge_requests',
    );

    openHostNotifications(mockGitLabAccount);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('https://gitlab.com/dashboard/todos');
  });

  it('openHostIssues/openHostPulls/openHostNotifications use Gitea paths', () => {
    openHostIssues(mockGiteaAccount);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('https://gitea.example.com/issues');

    openHostPulls(mockGiteaAccount);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('https://gitea.example.com/pulls');

    openHostNotifications(mockGiteaAccount);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('https://gitea.example.com/notifications');
  });

  it('openHostIssues/openHostPulls/openHostNotifications use Bitbucket paths', () => {
    openHostIssues(mockBitbucketAccount);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('https://bitbucket.org');

    openHostPulls(mockBitbucketAccount);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith(
      'https://bitbucket.org/dashboard/overview',
    );

    openHostNotifications(mockBitbucketAccount);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('https://bitbucket.org');
  });

  it('openAccountProfile', () => {
    openAccountProfile(mockGitHubCloudAccount);

    expect(openExternalLinkSpy).toHaveBeenCalledWith('https://github.com/octocat');
  });

  it('openUserProfile', () => {
    const mockUser = mockGitifyNotificationUser('mock-user');

    openUserProfile(mockUser);

    expect(openExternalLinkSpy).toHaveBeenCalledWith('https://github.com/mock-user');
  });

  it('preserves the HTTP origin in Gitea account links', () => {
    const account = { ...mockGiteaAccount, hostname: 'http://git.internal:3000' as Hostname };
    openHost(account);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('http://git.internal:3000');
    openAccountProfile(account);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith(
      `http://git.internal:3000/${account.user!.login}`,
    );
    openAccountSettings(account);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith(
      'http://git.internal:3000/user/settings/applications',
    );
    openHostIssues(account);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('http://git.internal:3000/issues');
    openHostPulls(account);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('http://git.internal:3000/pulls');
    openHostNotifications(account);
    expect(openExternalLinkSpy).toHaveBeenLastCalledWith('http://git.internal:3000/notifications');
  });

  it('openHost', () => {
    openHost(mockGitHubCloudAccount);

    expect(openExternalLinkSpy).toHaveBeenCalledWith('https://github.com');
  });

  it('openAccountSettings', () => {
    const mockSettingsURL = 'https://github.com/settings/tokens' as Link;
    vi.spyOn(githubAuth, 'getDeveloperSettingsURL').mockReturnValue(mockSettingsURL);

    openAccountSettings(mockGitHubCloudAccount);

    expect(openExternalLinkSpy).toHaveBeenCalledWith(mockSettingsURL);
  });

  it('openRepository', () => {
    const mockHtmlUrl = 'https://github.com/gitify-app/gitify';
    const repo = {
      htmlUrl: mockHtmlUrl,
    } as GitifyRepository;

    openRepository(repo);

    expect(openExternalLinkSpy).toHaveBeenCalledWith(mockHtmlUrl);
  });

  it('openNotification', async () => {
    const mockNotificationUrl = mockGitifyNotification.repository.htmlUrl;
    vi.spyOn(url, 'generateNotificationWebUrl').mockResolvedValue(mockNotificationUrl);

    await openNotification(mockGitifyNotification);

    expect(openExternalLinkSpy).toHaveBeenCalledWith(mockNotificationUrl);
  });

  it('openParticipatingDocs', () => {
    openGitHubParticipatingDocs();

    expect(openExternalLinkSpy).toHaveBeenCalledWith(Constants.GITHUB_DOCS.PARTICIPATING_URL);
  });
});
