import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { ClientID, Forge, Hostname, Link } from '../types';
import type { DeviceFlowSession } from '../utils/auth/types';

import i18n from '../i18n';
import {
  authDelay,
  AuthTimeoutError,
  createAuthOperation,
  DeviceFlowExpiredError,
} from '../utils/auth/lifecycle';
import { getAlternateScopeNames, getRecommendedScopeNames } from '../utils/auth/scopeNames';
import { rendererLogError, toError } from '../utils/core/logger';
import { getAdapter } from '../utils/forges/registry';
import { openExternalLink } from '../utils/system/comms';
import { useDeviceFlowClipboard } from './useDeviceFlowClipboard';
import { useLogins } from './useLogins';

export const DEVICE_FLOW_REQUEST_TIMEOUT_MS = 30_000;
export const DEVICE_FLOW_SETUP_TIMEOUT_MS = 60_000;
export type ScopeChoice = 'public' | 'full';

export type DeviceFlowState =
  | { phase: 'choosing' | 'starting' | 'completing' | 'success' }
  | { phase: 'waiting'; session: DeviceFlowSession }
  | { phase: 'failed' | 'expired'; message: string };

interface Attempt {
  controller: AbortController;
}

interface DeviceFlowOptions {
  forge: Forge;
  hostname: Hostname;
  clientId?: ClientID;
  onSuccess: () => void;
}

