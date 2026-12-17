import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { GitifyNotification } from '../../types';

import { getAccountUUID } from '../../utils/auth/identity';
import { getShareableNotificationUrl } from '../../utils/notifications/url';
import { copyToClipboard } from '../../utils/system/comms';

// A slow URL lookup must not overwrite a newer copy from another row.
let latestCopy = 0;

export function useCopyNotificationLink(notification: GitifyNotification) {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState<string>();

  const key = `${getAccountUUID(notification.account)}:${notification.id}`;
  const activeKey = useRef<string | null>(null);

  // The virtualizer can remove the row before the forge resolves its link.
  useLayoutEffect(() => {
    activeKey.current = key;
    return () => {
      activeKey.current = null;
    };
  }, [key]);

  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(undefined), 2000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  async function copyLink() {
    const request = ++latestCopy;
    const isCurrent = () => request === latestCopy && activeKey.current === key;
    setFeedback(undefined);
    try {
      const url = await getShareableNotificationUrl(notification);
      if (!isCurrent()) {
        return;
      }
      await copyToClipboard(url);
      if (isCurrent()) {
        setFeedback(t('notifications.link_copied', 'Link copied'));
      }
    } catch {
      if (isCurrent()) {
        setFeedback(t('notifications.copy_failed', 'Could not copy link'));
      }
    }
  }

  return { copyLink, feedback };
}
