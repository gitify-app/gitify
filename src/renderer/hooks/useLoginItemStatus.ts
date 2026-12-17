import { useEffect, useState } from 'react';

import type { ILoginItemSettings } from '../../shared/events';

import { setAutoLaunch } from '../utils/system/comms';

const READ_TIMEOUT_MS = 2000;

// null means unsupported or still loading. undefined means both reads failed.
type LoginItem = ILoginItemSettings | null | undefined;

export function useLoginItemStatus() {
  const [item, setItem] = useState<LoginItem>(null);
  const [request, setRequest] = useState(0);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let latest = 0;
    let timer: ReturnType<typeof setTimeout>;
    function read(retry: boolean) {
      clearTimeout(timer);
      const current = ++latest;
      function finish(next: LoginItem) {
        if (current !== latest) {
          return;
        }
        // A late IPC reply must not overwrite a newer read or a timeout.
        latest++;
        clearTimeout(timer);
        if (next === undefined && retry) {
          read(false);
          return;
        }
        setItem(next);
        setPending(false);
      }
      timer = setTimeout(() => finish(undefined), READ_TIMEOUT_MS);
      void window.gitify.getLoginItemSettings().then(finish, () => finish(undefined));
    }

    const onFocus = () => read(true);
    read(true);
    window.addEventListener('focus', onFocus);
    return () => {
      latest++;
      clearTimeout(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [request]);

  function refresh() {
    setPending(true);
    setRequest((previous) => previous + 1);
  }

  function update(enabled: boolean) {
    // The OS may require approval. Retry only the read, never the write.
    setAutoLaunch(enabled);
    refresh();
  }

  return { item, pending, update, refresh };
}