/** Owns one explicit authorization attempt; rerenders never restart its work. */
export function useDeviceFlow({ forge, hostname, clientId, onSuccess }: DeviceFlowOptions) {
  const { loginWithDeviceFlowStart, loginWithDeviceFlowPoll, loginWithDeviceFlowComplete } =
    useLogins();
  const { copy, copyStatus } = useDeviceFlowClipboard();
  const [state, setState] = useState<DeviceFlowState>({ phase: 'choosing' });
  const [inputs, setInputs] = useState({ forge, hostname, clientId });
  if (inputs.forge !== forge || inputs.hostname !== hostname || inputs.clientId !== clientId) {
    setInputs({ forge, hostname, clientId });
    setState({ phase: 'choosing' });
  }
  const current = useRef<Attempt | null>(null);
  const previousScope = useRef<ScopeChoice | null>(null);

  const cancel = useCallback(() => {
    const attempt = current.current;
    current.current = null;
    attempt?.controller.abort();
  }, []);

  // Layout cleanup invalidates old inputs before any asynchronous continuation.
  useLayoutEffect(() => {
    previousScope.current = null;
    return cancel;
  }, [cancel, forge, hostname, clientId]);

  const start = useCallback(
    (scope: ScopeChoice) => {
      if (current.current) {
        return;
      }
      const attempt: Attempt = { controller: new AbortController() };
      current.current = attempt;
      previousScope.current = scope;
      setState({ phase: 'starting' });

      const run = async () => {
        const root = attempt.controller.signal;
        const ownsAttempt = () => current.current === attempt && !root.aborted;
        const initialization = createAuthOperation(
          root,
          Date.now() + DEVICE_FLOW_REQUEST_TIMEOUT_MS,
          new AuthTimeoutError(),
        );
        let authorization: ReturnType<typeof createAuthOperation> | undefined;
        let completion: ReturnType<typeof createAuthOperation> | undefined;
        let stage: 'starting' | 'waiting' | 'completing' = 'starting';
        try {
          const scopes = scope === 'public' ? getAlternateScopeNames() : getRecommendedScopeNames();
          const session = await initialization.wait(() =>
            loginWithDeviceFlowStart(forge, hostname, scopes, clientId, initialization),
          );
          authorization = createAuthOperation(
            root,
            session.expiresAt,
            new DeviceFlowExpiredError(),
          );
          const activeAuthorization = authorization;
          initialization.check();
          authorization.check();
          void copy(session, 'code');
          openExternalLink(session.verificationUri as Link);
          initialization.dispose();
          stage = 'waiting';
          setState({ phase: 'waiting', session });
          // Backoff belongs to this loop, never to the session exposed to React.
          const pollingSession = { ...session };

          while (ownsAttempt()) {
            authorization.check();
            const interval = Math.max(5000, pollingSession.intervalSeconds * 1000);
            await authorization.wait(() =>
              authDelay(
                Math.min(interval, session.expiresAt - Date.now()),
                activeAuthorization.signal,
              ),
            );
            authorization.check();
            const deadline = Math.min(
              Date.now() + DEVICE_FLOW_REQUEST_TIMEOUT_MS,
              session.expiresAt,
            );
            const request = createAuthOperation(
              authorization.signal,
              deadline,
              deadline === session.expiresAt
                ? new DeviceFlowExpiredError()
                : new AuthTimeoutError(),
            );
            let token;
            try {
              token = await request.wait(() =>
                loginWithDeviceFlowPoll(forge, pollingSession, request),
              );
            } finally {
              request.dispose();
            }
            authorization.check();
            if (!token) {
              continue;
            }

            authorization.dispose();
            stage = 'completing';
            setState({ phase: 'completing' });
            completion = createAuthOperation(
              root,
              Date.now() + DEVICE_FLOW_SETUP_TIMEOUT_MS,
              new AuthTimeoutError(),
            );
            const activeCompletion = completion;
            await completion.wait(() =>
              loginWithDeviceFlowComplete(forge, token, hostname, clientId, {
                signal: activeCompletion.signal,
                deadline: activeCompletion.deadline,
                onCommit: () => activeCompletion.stopDeadline(),
              }),
            );
            if (ownsAttempt()) {
              setState({ phase: 'success' });
              onSuccess();
            }
            return;
          }
        } catch (error) {
          if (!ownsAttempt()) {
            return;
          }
          if (error instanceof DeviceFlowExpiredError) {
            setState({
              phase: 'expired',
              message: i18n.t(
                'login.device.code_expired',
                'Device code expired. Please start again.',
              ),
            });
          } else {
            if (!(error instanceof AuthTimeoutError)) {
              rendererLogError(
                'LoginWithDeviceFlow',
                `Device flow failed during ${stage}`,
                toError(error),
              );
            }
            setState({
              phase: 'failed',
              message: describeFailure(stage, error, forge, hostname, clientId),
            });
          }
        } finally {
          attempt.controller.abort();
          initialization.dispose();
          authorization?.dispose();
          completion?.dispose();
          if (current.current === attempt) {
            current.current = null;
          }
        }
      };
      void run();
    },
    [
      forge,
      hostname,
      clientId,
      onSuccess,
      copy,
      loginWithDeviceFlowStart,
      loginWithDeviceFlowPoll,
      loginWithDeviceFlowComplete,
    ],
  );

  const retry = useCallback(() => {
    if (!current.current && previousScope.current) {
      start(previousScope.current);
    }
  }, [start]);

  return { state, start, retry, cancel, copy, copyStatus };
}

function describeFailure(
  stage: 'starting' | 'waiting' | 'completing',
  error: unknown,
  forge: Forge,
  hostname: Hostname,
  clientId?: ClientID,
): string {
  if (error instanceof AuthTimeoutError) {
    switch (stage) {
      case 'starting':
        return i18n.t(
          'login.device.start_timeout',
          'Starting authentication timed out. Please try again.',
        );
      case 'completing':
        return i18n.t(
          'login.device.setup_timeout',
          'Setting up your account timed out. Please try again.',
        );
      default:
        return i18n.t(
          'login.device.poll_timeout',
          'Checking authorization timed out. Please try again.',
        );
    }
  }
  switch (stage) {
    case 'starting':
      return (
        getAdapter(forge).deviceFlow?.describeStartError?.(error, hostname, clientId) ??
        i18n.t('login.device.start_failed', 'Failed to start authentication. Please try again.')
      );
    case 'completing':
      return i18n.t(
        'login.device.setup_failed',
        'Failed to set up your account. Please start again.',
      );
    default:
      return i18n.t('login.device.auth_failed', 'Authentication failed. Please try again.');
  }
}
