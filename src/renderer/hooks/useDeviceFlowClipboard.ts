import { useCallback, useRef, useState } from 'react';

import type { DeviceFlowSession } from '../utils/auth/types';

import { copyToClipboard } from '../utils/system/comms';

type CopyTarget = 'code' | 'link';
type CopyStatus = CopyTarget | 'manual-code' | 'manual-link';

/** Clipboard availability must never delay opening the browser or polling. */
export function useDeviceFlowClipboard() {
  const [copyStatus, setCopyStatus] = useState<CopyStatus | null>(null);
  const latest = useRef(0);

  const copy = useCallback(async (session: DeviceFlowSession, target: CopyTarget) => {
    // A late auto-copy must not replace feedback from a manual copy or a retry.
    const request = ++latest.current;
    // The code is already visible. Expose the link even if the write never settles.
    setCopyStatus(target === 'link' ? 'manual-link' : null);
    let status: CopyStatus;
    try {
      await copyToClipboard(target === 'code' ? session.userCode : session.verificationUri);
      status = target;
    } catch {
      status = target === 'code' ? 'manual-code' : 'manual-link';
    }
    if (request === latest.current) {
      setCopyStatus(status);
    }
  }, []);

  return { copy, copyStatus };
}
