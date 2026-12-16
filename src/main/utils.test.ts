import path from 'node:path';

import type { Menubar } from 'electron-menubar';

const writeFile = vi.fn((_p: string, _d: unknown, cb: () => void) => cb());
vi.mock('node:fs', () => ({
  default: {
    writeFile: (p: string, d: unknown, cb: () => void) => writeFile(p, d, cb),
  },
  writeFile: (p: string, d: unknown, cb: () => void) => writeFile(p, d, cb),
}));

const homedir = vi.fn(() => '/home/test');
vi.mock('node:os', () => ({
  default: { homedir: () => homedir() },
  homedir: () => homedir(),
}));

vi.mock('electron', () => ({
  app: {
    isPackaged: true,
  } satisfies Pick<Electron.App, 'isPackaged'>,
  shell: {
    openPath: vi.fn(() => Promise.resolve('')),
  } satisfies Pick<Electron.Shell, 'openPath'>,
  dialog: {
    showMessageBoxSync: vi.fn(() => 0),
  } satisfies Pick<Electron.Dialog, 'showMessageBoxSync'>,
}));

const fileGetFileMock = vi.fn(() => ({ path: '/var/log/app/app.log' }));
vi.mock('electron-log', () => ({
  default: {
    transports: {
      file: { getFile: () => fileGetFileMock() },
    },
  },
  transports: {
    file: { getFile: () => fileGetFileMock() },
  },
}));

const logInfoMock = vi.fn();
const logErrorMock = vi.fn();
vi.mock('../shared/logger', () => ({
  logInfo: (...a: unknown[]) => logInfoMock(...a),
  logError: (...a: unknown[]) => logErrorMock(...a),
  toError: (err: unknown) => (err instanceof Error ? err : new Error(String(err))),
}));

import { shell } from 'electron';

import { isDevMode, openLogsDirectory, sanitizeExternalUrl, takeScreenshot } from './utils';

function createMb() {
  return {
    window: {
      capturePage: () => Promise.resolve({ toPNG: () => Buffer.from('image-bytes') }),
    },
  };
}

describe('main/utils', () => {
  beforeEach(() => {
    fileGetFileMock.mockReturnValue({ path: '/var/log/app/app.log' });
  });

  describe('isDevMode', () => {
    it('returns false when app is packaged', () => {
      expect(isDevMode()).toBe(false);
    });
  });

  describe('sanitizeExternalUrl', () => {
    it.each([
      ['https://example.com', 'https://example.com/'],
      ['https://example.com/path?query=1#hash', 'https://example.com/path?query=1#hash'],
      ['http://git.internal:3000/issues/42', 'http://git.internal:3000/issues/42'],
    ])('allows and normalizes %s', (url, expected) => {
      expect(sanitizeExternalUrl(url)).toBe(expected);
    });

    it.each([
      'file:///etc/passwd',
      'javascript:alert(1)',
      'gitify:example',
      'smb://example.com/share',
      '//example.com',
      '/relative/path',
      'https://',
      'https://user:password@example.com',
      'not a url',
      '',
    ])('rejects %s', (url) => {
      expect(sanitizeExternalUrl(url)).toBeNull();
    });
  });

  describe('takeScreenshot', () => {
    it('writes file and logs info', async () => {
      const mb = createMb();
      takeScreenshot(mb as unknown as Menubar);

      await vi.waitFor(() => expect(writeFile).toHaveBeenCalled());
      const writtenPath = (writeFile.mock.calls[0] as unknown[])[0] as string;
      expect(writtenPath.startsWith(path.join('/home/test'))).toBe(true);
      expect(logInfoMock).toHaveBeenCalledWith(
        'takeScreenshot',
        expect.stringContaining('Screenshot saved'),
      );
    });

    it('logs an error when capturing the window fails', async () => {
      const mb = {
        window: { capturePage: () => Promise.reject(new Error('capture failed')) },
      };

      takeScreenshot(mb as unknown as Menubar);

      await vi.waitFor(() =>
        expect(logErrorMock).toHaveBeenCalledWith(
          'takeScreenshot',
          'Failed to capture window',
          expect.any(Error),
        ),
      );
    });
  });

  describe('openLogsDirectory', () => {
    it('opens directory when log file is present', () => {
      openLogsDirectory();
      expect(shell.openPath).toHaveBeenCalledWith('/var/log/app');
    });

    it('logs error when log path is unavailable', () => {
      fileGetFileMock.mockReturnValueOnce(null as unknown as { path: string });
      openLogsDirectory();
      expect(logErrorMock).toHaveBeenCalledWith(
        'openLogsDirectory',
        'Could not find log directory!',
        expect.any(Error),
      );
    });

    it('logs an error when opening the directory fails', async () => {
      vi.mocked(shell.openPath).mockRejectedValueOnce(new Error('open failed'));

      openLogsDirectory();

      await vi.waitFor(() =>
        expect(logErrorMock).toHaveBeenCalledWith(
          'openLogsDirectory',
          'Failed to open logs directory',
          expect.any(Error),
        ),
      );
    });
  });
});
