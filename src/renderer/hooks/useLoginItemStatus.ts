import { useEffect, useState } from 'react';

import type { ILoginItemSettings } from '../../shared/events';

import { onAutoLaunchRequest } from '../utils/system/comms';

// Refresh after the config bridge commits a change, after an explicit retry,
// and on return from System Settings. Only the newest read can update the UI.
export function useLoginItemStatus(): ILoginItemSettings | null {
  const [settings, setSettings] = useState<ILoginItemSettings | null>(null);
  useEffect(() => {
    let latest = 0;
    async function read() {
      const current = ++latest;
      try {
        const next = await window.gitify.getLoginItemSettings();
        if (current === latest) {
          setSettings(next);
        }
      } catch {
        // Keep the last known state until the next focus refresh.
      }
    }
    void read();
    const unsubscribe = onAutoLaunchRequest(read);
    window.addEventListener('focus', read);
    return () => {
      latest++;
      unsubscribe();
      window.removeEventListener('focus', read);
    };
  }, []);

  return settings;
}
