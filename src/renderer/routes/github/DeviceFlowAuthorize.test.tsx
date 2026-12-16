import { act, cleanup, fireEvent, screen } from '@testing-library/react';

import { RequestError } from '@octokit/request-error';

import { navigateMock, renderWithProviders } from '../../__helpers__/test-utils';
import { mockGitifyOAuthAppAccount } from '../../__mocks__/account-mocks';

import type { ClientID, Hostname, Token } from '../../types';
import type { DeviceFlowSession } from '../../utils/auth/types';

import * as logger from '../../utils/core/logger';
import * as comms from '../../utils/system/comms';
import { GitHubDeviceFlowAuthorize } from './DeviceFlowAuthorize';

function createSession(): DeviceFlowSession {
  return {
    hostname: 'github.com' as Hostname,
    clientId: 'test-id' as ClientID,
    deviceCode: 'device-code',
    userCode: 'USER-1234',
    verificationUri: 'https://github.com/login/device',
    intervalSeconds: 5,
    expiresAt: Date.now() + 900000,
  };
}

async function click(element: HTMLElement) {
  await act(async () => {
    fireEvent.click(element);
  });
}

function expectInactiveAuthorization() {
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(screen.queryByTestId('device-user-code')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^Open / })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Copy link' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
}

describe('renderer/routes/github/DeviceFlowAuthorize.tsx', () => {
  const copy = vi.spyOn(comms, 'copyToClipboard').mockResolvedValue();
  const open = vi.spyOn(comms, 'openExternalLink').mockImplementation(vi.fn());
  const log = vi.spyOn(logger, 'rendererLogError').mockImplementation(vi.fn());
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });
  const advance = async (ms = 5000) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  it('renders scope choices without starting authorization and can cancel', async () => {
    const start = vi.fn();
    renderWithProviders(<GitHubDeviceFlowAuthorize />, { loginWithDeviceFlowStart: start });
    expect(screen.getByText('Receive notifications for:')).toBeInTheDocument();
    expect(screen.getByText("Authorize Gitify's OAuth App")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Public Limited/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Public and Private/ })).toBeInTheDocument();
    expect(start).not.toHaveBeenCalled();
    await click(screen.getByRole('button', { name: 'Cancel' }));
    expect(navigateMock).toHaveBeenCalledExactlyOnceWith(-1);
  });

  it.each([
    ['public', /^Public Limited/, ['notifications', 'read:user', 'public_repo']],
    ['full', /Public and Private/, ['notifications', 'read:user', 'repo']],
  ] as const)(
    'starts with %s scope, copies the code, and opens the browser',
    async (_choice, name, scopes) => {
      const start = vi.fn().mockResolvedValue(createSession());
      renderWithProviders(<GitHubDeviceFlowAuthorize />, { loginWithDeviceFlowStart: start });
      await click(screen.getByRole('button', { name }));
      expect(start).toHaveBeenCalledWith(
        'github',
        'github.com',
        scopes,
        undefined,
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
      expect(screen.getByTestId('device-user-code')).toHaveTextContent('USER-1234');
      expect(copy).toHaveBeenCalledExactlyOnceWith('USER-1234');
      expect(open).toHaveBeenCalledExactlyOnceWith('https://github.com/login/device');
    },
  );

  it('shows each active stage without restarting initialization or polling', async () => {
    const start = Promise.withResolvers<DeviceFlowSession>();
    const poll = Promise.withResolvers<Token | null>();
    const complete = Promise.withResolvers<void>();
    const startMock = vi.fn().mockReturnValue(start.promise);
    const pollMock = vi.fn().mockReturnValue(poll.promise);
    const completeMock = vi.fn().mockReturnValue(complete.promise);
    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: startMock,
      loginWithDeviceFlowPoll: pollMock,
      loginWithDeviceFlowComplete: completeMock,
    });
    await click(screen.getByTestId('device-scope-full'));
    expect(screen.getByRole('status')).toHaveTextContent('Initializing authentication...');
    await act(async () => start.resolve(createSession()));
    expect(screen.getByRole('status')).toHaveTextContent('Waiting for authorization...');
    expect(pollMock).not.toHaveBeenCalled();
    await advance();
    await act(async () => poll.resolve('access-token' as Token));
    expect(screen.getByRole('status')).toHaveTextContent('Setting up your account...');
    expect(screen.queryByTestId('device-user-code')).not.toBeInTheDocument();
    expect(screen.queryByText('Waiting for authorization...')).not.toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
    await act(async () => complete.resolve());
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(navigateMock).toHaveBeenCalledExactlyOnceWith('/');
    expect(startMock).toHaveBeenCalledTimes(1);
    expect(pollMock).toHaveBeenCalledTimes(1);
    expect(completeMock).toHaveBeenCalledExactlyOnceWith(
      'github',
      'access-token',
      'github.com',
      undefined,
      expect.objectContaining({ signal: expect.any(AbortSignal), onCommit: expect.any(Function) }),
    );
  });

  it.each(['built-in', 'custom'] as const)(
    'keeps %s authorization static with working copy/open actions',
    async (method) => {
      const clientId = method === 'custom' ? ('custom-id' as ClientID) : undefined;
      const poll = vi.fn().mockResolvedValue(null);
      renderWithProviders(<GitHubDeviceFlowAuthorize clientId={clientId} />, {
        loginWithDeviceFlowStart: vi.fn().mockResolvedValue(createSession()),
        loginWithDeviceFlowPoll: poll,
      });
      await click(screen.getByTestId('device-scope-full'));
      await advance();
      expect(screen.getByRole('status')).toHaveTextContent('Waiting for authorization...');
      expect(screen.getByRole('status').querySelector('.animate-spin')).toBeNull();
      expect(screen.getByText('Code copied to clipboard')).toBeInTheDocument();
      expect(screen.getByText('Continue on GitHub.com')).toBeInTheDocument();
      copy.mockClear();
      open.mockClear();
      await click(screen.getByRole('button', { name: 'Copy device code' }));
      expect(copy).toHaveBeenLastCalledWith('USER-1234');
      await click(screen.getByRole('button', { name: 'Copy link' }));
      expect(copy).toHaveBeenLastCalledWith('https://github.com/login/device');
      await click(screen.getByRole('button', { name: 'Open GitHub.com' }));
      expect(open).toHaveBeenCalledExactlyOnceWith('https://github.com/login/device');
      expect(poll).toHaveBeenCalledTimes(1);
    },
  );

  it('keeps authorization usable when copying fails', async () => {
    copy.mockRejectedValueOnce(new Error('Clipboard unavailable'));
    const loginWithDeviceFlowPoll = vi.fn().mockResolvedValue(null);
    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: vi.fn().mockResolvedValue(createSession()),
      loginWithDeviceFlowPoll,
    });

    await click(screen.getByTestId('device-scope-full'));
    expect(screen.getByTestId('device-user-code')).toHaveTextContent('USER-1234');
    expect(screen.queryByText('Code copied to clipboard')).not.toBeInTheDocument();
    expect(screen.queryByTestId('login-errors')).not.toBeInTheDocument();
    expect(open).toHaveBeenCalledExactlyOnceWith('https://github.com/login/device');
    expect(log).not.toHaveBeenCalled();
    await advance();
    expect(loginWithDeviceFlowPoll).toHaveBeenCalledTimes(1);

    copy.mockRejectedValueOnce(new Error('Clipboard unavailable'));
    await click(screen.getByRole('button', { name: 'Copy link' }));
    expect(screen.getByText('https://github.com/login/device')).toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Copy device code' }));
    expect(screen.getByText('Code copied to clipboard')).toBeInTheDocument();
  });

  it('exposes the link while copying and announces the result in place', async () => {
    const pending = Promise.withResolvers<void>();
    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: vi.fn().mockResolvedValue(createSession()),
    });
    await click(screen.getByTestId('device-scope-full'));
    copy.mockReturnValueOnce(pending.promise);
    await click(screen.getByRole('button', { name: 'Copy link' }));
    const link = screen.getByText('https://github.com/login/device');
    const feedback = link.closest('[aria-live="polite"]');
    expect(feedback).toBeInTheDocument();
    expect(link).toHaveClass('select-text');
    await act(async () => pending.resolve());
    expect(feedback).toHaveTextContent('Link copied to clipboard');
    expect(link).not.toBeInTheDocument();
  });

  it('starts polling without waiting for a stalled clipboard write', async () => {
    const pending = Promise.withResolvers<void>();
    copy.mockReturnValueOnce(pending.promise);
    const loginWithDeviceFlowPoll = vi.fn().mockResolvedValue(null);
    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: vi.fn().mockResolvedValue(createSession()),
      loginWithDeviceFlowPoll,
    });
    await click(screen.getByTestId('device-scope-full'));
    await advance();
    expect(loginWithDeviceFlowPoll).toHaveBeenCalledTimes(1);
    await click(screen.getByRole('button', { name: 'Copy link' }));
    await act(async () => pending.resolve());
    expect(screen.getByText('Link copied to clipboard')).toBeInTheDocument();
    expect(screen.queryByText('Code copied to clipboard')).not.toBeInTheDocument();
  });

  it.each(['initialization', 'authorization', 'setup', 'expiry'] as const)(
    'renders inactive %s feedback and Cancel',
    async (stage) => {
      const start = vi.fn().mockResolvedValue(createSession());
      const poll = vi.fn().mockResolvedValue(null);
      const complete = vi.fn();
      const expected = {
        initialization: 'Failed to start authentication. Please try again.',
        authorization: 'Authentication failed. Please try again.',
        setup: 'Failed to set up your account. Please start again.',
        expiry: 'Device code expired. Please start again.',
      }[stage];
      if (stage === 'initialization') {
        start.mockRejectedValueOnce(new Error('Network error'));
      }
      if (stage === 'authorization') {
        poll.mockRejectedValueOnce(new Error('Access denied'));
      }
      if (stage === 'setup') {
        poll.mockResolvedValueOnce('token');
        complete.mockRejectedValueOnce(new Error('Profile lookup failed'));
      }
      if (stage === 'expiry') {
        start.mockResolvedValueOnce({ ...createSession(), expiresAt: Date.now() - 1 });
      }
      renderWithProviders(<GitHubDeviceFlowAuthorize />, {
        loginWithDeviceFlowStart: start,
        loginWithDeviceFlowPoll: poll,
        loginWithDeviceFlowComplete: complete,
      });
      await click(screen.getByTestId('device-scope-full'));
      await advance();
      expect(screen.getByTestId('login-errors')).toHaveTextContent(expected);
      expectInactiveAuthorization();
      await click(screen.getByRole('button', { name: 'Cancel' }));
      expect(navigateMock).toHaveBeenCalledExactlyOnceWith(-1);
    },
  );

  it('keeps feedback for the new code when an earlier copy resolves after retry', async () => {
    const pending = Promise.withResolvers<void>();
    copy
      .mockReturnValueOnce(pending.promise)
      .mockRejectedValueOnce(new Error('Clipboard unavailable'));
    const start = vi
      .fn()
      .mockResolvedValueOnce({ ...createSession(), expiresAt: Date.now() + 1000 })
      .mockResolvedValueOnce({ ...createSession(), userCode: 'NEW-CODE' });
    renderWithProviders(<GitHubDeviceFlowAuthorize />, { loginWithDeviceFlowStart: start });
    await click(screen.getByTestId('device-scope-full'));
    await advance(1000);
    expectInactiveAuthorization();
    await click(screen.getByRole('button', { name: 'Retry' }));
    await act(async () => pending.resolve());
    expect(screen.getByTestId('device-user-code')).toHaveTextContent('NEW-CODE');
    expect(screen.getByText('Enter the code above manually.')).toBeInTheDocument();
    expect(screen.queryByText('Code copied to clipboard')).not.toBeInTheDocument();
  });

  it('preserves custom-app initialization guidance and retries a fresh session', async () => {
    const error = Object.create(RequestError.prototype);
    error.response = { data: { error: 'device_flow_disabled' } };
    const start = vi
      .fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce({ ...createSession(), userCode: 'NEW-CODE' });
    renderWithProviders(
      <GitHubDeviceFlowAuthorize
        clientId={'custom-id' as ClientID}
        hostname={'github.example.com' as Hostname}
      />,
      { loginWithDeviceFlowStart: start },
    );
    await click(screen.getByTestId('device-scope-full'));
    expect(screen.getByTestId('login-errors')).toHaveTextContent(
      'https://github.example.com/settings/developers',
    );
    expectInactiveAuthorization();
    await click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.queryByTestId('login-errors')).not.toBeInTheDocument();
    expect(screen.getByTestId('device-user-code')).toHaveTextContent('NEW-CODE');
    expect(start).toHaveBeenCalledTimes(2);
    expect(start.mock.calls[1].slice(0, 4)).toEqual([
      'github',
      'github.example.com',
      ['notifications', 'read:user', 'repo'],
      'custom-id',
    ]);
  });

  it.each(['initialization', 'authorization', 'setup'] as const)(
    'shows retryable %s timeout feedback',
    async (stage) => {
      const never = new Promise<never>(() => {});
      const start = vi.fn().mockResolvedValue(createSession());
      const poll = vi.fn().mockReturnValue(never);
      const complete = vi.fn().mockReturnValue(never);
      if (stage === 'initialization') {
        start.mockReturnValueOnce(never);
      }
      if (stage === 'setup') {
        poll.mockResolvedValueOnce('token');
      }
      renderWithProviders(<GitHubDeviceFlowAuthorize />, {
        loginWithDeviceFlowStart: start,
        loginWithDeviceFlowPoll: poll,
        loginWithDeviceFlowComplete: complete,
      });
      await click(screen.getByTestId('device-scope-full'));
      await advance(stage === 'setup' ? 65000 : 35000);
      expect(screen.getByTestId('login-errors')).toHaveTextContent('timed out');
      expectInactiveAuthorization();
      expect(navigateMock).not.toHaveBeenCalled();
    },
  );

  it('uses the re-authentication hostname and opens its settings link', async () => {
    const start = vi.fn().mockResolvedValue(createSession());
    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: start,
      initialEntries: [
        {
          pathname: '/login/github/device-flow',
          state: {
            account: {
              ...mockGitifyOAuthAppAccount,
              hostname: 'github.enterprise.example' as Hostname,
            },
          },
        },
      ],
    });
    await click(screen.getByTitle('GitHub → Developer Settings'));
    expect(open).toHaveBeenCalledWith(
      expect.stringContaining(
        'https://github.enterprise.example/settings/connections/applications/',
      ),
    );
    await click(screen.getByTestId('device-scope-full'));
    expect(start.mock.calls[0][1]).toBe('github.enterprise.example');
  });
});
