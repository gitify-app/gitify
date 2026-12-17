import { act, cleanup, renderHook } from '@testing-library/react';

import {
  focusManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

import {
  mockGitHubCloudAccount,
  mockGiteaAccount,
  mockGitLabAccount,
} from '../__mocks__/account-mocks';

import { useAccountsStore, useSettingsStore } from '../stores';

import * as logger from '../utils/core/logger';
import { clearServerPollIntervals } from '../utils/notifications/pollInterval';
import { useNotificationsHost } from './notifications/useNotificationsHost';
import { useNotifications } from './useNotifications';
import { useOnlineStatus } from './useOnlineStatus';

vi.unmock('./useNotifications');
vi.unmock('./notifications/useNotificationActions');
vi.unmock('./notifications/useNotificationsHost');
vi.unmock('./useOnlineStatus');

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function wake() {
  act(() => {
    for (const [callback] of vi.mocked(window.gitify.onSystemWake).mock.calls) {
      callback();
    }
  });
}

function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchIntervalInBackground: true } },
  });
  return renderHook(
    () => {
      useOnlineStatus();
      const host = useNotificationsHost();
      const reader = useNotifications();
      return { host, reader };
    },
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
}

const success = async () => Response.json([], { headers: { 'x-poll-interval': '120' } });
const disconnected = new TypeError('Failed to fetch');

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(window.gitify.onSystemWake).mockClear();
  vi.spyOn(logger, 'rendererLogError').mockImplementation(vi.fn());
  useAccountsStore.setState({ accounts: [mockGitHubCloudAccount] });
  useSettingsStore.setState({ fetchInterval: 60_000 });
  vi.mocked(fetch).mockImplementation(success);
});

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
  clearServerPollIntervals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('recovers in a hidden window and resumes the server poll interval', async () => {
  focusManager.setFocused(false);
  const { result } = mount();
  await advance(100);
  expect(result.current.host.status).toBe('success');
  vi.mocked(fetch).mockClear().mockRejectedValueOnce(disconnected);
  wake();
  await advance(4_900);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(result.current.host.status).toBe('loading');
  expect(result.current.reader.globalError).toBeUndefined();
  await advance(200);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(result.current.reader.status).toBe('success');
  await advance(119_800);
  expect(fetch).toHaveBeenCalledTimes(2);
  await advance(200);
  expect(fetch).toHaveBeenCalledTimes(3);
});

it('bounds retries even across a duplicate wake', async () => {
  const { result } = mount();
  await advance(100);
  vi.mocked(fetch).mockClear().mockRejectedValue(disconnected);
  wake();
  await advance(12_000);
  wake();
  await advance(17_900);
  expect(result.current.reader.status).toBe('loading');
  await advance(200);
  expect(result.current.host.status).toBe('error');
  expect(result.current.reader.globalError?.type).toBe('NETWORK');
  await advance(10_000);
  expect(fetch).toHaveBeenCalledTimes(6);
  expect(logger.rendererLogError).toHaveBeenCalledTimes(1);
});

it('stops hiding a cached error if the reconnect request stalls', async () => {
  vi.mocked(fetch)
    .mockRejectedValueOnce(disconnected)
    .mockReturnValue(new Promise(() => {}));
  const { result } = mount();
  await advance(100);
  expect(result.current.host.status).toBe('error');
  act(() => onlineManager.setOnline(false));
  expect(result.current.host.status).toBe('offline');
  act(() => onlineManager.setOnline(true));
  await advance(100);
  expect(result.current.host.status).toBe('loading');
  await advance(30_000);
  expect(result.current.reader.status).toBe('error');
  expect(fetch).toHaveBeenCalledTimes(2);
});

it.each([
  [mockGitHubCloudAccount, 429],
  [mockGitLabAccount, 401],
  [mockGiteaAccount, 403],
  [mockGitHubCloudAccount, 500],
] as const)('does not retry HTTP errors after wake (%#)', async (account, status) => {
  useAccountsStore.setState({ accounts: [account] });
  const { result } = mount();
  await advance(100);
  vi.mocked(fetch)
    .mockClear()
    .mockImplementation(async () =>
      Response.json({ message: 'refused' }, { status, headers: { 'retry-after': '120' } }),
    );
  wake();
  await advance(10_100);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(result.current.host.status).toBe('error');
});

it('explains a GitHub IP allow list denial and clears it on a successful refresh', async () => {
  vi.mocked(fetch).mockImplementationOnce(async () =>
    Response.json(
      {
        message:
          "The 'example' organization has an IP allow list enabled, and your IP address is not permitted to access this resource.",
      },
      { status: 403 },
    ),
  );
  const { result } = mount();
  await advance(100);
  expect(result.current.reader.globalError?.type).toBe('IP_ALLOWLIST');
  expect(result.current.reader.globalError?.descriptions.join(' ')).toContain('VPN');
  expect(fetch).toHaveBeenCalledOnce();

  await act(async () => result.current.reader.refetchNotifications());
  await advance(100);
  expect(result.current.reader.status).toBe('success');
  expect(result.current.reader.globalError).toBeUndefined();
});

