import type { GitifyNotification, Link } from '../../types';

import { rendererLogError, toError } from '../core/logger';
import { getAccountAdapter, getAdapter } from '../forges/registry';

export function generateNotificationReferrerId(notification: GitifyNotification): string {
  const raw = `018:NotificationThread${notification.id}:${notification.account.user?.id}`;
  return btoa(raw);
}

async function resolveNotificationTarget(
  notification: GitifyNotification,
  intent: 'open' | 'copy',
): Promise<URL> {
  const { htmlUrl, latestCommentUrl, url } = notification.subject;
  if (htmlUrl) {
    return new URL(htmlUrl);
  }

  const follow = async (target: Link) => {
    const response = await getAccountAdapter(notification.account).followUrl<{ html_url: string }>(
      target,
    );
    return new URL(response.html_url);
  };
  if (latestCommentUrl) {
    try {
      return await follow(latestCommentUrl);
    } catch (error) {
      // A deleted comment can still have a shareable parent thread.
      const missing =
        error instanceof Error &&
        'status' in error &&
        (error.status === 404 || error.status === 410);
      if (intent !== 'copy' || !missing || !url || url === latestCommentUrl) {
        throw error;
      }
    }
  }
  if (url) {
    return follow(url);
  }

  return new URL(getAdapter(notification.account).getDisplayHelpers(notification).defaultUrl);
}

export async function getShareableNotificationUrl(notification: GitifyNotification): Promise<Link> {
  const url = await resolveNotificationTarget(notification, 'copy');
  // A shared link must not identify the recipient or their notification thread.
  url.searchParams.delete('notification_referrer_id');
  return url.href as Link;
}

export async function generateNotificationWebUrl(notification: GitifyNotification): Promise<Link> {
  let url: URL;
  try {
    url = await resolveNotificationTarget(notification, 'open');
  } catch (err) {
    rendererLogError(
      'generateNotificationWebUrl',
      'Failed to resolve specific notification html url for',
      toError(err),
      notification,
    );
    const adapter = getAdapter(notification.account);
    url = new URL(
      adapter.deriveWebUrl?.(notification) ?? adapter.getDisplayHelpers(notification).defaultUrl,
    );
  }

  url.searchParams.set('notification_referrer_id', generateNotificationReferrerId(notification));
  return url.toString() as Link;
}
