import { act, cleanup, renderHook } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { mockGitHubCloudAccount } from '../__mocks__/account-mocks';

import { useAccountsStore, useSettingsStore } from '../stores';

import type { ClientID, Hostname, Token } from '../types';
import type { DeviceFlowSession } from '../utils/auth/types';

import { DeviceFlowExpiredError } from '../utils/auth/lifecycle';
import * as logger from '../utils/core/logger';
import { getAdapter } from '../utils/forges/registry';
import * as comms from '../utils/system/comms';
import {
  DEVICE_FLOW_REQUEST_TIMEOUT_MS,
  DEVICE_FLOW_SETUP_TIMEOUT_MS,
  useDeviceFlow,
} from './useDeviceFlow';

vi.unmock('./useLogins');
vi.unmock('./notifications/useNotificationActions');

const hostname = 'github.com' as Hostname;
const session = (lifetime = 900000, intervalSeconds = 5): DeviceFlowSession => ({
  hostname,
  clientId: 'test-client' as ClientID,
  deviceCode: 'test-device',
  userCode: 'TEST-CODE',
  verificationUri: 'https://github.com/login/device',
  expiresAt: Date.now() + lifetime,
  intervalSeconds,
});
const user = {
  user: { id: '123', login: 'test-user', name: 'Test User', avatar: '' },
  scopes: ['notifications', 'read:user', 'repo'],
};

