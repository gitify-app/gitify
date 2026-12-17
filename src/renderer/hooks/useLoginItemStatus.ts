import { useEffect, useRef, useState } from 'react';

import type { ILoginItemSettings } from '../../shared/events';

import { setAutoLaunch } from '../utils/system/comms';

const READ_TIMEOUT_MS = 2000;
const CONFIRM_DELAY_MS = 200;

// null means unsupported or still loading. undefined means both reads failed.
type LoginItem = ILoginItemSettings | null | undefined;

function isEnabled(item: ILoginItemSettings) {
  return item.status
    ? item.status === 'enabled'
    : (item.executableWillLaunchAtLogin ?? item.openAtLogin);
}

export function useLoginItemStatus() {
  const [item, setItem] = useState<LoginItem>(null);
  const refresh = useRef<(target?: boolean) => void>(() => {});
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let target: boolean | undefined;
    let confirmAt = 0;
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
        if (retry && next === undefined) {
          read(false);
          return;
        }
        // Keep a blocked request through focus and Retry, but never repeat the write.
        const mismatch = !!next && target !== undefined && isEnabled(next) !== target;
        // A focus refresh must neither cancel nor postpone the confirmation check.
        const remaining = confirmAt - performance.now();
        if (retry && mismatch && remaining > 0 && next.status !== 'requires-approval') {
          timer = setTimeout(() => read(false), remaining);
          return;
        }
        confirmAt = 0;
        if (next && !mismatch) {
          target = undefined;
        }
        setFailed(mismatch);
        setItem(next);
        setPending(false);
      }
      timer = setTimeout(() => finish(undefined), READ_TIMEOUT_MS);
      void window.gitify.getLoginItemSettings().then(finish, () => finish(undefined));
    }

    refresh.current = (enabled) => {
      if (enabled !== undefined) {
        target = enabled;
        confirmAt = performance.now() + CONFIRM_DELAY_MS;
      }
      setFailed(false);
      setPending(true);
      read(true);
    };
    const onFocus = () => read(true);
    read(true);
    window.addEventListener('focus', onFocus);
    return () => {
      latest++;
      clearTimeout(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  function update(enabled: boolean) {
    setAutoLaunch(enabled);
    refresh.current(enabled);
  }

  return {
    item,
    enabled: !!item && isEnabled(item),
    pending,
    failed,
    update,
    refresh: () => refresh.current(),
  };
}
