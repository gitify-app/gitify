import type { ClientID, Hostname } from '../../../types';
import type { DeviceFlowSession } from '../../auth/types';

import { DeviceFlowExpiredError } from '../../auth/lifecycle';
import * as logger from '../../core/logger';
import { pollGitHubDeviceFlow, startGitHubDeviceFlow } from './flows';

const deviceResponse = {
  device_code: 'device-code',
  user_code: 'USER-CODE',
  verification_uri: 'https://github.example.com/login/device',
  interval: 5,
  expires_in: 900,
};
const tokenResponse = { access_token: 'test-token', scope: 'notifications', token_type: 'bearer' };
const session: DeviceFlowSession = {
  hostname: 'github.example.com' as Hostname,
  clientId: 'custom-client' as ClientID,
  deviceCode: 'device-code',
  userCode: 'USER-CODE',
  verificationUri: deviceResponse.verification_uri,
  intervalSeconds: 5,
  expiresAt: Date.now() + 900000,
};

describe('device-flow HTTP transport', () => {
  const logError = vi.spyOn(logger, 'rendererLogError').mockImplementation(vi.fn());

  it('sends the custom host, client, scopes, and signal to fetch', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json(deviceResponse));
    vi.stubGlobal('fetch', fetchMock);
    const signal = new AbortController().signal;

    await startGitHubDeviceFlow(session.hostname, ['notifications'], session.clientId, { signal });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toEqual(expect.stringContaining('github.example.com'));
    expect(JSON.parse(init?.body as string)).toMatchObject({
      client_id: 'custom-client',
      scope: 'notifications',
    });
    expect(init?.signal).toBe(signal);
  });

  describe.each(['start', 'poll'] as const)('%s cancellation', (operation) => {
    it.each(['headers', 'body'] as const)(
      'aborts pending %s and keeps subsequent requests independent',
      async (stage) => {
        const entered = Promise.withResolvers<void>();
        const pending = Promise.withResolvers<Response>();
        const body = Promise.withResolvers<string>();
        const controller = new AbortController();
        const response = Response.json(operation === 'start' ? deviceResponse : tokenResponse);
        const fetchMock = vi
          .fn<typeof fetch>()
          .mockImplementationOnce(async (_url, init) => {
            const signal = init?.signal;
            expect(signal).toBe(controller.signal);
            if (stage === 'headers') {
              signal?.addEventListener('abort', () => pending.reject(signal.reason), {
                once: true,
              });
              entered.resolve();
              return pending.promise;
            }
            vi.spyOn(response, 'text').mockImplementation(() => {
              signal?.addEventListener('abort', () => body.reject(signal.reason), { once: true });
              entered.resolve();
              return body.promise;
            });
            return response;
          })
          .mockResolvedValueOnce(
            Response.json(operation === 'start' ? deviceResponse : tokenResponse),
          );
        vi.stubGlobal('fetch', fetchMock);
        const run = (signal: AbortSignal) =>
          operation === 'start'
            ? startGitHubDeviceFlow(session.hostname, undefined, session.clientId, { signal })
            : pollGitHubDeviceFlow({ ...session }, { signal });
        const outcome = run(controller.signal).catch((error: unknown) => error);
        await entered.promise;
        controller.abort();
        expect(await outcome).toMatchObject({ name: 'AbortError' });
        expect(logError).not.toHaveBeenCalled();

        const next = new AbortController();
        await run(next.signal);
        expect(fetchMock.mock.calls[1][1]?.signal).toBe(next.signal);
        expect(next.signal.aborted).toBe(false);
      },
    );
  });

  it.each([undefined, 0, -1, null, '5'])('rejects invalid interval %s', async (interval) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ ...deviceResponse, interval })),
    );
    await expect(startGitHubDeviceFlow()).rejects.toThrow('Invalid device authorization timing');
  });

  it.each([undefined, 0, -1, null, '900', 1e308])(
    'rejects invalid expiry %s',
    async (expires_in) => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(Response.json({ ...deviceResponse, expires_in })),
      );
      await expect(startGitHubDeviceFlow()).rejects.toThrow('Invalid device authorization timing');
    },
  );

  it('preserves pending, honors server backoff, and distinguishes expiry', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ error: 'authorization_pending' }))
      .mockResolvedValueOnce(Response.json({ error: 'slow_down', interval: 20 }))
      .mockResolvedValueOnce(Response.json({ error: 'slow_down', interval: 1 }))
      .mockResolvedValueOnce(Response.json({ error: 'expired_token' }));
    vi.stubGlobal('fetch', fetchMock);
    const active = { ...session };

    await expect(pollGitHubDeviceFlow(active)).resolves.toBeNull();
    expect(active.intervalSeconds).toBe(5);
    await pollGitHubDeviceFlow(active);
    expect(active.intervalSeconds).toBe(20);
    await pollGitHubDeviceFlow(active);
    expect(active.intervalSeconds).toBe(25);
    await expect(pollGitHubDeviceFlow(active)).rejects.toBeInstanceOf(DeviceFlowExpiredError);
    expect(logError).not.toHaveBeenCalled();
  });
});