describe('device-flow attempt lifecycle', () => {
  let queryClient: QueryClient;
  const adapter = getAdapter('github');
  const start = vi.spyOn(adapter.deviceFlow!, 'start');
  const poll = vi.spyOn(adapter.deviceFlow!, 'poll');
  const profile = vi.spyOn(adapter.accountOps, 'fetchAuthenticatedUser');
  const copy = vi.spyOn(comms, 'copyToClipboard');
  const open = vi.spyOn(comms, 'openExternalLink');
  const log = vi.spyOn(logger, 'rendererLogError');
  const onSuccess = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { gcTime: Infinity },
      },
    });
    start.mockResolvedValue(session());
    poll.mockResolvedValue(null);
    profile.mockResolvedValue(user);
    copy.mockResolvedValue();
    open.mockImplementation(vi.fn());
    log.mockImplementation(vi.fn());
  });

  afterEach(() => {
    cleanup();
    queryClient.clear();
    vi.useRealTimers();
  });

  const mount = (initialProps: { hostname: Hostname; clientId?: ClientID } = { hostname }) =>
    renderHook((props) => useDeviceFlow({ forge: 'github', ...props, onSuccess }), {
      initialProps,
      wrapper: ({ children }: { children: ReactNode }) => (
        <StrictMode>
          <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </StrictMode>
      ),
    });
  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  it('waits the first interval, keeps one poll in flight, and applies attempt-local backoff', async () => {
    const pending = Promise.withResolvers<Token | null>();
    poll.mockImplementationOnce(async (active) => {
      active.intervalSeconds = 10;
      return pending.promise;
    });
    const { result, unmount } = mount();
    await act(async () => result.current.start('full'));
    expect(result.current.state.phase).toBe('waiting');
    await advance(4999);
    expect(poll).not.toHaveBeenCalled();
    await advance(1);
    await advance(10000);
    expect(poll).toHaveBeenCalledTimes(1);
    await act(async () => pending.resolve(null));
    expect(result.current.state).toMatchObject({
      phase: 'waiting',
      session: { intervalSeconds: 5 },
    });
    await advance(9999);
    expect(poll).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(poll).toHaveBeenCalledTimes(2);
    await act(async () => unmount());
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cancels initialization before clipboard, browser, or polling side effects', async () => {
    const pending = Promise.withResolvers<DeviceFlowSession>();
    start.mockReturnValue(pending.promise);
    const { result, unmount } = mount();
    await act(async () => {
      result.current.start('full');
      result.current.start('full');
    });
    expect(start).toHaveBeenCalledTimes(1);
    const signal = start.mock.calls[0][3]?.signal;
    unmount();
    expect(signal?.aborted).toBe(true);
    await act(async () => pending.resolve(session()));
    expect(copy).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(poll).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('ignores late clipboard errors after cancellation', async () => {
    const pending = Promise.withResolvers<void>();
    copy.mockReturnValueOnce(pending.promise);
    const { result } = mount();
    await act(async () => result.current.start('public'));
    await act(async () => result.current.cancel());
    await act(async () => pending.reject(new Error('Clipboard unavailable')));
    expect(copy).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledTimes(1);
    expect(poll).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('aborts an in-flight poll and ignores a late token', async () => {
    const pending = Promise.withResolvers<Token | null>();
    poll.mockReturnValueOnce(pending.promise);
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(5000);
    const signal = poll.mock.calls[0][1]?.signal;
    await act(async () => result.current.cancel());
    expect(signal?.aborted).toBe(true);
    await act(async () => pending.resolve('token' as Token));
    expect(profile).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cancels a delay without another request or unresolved timers', async () => {
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await act(async () => result.current.cancel());
    await advance(60000);
    expect(poll).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('invalidates old host/client inputs before their results can act', async () => {
    const pending = Promise.withResolvers<DeviceFlowSession>();
    start.mockReturnValueOnce(pending.promise);
    const { result, rerender } = mount();
    await act(async () => result.current.start('full'));
    rerender({ hostname: 'github.example.com' as Hostname, clientId: 'custom-client' as ClientID });
    await act(async () => pending.resolve(session()));
    expect(start.mock.calls[0][3]?.signal?.aborted).toBe(true);
    expect(result.current.state.phase).toBe('choosing');
    expect(copy).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });

  it('does not restart on real account/settings updates during a delay or pending request', async () => {
    const pending = Promise.withResolvers<Token | null>();
    poll.mockReturnValueOnce(pending.promise);
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(2000);
    await act(async () => useSettingsStore.setState({ participating: true }));
    await act(async () => useAccountsStore.setState({ accounts: [mockGitHubCloudAccount] }));
    await advance(2999);
    expect(poll).not.toHaveBeenCalled();
    await advance(1);
    await act(async () => useSettingsStore.setState({ fetchReadNotifications: true }));
    await act(async () => useAccountsStore.setState({ accounts: [] }));
    await advance(1000);
    expect(start).toHaveBeenCalledTimes(1);
    expect(poll).toHaveBeenCalledTimes(1);
    expect(poll.mock.calls[0][1]?.signal?.aborted).toBe(false);
  });

  it('bounds a never-settling initialization and ignores late resolution', async () => {
    const pending = Promise.withResolvers<DeviceFlowSession>();
    start.mockReturnValueOnce(pending.promise);
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(DEVICE_FLOW_REQUEST_TIMEOUT_MS);
    expect(result.current.state).toMatchObject({
      phase: 'failed',
      message: expect.stringContaining('Starting authentication timed out'),
    });
    expect(start.mock.calls[0][3]?.signal?.aborted).toBe(true);
    await act(async () => pending.resolve(session()));
    expect(copy).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('continues polling during a never-settling clipboard operation', async () => {
    copy.mockReturnValueOnce(new Promise(() => {}));
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(DEVICE_FLOW_REQUEST_TIMEOUT_MS);
    expect(result.current.state.phase).toBe('waiting');
    expect(open).toHaveBeenCalledTimes(1);
    expect(poll).toHaveBeenCalledTimes(6);
    await act(async () => result.current.cancel());
    expect(vi.getTimerCount()).toBe(0);
  });

  it('bounds each poll separately from the longer session lifetime', async () => {
    poll.mockReturnValueOnce(new Promise(() => {}));
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(5000 + DEVICE_FLOW_REQUEST_TIMEOUT_MS);
    expect(result.current.state).toMatchObject({
      phase: 'failed',
      message: expect.stringContaining('Checking authorization timed out'),
    });
    expect(poll.mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect(poll).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('expires during a pending poll without waiting for its response', async () => {
    start.mockResolvedValueOnce(session(6000));
    const pending = Promise.withResolvers<Token | null>();
    poll.mockReturnValueOnce(pending.promise);
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(6000);
    expect(result.current.state.phase).toBe('expired');
    expect(poll.mock.calls[0][1]?.signal?.reason).toBeInstanceOf(DeviceFlowExpiredError);
    await act(async () => pending.resolve('token' as Token));
    expect(profile).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('expires during a backoff longer than the remaining lifetime', async () => {
    start.mockResolvedValueOnce(session(10000, 20));
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(10000);
    expect(result.current.state.phase).toBe('expired');
    expect(poll).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('rejects a late token on resume before overdue timers have run', async () => {
    start.mockResolvedValueOnce(session(6000));
    const pending = Promise.withResolvers<Token | null>();
    poll.mockReturnValueOnce(pending.promise);
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(5000);
    vi.setSystemTime(Date.now() + 2000);
    await act(async () => pending.resolve('token' as Token));
    expect(result.current.state.phase).toBe('expired');
    expect(profile).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reports server expiry as expiry rather than a generic failure', async () => {
    poll.mockRejectedValueOnce(new DeviceFlowExpiredError());
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(5000);
    expect(result.current.state.phase).toBe('expired');
    expect(log).not.toHaveBeenCalled();
  });

  it('uses a separate completion deadline and commits once after code expiry', async () => {
    start.mockResolvedValueOnce(session(6000));
    poll.mockResolvedValueOnce('token' as Token);
    const pending = Promise.withResolvers<typeof user>();
    profile.mockReturnValueOnce(pending.promise);
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(7000);
    expect(result.current.state.phase).toBe('completing');
    await act(async () => pending.resolve(user));
    expect(result.current.state.phase).toBe('success');
    expect(useAccountsStore.getState().accounts).toHaveLength(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(poll).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['cancel', 'timeout'] as const)(
    'prevents a late account commit after setup %s',
    async (ending) => {
      poll.mockResolvedValueOnce('token' as Token);
      const pending = Promise.withResolvers<typeof user>();
      profile.mockReturnValueOnce(pending.promise);
      const { result } = mount();
      await act(async () => result.current.start('full'));
      await advance(5000);
      if (ending === 'cancel') {
        await act(async () => result.current.cancel());
      } else {
        await advance(DEVICE_FLOW_SETUP_TIMEOUT_MS);
      }
      await act(async () => pending.resolve(user));
      expect(useAccountsStore.getState().accounts).toHaveLength(0);
      expect(onSuccess).not.toHaveBeenCalled();
      expect(profile.mock.calls[0][1]?.signal?.aborted).toBe(true);
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it('preserves a committed account but does not navigate after leaving at commit', async () => {
    poll.mockResolvedValueOnce('token' as Token);
    const { result, unmount } = mount();
    const unsubscribe = useAccountsStore.subscribe((value) => {
      if (value.accounts.length) {
        unmount();
      }
    });
    await act(async () => result.current.start('full'));
    await advance(5000);
    unsubscribe();
    expect(useAccountsStore.getState().accounts).toHaveLength(1);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('retries once with the same scope/host/client and ignores old initialization results', async () => {
    const pending = Promise.withResolvers<DeviceFlowSession>();
    start
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({ ...session(), userCode: 'NEW-CODE' });
    const clientId = 'custom-client' as ClientID;
    const host = 'github.example.com' as Hostname;
    const { result } = mount({ hostname: host, clientId });
    await act(async () => result.current.start('public'));
    await advance(DEVICE_FLOW_REQUEST_TIMEOUT_MS);
    expect(start).toHaveBeenCalledTimes(1);
    await act(async () => {
      result.current.retry();
      result.current.retry();
    });
    await act(async () => pending.resolve({ ...session(), userCode: 'OLD-CODE' }));
    expect(start).toHaveBeenCalledTimes(2);
    expect(start.mock.calls[1].slice(0, 3)).toEqual([
      host,
      ['notifications', 'read:user', 'public_repo'],
      clientId,
    ]);
    expect(result.current.state).toMatchObject({
      phase: 'waiting',
      session: { userCode: 'NEW-CODE' },
    });
    expect(copy).toHaveBeenCalledExactlyOnceWith('NEW-CODE');
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('reports a denial and does not retry automatically', async () => {
    poll.mockRejectedValueOnce(new Error('access denied'));
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(DEVICE_FLOW_REQUEST_TIMEOUT_MS);
    expect(result.current.state).toMatchObject({
      phase: 'failed',
      message: 'Authentication failed. Please try again.',
    });
    expect(start).toHaveBeenCalledTimes(1);
    expect(poll).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('retries an expired built-in session with a new code and the selected scope', async () => {
    start
      .mockResolvedValueOnce(session(1000))
      .mockResolvedValueOnce({ ...session(), userCode: 'NEW-CODE' });
    const { result } = mount();
    await act(async () => result.current.start('full'));
    await advance(1000);
    expect(result.current.state.phase).toBe('expired');
    expect(start).toHaveBeenCalledTimes(1);
    await act(async () => result.current.retry());
    expect(result.current.state).toMatchObject({
      phase: 'waiting',
      session: { userCode: 'NEW-CODE' },
    });
    expect(start.mock.calls[1].slice(0, 3)).toEqual([
      hostname,
      ['notifications', 'read:user', 'repo'],
      undefined,
    ]);
    expect(start).toHaveBeenCalledTimes(2);
  });
});
