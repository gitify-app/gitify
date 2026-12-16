import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { app, shell } from 'electron';
import type { Menubar } from 'electron-menubar';

import { EVENTS } from '../../shared/events';

import { ConfigurationFile } from '../configuration/file';
import { ConfigurationService } from '../configuration/service';
import { registerConfigurationHandlers } from './configuration';

const handlers = new Map<string, (event?: unknown, data?: unknown) => unknown>();
let service: ConfigurationService;
let directory: string;
const send = vi.fn();
const destroyed = vi.fn(() => false);

vi.mock('electron', () => ({
  app: { once: vi.fn(), getPreferredSystemLanguages: () => ['en'] },
  ipcMain: {
    handle: (name: string, handler: (event?: unknown, data?: unknown) => unknown) =>
      handlers.set(name, handler),
  },
  shell: { openPath: vi.fn(async () => ''), showItemInFolder: vi.fn() },
}));
vi.mock('../configuration/service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../configuration/service')>()),
  getConfiguration: () => service,
}));

beforeEach(() => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'gitify-bridge-'));
  service = new ConfigurationService(
    new ConfigurationFile(path.join(directory, 'config.json')),
    true,
  );
  registerConfigurationHandlers({
    window: { isDestroyed: destroyed, webContents: { send } },
  } as unknown as Menubar);
});
afterEach(() => {
  const quit = vi.mocked(app.once).mock.calls[0];
  Reflect.apply(quit[1], app, []);
  fs.rmSync(directory, { recursive: true, force: true });
});

it('round trips edits, forwards changes to live windows and stops watching on quit', () => {
  handlers.get(EVENTS.CONFIG_INITIALIZE)!();
  expect(
    handlers.get(EVENTS.CONFIG_UPDATE)!(
      {},
      { patch: { settings: { theme: 'LIGHT' } }, previous: {} },
    ),
  ).toMatchObject({
    config: { settings: { theme: 'LIGHT' } },
  });
  expect(handlers.get(EVENTS.CONFIG_RELOAD)!()).toMatchObject({
    config: { settings: { theme: 'LIGHT' } },
  });
  expect(handlers.get(EVENTS.CONFIG_RESET)!()).toMatchObject({
    config: { $schema: expect.stringContaining('/main/src/shared/config.schema.json') },
  });
  service.setLanguage('zh-Hans');
  expect(send).toHaveBeenCalledWith(
    EVENTS.CONFIG_CHANGED,
    expect.objectContaining({ language: 'zh-Hans' }),
  );
  destroyed.mockReturnValueOnce(true);
  service.setLanguage('en');
  expect(send).toHaveBeenCalledTimes(1);
  expect(app.once).toHaveBeenCalledWith('will-quit', expect.any(Function));
});

it('opens and reveals only the local JSON file and handles missing targets', async () => {
  const open = handlers.get(EVENTS.CONFIG_OPEN)!;
  await expect(open()).resolves.toBe(false);
  service.initialize({});
  await expect(open({}, '/ignored.json')).resolves.toBe(true);
  expect(shell.openPath).toHaveBeenCalledWith(fs.realpathSync(service.file.filename));
  expect(handlers.get(EVENTS.CONFIG_REVEAL)!()).toBe(true);
  expect(shell.showItemInFolder).toHaveBeenCalledWith(service.file.filename);
});

it('does not open a non-JSON symlink target', async () => {
  if (process.platform === 'win32') {
    return;
  }
  service.initialize({});
  const open = handlers.get(EVENTS.CONFIG_OPEN)!;
  const other = path.join(directory, 'unsupported.txt');
  fs.renameSync(service.file.filename, other);
  fs.symlinkSync(other, service.file.filename);
  await expect(open()).resolves.toBe(false);
  expect(shell.openPath).not.toHaveBeenCalled();
});