it('keeps a partial success visible without retrying either account', async () => {
  useAccountsStore.setState({ accounts: [mockGitHubCloudAccount, mockGiteaAccount] });
  const { result } = mount();
  await advance(100);
  vi.mocked(fetch).mockClear().mockRejectedValueOnce(disconnected);
  wake();
  await advance(10_100);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(result.current.reader.status).toBe('success');
  expect(result.current.reader.notifications.filter((group) => group.error)).toHaveLength(1);
});

it('refreshes fresh data when wake is the first signal that connectivity returned', async () => {
  const { result } = mount();
  await advance(100);
  act(() => onlineManager.setOnline(false));
  expect(result.current.reader.status).toBe('offline');
  vi.mocked(fetch).mockClear().mockRejectedValueOnce(disconnected);
  wake();
  await advance(5_100);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(result.current.reader.status).toBe('success');
});

it('pauses while offline and resumes on reconnect after a failed wake', async () => {
  useAccountsStore.setState({ accounts: [mockGiteaAccount] });
  const { result } = mount();
  await advance(100);
  vi.mocked(fetch)
    .mockClear()
    .mockRejectedValueOnce(disconnected)
    .mockRejectedValueOnce(disconnected);
  wake();
  await advance(100);
  expect(result.current.host.status).toBe('loading');
  act(() => onlineManager.setOnline(false));
  await advance(6_000);
  expect(result.current.host.status).toBe('offline');
  expect(fetch).toHaveBeenCalledTimes(1);
  act(() => onlineManager.setOnline(true));
  await advance(100);
  expect(result.current.host.status).toBe('loading');
  await advance(5_000);
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(result.current.host.status).toBe('success');
});

it.each([new DOMException('Cancelled', 'AbortError'), new TypeError('Invalid data')])(
  'does not retry $name unrelated to transport',
  async (error) => {
    const { result } = mount();
    await advance(100);
    vi.mocked(fetch).mockClear().mockRejectedValue(error);
    wake();
    await advance(10_100);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(result.current.host.status).toBe('error');
  },
);

it('respects a rate limit received by a request that spans a reconnect', async () => {
  const { result } = mount();
  await advance(100);
  const poll = Promise.withResolvers<Response>();
  vi.mocked(fetch).mockClear().mockReturnValueOnce(poll.promise);
  wake();
  await advance(100);
  act(() => onlineManager.setOnline(false));
  act(() => onlineManager.setOnline(true));
  poll.resolve(
    Response.json({ message: 'refused' }, { status: 429, headers: { 'retry-after': '120' } }),
  );
  await advance(10_100);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(result.current.reader.status).toBe('error');
});

it.each([mockGitHubCloudAccount, mockGitLabAccount, mockGiteaAccount])(
  'does not restart $forge pagination after a later page fails',
  async (account) => {
    useAccountsStore.setState({ accounts: [account] });
    useSettingsStore.setState({ fetchAllNotifications: true });
    const { result } = mount();
    await advance(100);
    vi.mocked(fetch)
      .mockClear()
      .mockResolvedValueOnce(
        Response.json(Array(100).fill({}), {
          headers: {
            link: '<https://api.github.com/notifications?page=2>; rel="next"',
            'x-poll-interval': '120',
          },
        }),
      )
      .mockRejectedValue(disconnected);
    wake();
    await advance(10_100);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(result.current.reader.status).toBe('error');
  },
);

it('keeps the normal interval when GitLab returned pending items before the done request failed', async () => {
  useAccountsStore.setState({ accounts: [mockGitLabAccount] });
  useSettingsStore.setState({ fetchReadNotifications: true, fetchAllNotifications: false });
  const { result } = mount();
  await advance(100);
  vi.mocked(fetch)
    .mockClear()
    .mockResolvedValueOnce(Response.json([]))
    .mockRejectedValue(disconnected);
  wake();
  await advance(10_100);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(result.current.reader.status).toBe('error');
});

it('ignores unlock after resume has already returned a rate limit', async () => {
  const { result } = mount();
  await advance(100);
  vi.mocked(fetch)
    .mockClear()
    .mockResolvedValueOnce(Response.json({}, { status: 429, headers: { 'retry-after': '120' } }));
  wake();
  await advance(2_000);
  expect(result.current.reader.status).toBe('error');
  wake();
  await advance(5_100);
  expect(fetch).toHaveBeenCalledTimes(1);
});
