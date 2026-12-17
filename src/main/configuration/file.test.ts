import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import writeFileAtomic from 'write-file-atomic';

import { Theme } from '../../renderer/types';

import { configurationCommand } from './commands';
import { ConfigurationFile, configurationPath } from './file';

const schema = (ref: string) =>
  `https://raw.githubusercontent.com/gitify-app/gitify/${ref}/src/shared/config.schema.json`;

let directory: string;
let filename: string;
beforeEach(() => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'gitify-config-'));
  filename = path.join(directory, 'config.json');
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(directory, { recursive: true, force: true });
});

it('separates development profiles, follows XDG on Linux and accepts a custom path', () => {
  expect(configurationPath(directory, 'app', true, 'darwin', {})).toBe(
    path.join(directory, '.config/gitify/config.json'),
  );
  expect(configurationPath(directory, 'app', false, 'win32', {})).toBe(
    path.join('app', 'Gitify-dev', 'config.json'),
  );
  expect(configurationPath('home', 'app', true, 'linux', { XDG_CONFIG_HOME: directory })).toBe(
    path.join(directory, 'gitify/config.json'),
  );
  expect(configurationPath('home', 'app', true, 'linux', { GITIFY_CONFIG_PATH: filename })).toBe(
    filename,
  );
});

it('seeds only allowlisted preferences once, preserves explicit defaults and unrelated edits', () => {
  const file = new ConfigurationFile(filename);
  expect(
    file.initialize({
      settings: { theme: Theme.DARK },
      filters: { accounts: ['private'] },
    } as never).error,
  ).toBeNull();
  const saved = () => JSON.parse(fs.readFileSync(filename, 'utf8'));
  expect(saved()).toEqual({ $schema: schema('main'), settings: { theme: 'DARK' } });
  fs.writeFileSync(filename, JSON.stringify({ settings: { theme: 'DARK', zoomPercentage: 110 } }));
  expect(file.update({ settings: { playSound: true } }).error).toBeNull();
  expect(saved()).toEqual({
    settings: { theme: 'DARK', playSound: true, zoomPercentage: 110 },
  });
  expect(file.reset().config).toEqual({});
  fs.unlinkSync(filename);
  expect(file.initialize({ settings: { theme: Theme.DARK } }).error).toBe('missing');
  expect(fs.existsSync(filename)).toBe(false);
});

it('never rewrites managed files on startup and refuses stale writes', () => {
  const original = '{"settings":{"playSound":false}}';
  fs.writeFileSync(filename, original);
  const file = new ConfigurationFile(filename);
  file.initialize({ settings: { theme: Theme.DARK } });
  expect(fs.readFileSync(filename, 'utf8')).toEqual(original);
  fs.writeFileSync(filename, '{"settings":{"playSound":true}}');
  expect(file.update({ settings: { playSound: false } }).error).toBe('changed');
  expect(file.current.config.settings?.playSound).toBe(true);
  expect(file.update({ settings: { token: 'private' } } as never).error).toBe('write');
  expect(fs.readFileSync(filename, 'utf8')).not.toContain('private');
});

it.each(['{', '{"version":2}', '{"accounts":[]}'])(
  'keeps the previous configuration on malformed or unsupported input %s',
  (source) => {
    const file = new ConfigurationFile(filename);
    file.initialize({ settings: { theme: Theme.DARK } });
    fs.writeFileSync(filename, source);
    expect(file.reload()).toMatchObject({
      error: 'invalid',
      config: { settings: { theme: 'DARK' } },
    });
    expect(file.update({ settings: { playSound: true } }).error).toBe('invalid');
    expect(file.reset().error).toBe('invalid');
    expect(fs.readFileSync(filename, 'utf8')).toBe(source);
    fs.writeFileSync(filename, '{}');
    expect(file.reload().error).toBeNull();
    expect(file.current.config).toEqual({});
  },
);

it('reports failed writes without committing optimistic changes', () => {
  const file = new ConfigurationFile(filename);
  file.initialize({});
  vi.spyOn(writeFileAtomic, 'sync').mockImplementationOnce(() => {
    throw new Error('disk full');
  });
  expect(file.update({ settings: { playSound: false } })).toMatchObject({
    error: 'write',
    config: { $schema: schema('main') },
  });
  expect(file.reload().config.settings).toBeUndefined();
  expect(file.update({ settings: { playSound: false } }).error).toBeNull();
});

it('preserves symlinks, respects read-only permissions and protects dangling links', () => {
  if (process.platform === 'win32') {
    return;
  }
  const target = path.join(directory, 'managed.json');
  fs.symlinkSync(target, filename);
  const file = new ConfigurationFile(filename);
  expect(file.initialize({}).error).toBe('unreadable');
  const original = JSON.stringify({ $schema: schema('v8.4.0') });
  fs.writeFileSync(target, original, { mode: 0o444 });
  expect(file.update({ settings: { playSound: false } }).readOnly).toBe(true);
  expect(fs.readFileSync(target, 'utf8')).toBe(original);
  fs.chmodSync(target, 0o600);
  expect(file.update({ settings: { playSound: false } }).error).toBeNull();
  expect(fs.lstatSync(filename).isSymbolicLink()).toBe(true);
  expect(JSON.parse(fs.readFileSync(target, 'utf8')).settings.playSound).toBe(false);
});

