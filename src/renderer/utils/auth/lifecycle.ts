import type { AuthOperationOptions } from './types';

export class AuthTimeoutError extends Error {
  constructor() {
    super('Authentication operation timed out');
    this.name = 'AuthTimeoutError';
  }
}

export class DeviceFlowExpiredError extends Error {
  constructor() {
    super('Device authorization expired');
    this.name = 'DeviceFlowExpiredError';
  }
}

/**
 * Check after every await and immediately before irreversible authentication effects.
 * @param options - The owning operation's signal and absolute deadline.
 */
export function assertAuthActive(options?: AuthOperationOptions): void {
  options?.signal?.throwIfAborted();
  if (options?.deadline !== undefined && Date.now() >= options.deadline) {
    throw new AuthTimeoutError();
  }
}

/**
 * An owned operation: aborts HTTP and also releases waits on non-abortable IPC.
 * @param parent - Cancellation signal of the owning attempt or authorization session.
 * @param deadline - Absolute wall-clock deadline, checked again after each await.
 * @param reason - Error used to distinguish expiry from a request/setup timeout.
 */
export function createAuthOperation(parent: AbortSignal, deadline: number, reason: Error) {
  const controller = new AbortController();
  let activeDeadline: number | undefined = deadline;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const abortFromParent = () => controller.abort(parent.reason);
  parent.addEventListener('abort', abortFromParent, { once: true });
  if (parent.aborted) {
    abortFromParent();
  }

  const stopDeadline = () => {
    clearTimeout(timer);
    timer = undefined;
    activeDeadline = undefined;
  };
  const check = () => {
    if (activeDeadline !== undefined && Date.now() >= activeDeadline) {
      controller.abort(reason);
    }
    controller.signal.throwIfAborted();
  };
  const scheduleDeadline = () => {
    if (activeDeadline === undefined || controller.signal.aborted) {
      return;
    }
    const remaining = activeDeadline - Date.now();
    if (remaining <= 0) {
      controller.abort(reason);
      return;
    }
    timer = setTimeout(scheduleDeadline, Math.min(remaining, 2 ** 31 - 1));
  };
  scheduleDeadline();

  const wait = <T>(work: () => Promise<T>): Promise<T> => {
    check();
    return new Promise<T>((resolve, reject) => {
      const onAbort = () => {
        controller.signal.removeEventListener('abort', onAbort);
        reject(controller.signal.reason);
      };
      controller.signal.addEventListener('abort', onAbort, { once: true });
      // Attach both handlers even if abort wins, so late rejection is handled.
      Promise.resolve()
        .then(() => {
          check();
          return work();
        })
        .then(
          (value) => {
            controller.signal.removeEventListener('abort', onAbort);
            try {
              check();
              resolve(value);
            } catch (error) {
              reject(error);
            }
          },
          (error) => {
            controller.signal.removeEventListener('abort', onAbort);
            try {
              check();
              reject(error);
            } catch (expired) {
              reject(expired);
            }
          },
        );
    });
  };

  return {
    signal: controller.signal,
    deadline,
    check,
    wait,
    stopDeadline,
    dispose: () => {
      stopDeadline();
      parent.removeEventListener('abort', abortFromParent);
      controller.abort();
    },
  };
}

/**
 * Wait until a deadline without leaving an unresolved timer promise on abort.
 * @param milliseconds - Minimum duration of the wait.
 * @param signal - Cancels the wait and settles its promise.
 */
export function authDelay(milliseconds: number, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  const until = Date.now() + milliseconds;
  return new Promise<void>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    const onAbort = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      reject(signal.reason);
    };
    const tick = () => {
      const remaining = until - Date.now();
      if (remaining <= 0) {
        signal.removeEventListener('abort', onAbort);
        resolve();
      } else {
        timer = setTimeout(tick, Math.min(remaining, 2 ** 31 - 1));
      }
    };
    signal.addEventListener('abort', onAbort, { once: true });
    tick();
  });
}
