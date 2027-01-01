import { mockBitbucketAccount, mockGitHubCloudAccount } from '../../__mocks__/account-mocks';
import { mockGitifyNotification } from '../../__mocks__/notifications-mocks';

import type { GitifyNotification, GitifySubject, Link, SubjectType } from '../../types';

import { githubAdapter } from '../forges/github/adapter';
import {
  generateNotificationReferrerId,
  generateNotificationWebUrl,
  getShareableNotificationUrl,
} from './url';

describe('renderer/utils/notifications/url.ts', () => {
  describe('generateNotificationReferrerId', () => {
    it('generates the notification_referrer_id', () => {
      const referrerId = generateNotificationReferrerId(mockGitifyNotification);
      expect(referrerId).toBe('MDE4Ok5vdGlmaWNhdGlvblRocmVhZDEzODY2MTA5NjoxMjM0NTY3ODk=');
    });
  });

  describe('getShareableNotificationUrl', () => {
    const follow = vi.spyOn(githubAdapter.accountOps, 'followUrl');

    afterEach(() => {
      follow.mockReset();
    });

    it.each([404, 410])(
      'falls back to the thread if the latest comment is gone (%s)',
      async (status) => {
        const html_url = 'https://github.com/gitify-app/notifications-test/issues/1';
        follow
          .mockRejectedValueOnce(Object.assign(new Error('Missing'), { status }))
          .mockResolvedValueOnce({ html_url });
        await expect(getShareableNotificationUrl(mockGitifyNotification)).resolves.toBe(html_url);
        expect(follow).toHaveBeenNthCalledWith(
          1,
          mockGitHubCloudAccount,
          mockGitifyNotification.subject.latestCommentUrl,
        );
        expect(follow).toHaveBeenNthCalledWith(
          2,
          mockGitHubCloudAccount,
          mockGitifyNotification.subject.url,
        );
      },
    );

    it('copies the derived page when neither the comment nor the thread can be read', async () => {
      follow.mockRejectedValue(Object.assign(new Error('Not Found'), { status: 404 }));

      await expect(getShareableNotificationUrl(mockGitifyNotification)).resolves.toBe(
        'https://github.com/gitify-app/notifications-test/issues/1#issuecomment-302888448',
      );
      expect(follow).toHaveBeenCalledTimes(2);
    });

    it('rejects when the API cannot be read and no page can be derived', async () => {
      const error = Object.assign(new Error('Not Found'), { status: 404 });
      follow.mockRejectedValueOnce(error);

      await expect(
        getShareableNotificationUrl({
          ...mockGitifyNotification,
          subject: {
            title: 'v1.0.0',
            type: 'Release',
            url: 'https://api.github.com/repos/gitify-app/notifications-test/releases/1' as Link,
            latestCommentUrl: null,
          },
        }),
      ).rejects.toBe(error);
    });

    it('does not make another request after a rate limit', async () => {
      const error = Object.assign(new Error('Slow down'), { status: 429 });
      follow.mockRejectedValueOnce(error);
      await expect(getShareableNotificationUrl(mockGitifyNotification)).rejects.toBe(error);
      expect(follow).toHaveBeenCalledOnce();
    });
  });

  describe('generateNotificationWebUrl', () => {
    const mockHtmlUrl = 'https://github.com/gitify-app/notifications-test/issues/785' as Link;
    const mockNotificationReferrer =
      'notification_referrer_id=MDE4Ok5vdGlmaWNhdGlvblRocmVhZDEzODY2MTA5NjoxMjM0NTY3ODk%3D';

    const followUrlSpy = vi.spyOn(githubAdapter.accountOps, 'followUrl');
    const deriveWebUrlSpy = vi.spyOn(githubAdapter, 'deriveWebUrl');

    afterEach(() => {
      followUrlSpy.mockReset();
      deriveWebUrlSpy.mockReset();
    });

    it('Subject HTML URL: prefer if available from enrichment stage', async () => {
      const mockSubjectHtmlUrl = 'https://gitify.io/' as Link;
      const mockSubjectUrl =
        'https://api.github.com/repos/gitify-app/notifications-test/issues/1' as Link;
      const mockLatestCommentUrl =
        'https://api.github.com/repos/gitify-app/notifications-test/issues/comments/302888448' as Link;

      const subject = {
        title: 'generate github web url unit tests',
        url: mockSubjectUrl,
        latestCommentUrl: mockLatestCommentUrl,
        type: 'Issue' as SubjectType,
        htmlUrl: mockSubjectHtmlUrl,
      } as unknown as GitifySubject;

      const result = await generateNotificationWebUrl({
        ...mockGitifyNotification,
        subject: subject,
      });

      expect(followUrlSpy).toHaveBeenCalledTimes(0);
      expect(result).toBe(`${mockSubjectHtmlUrl}?${mockNotificationReferrer}`);
    });

    it('Subject Latest Comment Url: when not null, fetch latest comment html url', async () => {
      const mockSubjectHtmlUrl = null;
      const mockSubjectUrl =
        'https://api.github.com/repos/gitify-app/notifications-test/issues/1' as Link;
      const mockLatestCommentUrl =
        'https://api.github.com/repos/gitify-app/notifications-test/issues/comments/302888448' as Link;

      const subject = {
        title: 'generate github web url unit tests',
        url: mockSubjectUrl,
        latestCommentUrl: mockLatestCommentUrl,
        type: 'Issue' as SubjectType,
        htmlUrl: mockSubjectHtmlUrl,
      } as unknown as GitifySubject;

      followUrlSpy.mockResolvedValue({ html_url: mockHtmlUrl });

      const result = await generateNotificationWebUrl({
        ...mockGitifyNotification,
        subject: subject,
      });

      expect(followUrlSpy).toHaveBeenCalledTimes(1);
      expect(followUrlSpy).toHaveBeenCalledWith(mockGitHubCloudAccount, mockLatestCommentUrl);
      expect(result).toBe(`${mockHtmlUrl}?${mockNotificationReferrer}`);
    });

    it('Subject Url: when no latest comment url available, fetch subject html url', async () => {
      const mockSubjectHtmlUrl = null;
      const mockSubjectUrl =
        'https://api.github.com/repos/gitify-app/notifications-test/issues/1' as Link;
      const mockLatestCommentUrl = null;

      const subject = {
        title: 'generate github web url unit tests',
        url: mockSubjectUrl,
        latestCommentUrl: mockLatestCommentUrl,
        type: 'Issue' as SubjectType,
        htmlUrl: mockSubjectHtmlUrl,
      } as unknown as GitifySubject;

      followUrlSpy.mockResolvedValue({ html_url: mockHtmlUrl });

      const result = await generateNotificationWebUrl({
        ...mockGitifyNotification,
        subject: subject,
      });

      expect(followUrlSpy).toHaveBeenCalledTimes(1);
      expect(followUrlSpy).toHaveBeenCalledWith(mockGitHubCloudAccount, mockSubjectUrl);
      expect(result).toBe(`${mockHtmlUrl}?${mockNotificationReferrer}`);
    });

    it('opens the derived comment page when the API cannot be read', async () => {
      followUrlSpy.mockRejectedValueOnce(Object.assign(new Error('Not Found'), { status: 404 }));

      const result = await generateNotificationWebUrl(mockGitifyNotification);

      expect(result).toBe(
        `https://github.com/gitify-app/notifications-test/issues/1?${mockNotificationReferrer}#issuecomment-302888448`,
      );
    });

    it('does not derive a page when the API lookup succeeds', async () => {
      followUrlSpy.mockResolvedValueOnce({ html_url: mockHtmlUrl });

      await generateNotificationWebUrl(mockGitifyNotification);

      expect(deriveWebUrlSpy).not.toHaveBeenCalled();
    });

    it('opens the default page when the API cannot be read and no page can be derived', async () => {
      followUrlSpy.mockRejectedValueOnce(Object.assign(new Error('Not Found'), { status: 404 }));

      const result = await generateNotificationWebUrl({
        ...mockGitifyNotification,
        subject: {
          title: 'v1.0.0',
          type: 'Release',
          url: 'https://api.github.com/repos/gitify-app/notifications-test/releases/1' as Link,
          latestCommentUrl: null,
        },
      });

      expect(result).toBe(
        `https://github.com/gitify-app/notifications-test/releases?${mockNotificationReferrer}`,
      );
    });

    it('falls back to the repository URL when a Bitbucket notification has no subject URL', async () => {
      const repositoryUrl = 'https://bitbucket.org/myorg/myrepo' as Link;
      const notification: GitifyNotification = {
        ...mockGitifyNotification,
        account: mockBitbucketAccount,
        subject: {
          title: 'Bitbucket notification',
          type: 'BitbucketNotification',
          url: null,
          latestCommentUrl: null,
        },
        repository: {
          ...mockGitifyNotification.repository,
          htmlUrl: repositoryUrl,
        },
      };
      const expectedUrl = new URL(repositoryUrl);
      expectedUrl.searchParams.set(
        'notification_referrer_id',
        generateNotificationReferrerId(notification),
      );

      await expect(generateNotificationWebUrl(notification)).resolves.toBe(expectedUrl.toString());
    });
  });
});