it('observes an atomic replacement before the first poll without rewriting it', () => {
  const file = new ConfigurationFile(filename);
  file.initialize({});
  const listener = vi.fn();
  vi.useFakeTimers();
  const stop = file.watch(listener);
  try {
    const replacement = '{"settings":{"theme":"LIGHT"}}';
    writeFileAtomic.sync(filename, replacement);

    vi.advanceTimersByTime(1000);
    expect(listener).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ config: { settings: { theme: 'LIGHT' } } }),
    );
    vi.advanceTimersByTime(1000);
    expect(listener).toHaveBeenCalledOnce();
    expect(fs.readFileSync(filename, 'utf8')).toBe(replacement);
  } finally {
    stop();
    vi.useRealTimers();
  }
});

it('supports read-only discovery and validation without emitting file contents', () => {
  const file = new ConfigurationFile(filename);
  expect(configurationCommand([], file)).toBeUndefined();
  expect(configurationCommand(['--config-path'], file)).toEqual({ output: filename, code: 0 });
  expect(configurationCommand(['--config-schema'], file)?.output).toContain('playSound');
  expect(configurationCommand(['--config-check'], file)?.code).toBe(1);
  expect(fs.existsSync(filename)).toBe(false);
  fs.writeFileSync(filename, '{"private":"never-echo"}');
  file.reload();
  const invalid = configurationCommand(['--config-check'], file);
  expect(invalid?.output).not.toContain('never-echo');
  expect(invalid?.code).toBe(1);
  fs.writeFileSync(filename, '{}');
  file.reload();
  expect(configurationCommand(['--config-check'], file)?.code).toBe(0);
});

it('rejects a stale filter edit even when the watcher already loaded a new value', () => {
  const file = new ConfigurationFile(filename);
  file.initialize({ filters: { reasons: ['mention'] } });
  fs.writeFileSync(filename, '{"filters":{"reasons":["author"]}}');
  file.reload();
  const result = file.update(
    { filters: { reasons: ['mention', 'assign'] } },
    { filters: { reasons: ['mention'] } },
  );
  expect(result.error).toBe('changed');
  expect(file.reload().config.filters?.reasons).toEqual(['author']);
});

it('pins a newly created file to the packaged release', () => {
  const file = new ConfigurationFile(filename, '8.4.0');
  expect(file.initialize({}).config).toEqual({ $schema: schema('v8.4.0') });
  expect(JSON.parse(fs.readFileSync(filename, 'utf8'))).toEqual({ $schema: schema('v8.4.0') });
});

it.each(['main', 'v8.4.0', 'v8.5.0-beta.1'])(
  'refreshes the %s schema only with a real edit',
  (ref) => {
    const original = JSON.stringify({ $schema: schema(ref), settings: { playSound: true } });
    fs.writeFileSync(filename, original);
    const file = new ConfigurationFile(filename, '8.5.0');
    file.initialize({});
    file.update({ settings: { playSound: true } });
    expect(fs.readFileSync(filename, 'utf8')).toBe(original);
    expect(file.update({ settings: { playSound: false } }).config).toEqual({
      $schema: schema('v8.5.0'),
      settings: { playSound: false },
    });
  },
);

it.each([
  undefined,
  './custom.json',
  schema('my-branch'),
  schema('v08.4.0'),
  schema('v8.4.0-01'),
  schema('v8.4.0') + '?custom',
])('preserves an omitted or custom schema reference (%s) across edits and resets', (reference) => {
  const original = reference ? { $schema: reference } : {};
  fs.writeFileSync(filename, JSON.stringify(original));
  const file = new ConfigurationFile(filename, '8.5.0');
  expect(file.update({ settings: { playSound: false } }).config).toEqual({
    ...original,
    settings: { playSound: false },
  });
  expect(file.reset().error).toBeNull();
  expect(JSON.parse(fs.readFileSync(filename, 'utf8'))).toEqual(original);
});

it('does not reject an unchanged file at the size limit when the new schema URL is longer', () => {
  const config = {
    $schema: schema('main'),
    settings: { playSound: true },
    filters: { includeSearchTokens: ['title:'] },
  };
  const serialize = () => JSON.stringify(config, null, 2) + '\n';
  config.filters.includeSearchTokens[0] += 'x'.repeat(1024 * 1024 - Buffer.byteLength(serialize()));
  const original = serialize();
  fs.writeFileSync(filename, original);
  const file = new ConfigurationFile(filename, '8.5.0');
  expect(file.update({ settings: { playSound: true } }).error).toBeNull();
  expect(fs.readFileSync(filename, 'utf8') === original).toBe(true);
  expect(file.update({ settings: { playSound: false } }).error).toBe('write');
});
