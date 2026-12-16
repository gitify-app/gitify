import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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

function expectInactiveAuthorization() {
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(screen.queryByTestId('device-user-code')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^Open / })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Copy link' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
}

describe('renderer/routes/github/DeviceFlowAuthorize.tsx', () => {
  const copyToClipboardSpy = vi.spyOn(comms, 'copyToClipboard').mockResolvedValue();
  const openExternalLinkSpy = vi.spyOn(comms, 'openExternalLink').mockImplementation(vi.fn());

  it('shows each active stage without restarting initialization or polling', async () => {
    const start = Promise.withResolvers<DeviceFlowSession>();
    const poll = Promise.withResolvers<Token | null>();
    const complete = Promise.withResolvers<void>();
    const loginWithDeviceFlowStart = vi.fn().mockReturnValue(start.promise);
    const loginWithDeviceFlowPoll = vi.fn().mockReturnValue(poll.promise);
    const loginWithDeviceFlowComplete = vi.fn().mockReturnValue(complete.promise);

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart,
      loginWithDeviceFlowPoll,
      loginWithDeviceFlowComplete,
    });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(loginWithDeviceFlowStart).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('device-scope-full'));
    expect(screen.getByRole('status')).toHaveTextContent('Initializing authentication...');
    expect(screen.queryByTestId('device-user-code')).not.toBeInTheDocument();
    expect(loginWithDeviceFlowPoll).not.toHaveBeenCalled();

    await act(async () => start.resolve(createSession()));
    expect(screen.getByRole('status')).toHaveTextContent('Waiting for authorization...');
    expect(screen.getByTestId('device-user-code')).toHaveTextContent('USER-1234');
    expect(loginWithDeviceFlowStart).toHaveBeenCalledTimes(1);
    expect(loginWithDeviceFlowPoll).toHaveBeenCalledTimes(1);

    await act(async () => poll.resolve('access-token' as Token));
    expect(screen.getByRole('status')).toHaveTextContent('Setting up your account...');
    expect(screen.queryByTestId('device-user-code')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Open / })).not.toBeInTheDocument();
    expect(screen.queryByText('Waiting for authorization...')).not.toBeInTheDocument();
    expect(loginWithDeviceFlowStart).toHaveBeenCalledTimes(1);
    expect(loginWithDeviceFlowPoll).toHaveBeenCalledTimes(1);
    expect(loginWithDeviceFlowComplete).toHaveBeenCalledTimes(1);
    expect(navigateMock).not.toHaveBeenCalled();

    await act(async () => complete.resolve());
    expectInactiveAuthorization();
    expect(navigateMock).toHaveBeenCalledExactlyOnceWith('/');
    expect(loginWithDeviceFlowPoll).toHaveBeenCalledTimes(1);
  });

  it.each(['built-in', 'custom'] as const)(
    'keeps %s authorization waiting static and actionable',
    async (method) => {
      const session = createSession();
      const clientId = method === 'custom' ? session.clientId : undefined;
      const poll = Promise.withResolvers<Token | null>();
      const loginWithDeviceFlowPoll = vi.fn().mockReturnValue(poll.promise);

      renderWithProviders(<GitHubDeviceFlowAuthorize clientId={clientId} />, {
        loginWithDeviceFlowStart: vi.fn().mockResolvedValue(session),
        loginWithDeviceFlowPoll,
      });

      await userEvent.click(screen.getByTestId('device-scope-full'));
      await screen.findByTestId('device-user-code');
      await act(async () => poll.resolve(null));

      expect(screen.getByRole('status')).toHaveTextContent('Waiting for authorization...');
      expect(screen.getByRole('status').querySelector('.animate-spin')).toBeNull();
      expect(screen.getByRole('button', { name: 'Copy device code' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Open GitHub.com' })).toBeInTheDocument();
      expect(loginWithDeviceFlowPoll).toHaveBeenCalledTimes(1);
    },
  );

  it('should render scope choice buttons', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
    });

    expect(screen.getByText('Receive notifications for:')).toBeInTheDocument();
    expect(screen.getByText("Authorize Gitify's OAuth App")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Public Limited/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Public and Private/ })).toBeInTheDocument();

    // Device flow should not start until user makes a choice
    expect(loginWithDeviceFlowStartMock).not.toHaveBeenCalled();
  });

  it('should start device flow with public scope when clicking Public', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
    });

    await userEvent.click(screen.getByRole('button', { name: /^Public Limited/ }));

    expect(loginWithDeviceFlowStartMock).toHaveBeenCalledWith(
      'github',
      'github.com',
      ['notifications', 'read:user', 'public_repo'],
      undefined,
    );

    await screen.findByTestId('device-user-code');
    expect(screen.getByRole('button', { name: /^Open / })).toBeInTheDocument();

    // Verify auto-copy and auto-open were called
    expect(copyToClipboardSpy).toHaveBeenCalledWith('USER-1234');
    expect(openExternalLinkSpy).toHaveBeenCalledWith('https://github.com/login/device');
  });

  it('should start device flow with full scope when clicking Public and Private', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
    });

    await userEvent.click(screen.getByRole('button', { name: /Public and Private/ }));

    expect(loginWithDeviceFlowStartMock).toHaveBeenCalledWith(
      'github',
      'github.com',
      ['notifications', 'read:user', 'repo'],
      undefined,
    );

    await screen.findByTestId('device-user-code');
  });

  it('should show status indicators after device flow starts', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
    });

    await userEvent.click(screen.getByRole('button', { name: /^Public Limited/ }));
    await screen.findByTestId('device-user-code');

    expect(screen.getByText('Code copied to clipboard')).toBeInTheDocument();
    expect(screen.getByText('Continue on GitHub.com')).toBeInTheDocument();
    expect(screen.getByText('Waiting for authorization...')).toBeInTheDocument();
  });

  it('should open browser and copy link via footer buttons', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
    });

    await userEvent.click(screen.getByRole('button', { name: /^Public Limited/ }));
    await screen.findByTestId('device-user-code');

    // Reset spies to isolate button interactions
    openExternalLinkSpy.mockClear();
    copyToClipboardSpy.mockClear();

    await userEvent.click(screen.getByRole('button', { name: /^Open / }));
    expect(openExternalLinkSpy).toHaveBeenCalledWith('https://github.com/login/device');

    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(copyToClipboardSpy).toHaveBeenCalledWith('https://github.com/login/device');
  });

  it('should copy user code to clipboard when clicking copy button', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
    });

    await userEvent.click(screen.getByRole('button', { name: /^Public Limited/ }));
    await screen.findByTestId('device-user-code');

    // Clear the auto-copy call from initialization
    copyToClipboardSpy.mockClear();

    await userEvent.click(screen.getByRole('button', { name: 'Copy device code' }));

    expect(copyToClipboardSpy).toHaveBeenCalledWith('USER-1234');
  });

  it('should handle device flow errors during initialization', async () => {
    const rendererLogErrorSpy = vi.spyOn(logger, 'rendererLogError').mockImplementation(vi.fn());
    const loginWithDeviceFlowStartMock = vi.fn().mockRejectedValueOnce(new Error('Network error'));

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
    });

    await userEvent.click(screen.getByRole('button', { name: /Public and Private/ }));

    await screen.findByText(/Failed to start authentication/);
    expect(rendererLogErrorSpy).toHaveBeenCalledTimes(1);
    expectInactiveAuthorization();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(navigateMock).toHaveBeenCalledExactlyOnceWith(-1);
  });

  it('keeps authorization usable when copying fails', async () => {
    copyToClipboardSpy.mockRejectedValueOnce(new Error('Clipboard unavailable'));
    const loginWithDeviceFlowPoll = vi.fn().mockResolvedValue(null);
    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: vi.fn().mockResolvedValue(createSession()),
      loginWithDeviceFlowPoll,
    });

    await userEvent.click(screen.getByTestId('device-scope-full'));
    expect(screen.getByTestId('device-user-code')).toHaveTextContent('USER-1234');
    expect(screen.queryByText('Code copied to clipboard')).not.toBeInTheDocument();
    expect(screen.queryByTestId('login-errors')).not.toBeInTheDocument();
    expect(openExternalLinkSpy).toHaveBeenCalledExactlyOnceWith('https://github.com/login/device');
    expect(loginWithDeviceFlowPoll).toHaveBeenCalledTimes(1);

    copyToClipboardSpy.mockRejectedValueOnce(new Error('Clipboard unavailable'));
    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(screen.getByText('https://github.com/login/device')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Copy device code' }));
    expect(screen.getByText('Code copied to clipboard')).toBeInTheDocument();
  });

  it('starts polling without waiting for a stalled clipboard write', async () => {
    const pending = Promise.withResolvers<void>();
    copyToClipboardSpy.mockReturnValueOnce(pending.promise);
    const loginWithDeviceFlowPoll = vi.fn().mockResolvedValue(null);
    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: vi.fn().mockResolvedValue(createSession()),
      loginWithDeviceFlowPoll,
    });
    await userEvent.click(screen.getByTestId('device-scope-full'));
    expect(loginWithDeviceFlowPoll).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    await act(async () => pending.resolve());
    expect(screen.getByText('Link copied to clipboard')).toBeInTheDocument();
    expect(screen.queryByText('Code copied to clipboard')).not.toBeInTheDocument();
  });

  it('preserves actionable initialization guidance for a custom app', async () => {
    vi.spyOn(logger, 'rendererLogError').mockImplementation(vi.fn());
    const error = Object.create(RequestError.prototype);
    error.response = { data: { error: 'device_flow_disabled' } };

    renderWithProviders(
      <GitHubDeviceFlowAuthorize
        clientId={'custom-id' as ClientID}
        hostname={'github.example.com' as Hostname}
      />,
      { loginWithDeviceFlowStart: vi.fn().mockRejectedValue(error) },
    );

    await userEvent.click(screen.getByTestId('device-scope-full'));
    expect(await screen.findByTestId('login-errors')).toHaveTextContent(
      'https://github.example.com/settings/developers',
    );
    expectInactiveAuthorization();
  });

  it('shows an inactive setup failure when account completion rejects', async () => {
    vi.spyOn(logger, 'rendererLogError').mockImplementation(vi.fn());
    const complete = Promise.withResolvers<void>();

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: vi.fn().mockResolvedValue(createSession()),
      loginWithDeviceFlowPoll: vi.fn().mockResolvedValue('access-token'),
      loginWithDeviceFlowComplete: vi.fn().mockReturnValue(complete.promise),
    });

    await userEvent.click(screen.getByTestId('device-scope-full'));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Setting up your account...'),
    );
    await act(async () => complete.reject(new Error('Profile lookup failed')));

    expect(screen.getByTestId('login-errors')).toHaveTextContent(
      'Failed to set up your account. Please start again.',
    );
    expectInactiveAuthorization();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('should navigate back on cancel from scope choice', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(navigateMock).toHaveBeenCalledWith(-1);
  });

  it('should complete login when poll returns a token', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });
    const loginWithDeviceFlowPollMock = vi.fn().mockResolvedValueOnce('access-token');
    const loginWithDeviceFlowCompleteMock = vi.fn().mockResolvedValueOnce(undefined);

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
      loginWithDeviceFlowPoll: loginWithDeviceFlowPollMock,
      loginWithDeviceFlowComplete: loginWithDeviceFlowCompleteMock,
    });

    await userEvent.click(screen.getByRole('button', { name: /^Public Limited/ }));

    await waitFor(() => {
      expect(loginWithDeviceFlowPollMock).toHaveBeenCalledTimes(1);
      expect(loginWithDeviceFlowCompleteMock).toHaveBeenCalledWith(
        'github',
        'access-token',
        'github.com',
        undefined,
      );
      expect(navigateMock).toHaveBeenCalledWith('/');
    });
  });

  it('should show an error when device flow poll fails', async () => {
    const rendererLogErrorSpy = vi.spyOn(logger, 'rendererLogError').mockImplementation(vi.fn());
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });
    const loginWithDeviceFlowPollMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('authorization denied'));

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
      loginWithDeviceFlowPoll: loginWithDeviceFlowPollMock,
    });

    await userEvent.click(screen.getByRole('button', { name: /^Public Limited/ }));

    await waitFor(() => {
      expect(screen.getByText('Authentication failed. Please try again.')).toBeInTheDocument();
      expect(rendererLogErrorSpy).toHaveBeenCalled();
    });
    expectInactiveAuthorization();
  });

  it('should show an error when the device code expires before authorization', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.com',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.com/login/device',
      intervalSeconds: 5,
      // Already expired so the poll loop exits immediately.
      expiresAt: Date.now() - 1000,
    });
    const loginWithDeviceFlowPollMock = vi.fn();

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
      loginWithDeviceFlowPoll: loginWithDeviceFlowPollMock,
    });

    await userEvent.click(screen.getByRole('button', { name: /^Public Limited/ }));

    await waitFor(() => {
      expect(screen.getByText('Device code expired. Please start again.')).toBeInTheDocument();
      expect(loginWithDeviceFlowPollMock).not.toHaveBeenCalled();
    });
    expectInactiveAuthorization();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(navigateMock).toHaveBeenCalledExactlyOnceWith(-1);
  });

  it('should pass the re-auth account hostname into device flow start', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.enterprise.example',
      clientId: 'test-id',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.enterprise.example/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });

    renderWithProviders(<GitHubDeviceFlowAuthorize />, {
      loginWithDeviceFlowStart: loginWithDeviceFlowStartMock,
      loginWithDeviceFlowPoll: vi.fn().mockResolvedValueOnce(null),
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

    await userEvent.click(screen.getByRole('button', { name: /Public and Private/ }));

    expect(loginWithDeviceFlowStartMock).toHaveBeenCalledWith(
      'github',
      'github.enterprise.example',
      ['notifications', 'read:user', 'repo'],
      undefined,
    );
  });

  it('threads a custom client ID and hostname through the device flow', async () => {
    const loginWithDeviceFlowStartMock = vi.fn().mockResolvedValueOnce({
      hostname: 'github.example.com',
      clientId: 'CUSTOM_CLIENT_ID_123',
      deviceCode: 'device-code',
      userCode: 'USER-1234',
      verificationUri: 'https://github.example.com/login/device',
      intervalSeconds: 5,
      expiresAt: Date.now() + 900000,
    });

    renderWithProviders(
      <GitHubDeviceFlowAuthorize
        clientId={'CUSTOM_CLIENT_ID_123' as ClientID}
        hostname={'github.example.com' as Hostname}
      />,
      { loginWithDeviceFlowStart: loginWithDeviceFlowStartMock },
    );

    await userEvent.click(screen.getByTestId('device-scope-full'));

    expect(loginWithDeviceFlowStartMock).toHaveBeenCalledWith(
      'github',
      'github.example.com',
      ['notifications', 'read:user', 'repo'],
      'CUSTOM_CLIENT_ID_123',
    );
  });

  it('should open the revoke-access developer settings link', async () => {
    renderWithProviders(<GitHubDeviceFlowAuthorize />);

    await userEvent.click(screen.getByTitle('GitHub → Developer Settings'));

    expect(openExternalLinkSpy).toHaveBeenCalledWith(
      expect.stringContaining('/settings/connections/applications/'),
    );
  });
});
