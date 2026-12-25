import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import writeFileAtomic from 'write-file-atomic';

import { Theme } from '../../renderer/types';

import { configurationCommand } from './commands';
import { ConfigurationFile, configurationPath } from './file';

const schema = (ref: string) =>
  `https://github.com/gitify-app/gitify/releases/download/${ref}/config.schema.json`;
const devSchema = pathToFileURL(path.join(__dirname, 'config.schema.json')).href;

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
      settings: { theme: Theme.DARK, openAtStartup: true },
      filters: { accounts: ['private'] },
    } as never).error,
  ).toBeNull();
  const saved = () => JSON.parse(fs.readFileSync(filename, 'utf8'));
  expect(saved()).toEqual({ $schema: devSchema, settings: { theme: 'DARK' } });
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

it('keeps the OS login item out of configuration reads, writes and the editor schema', () => {
  const source = '{"settings":{"openAtStartup":true,"playSound":false}}';
  fs.writeFileSync(filename, source);
  const file = new ConfigurationFile(filename);
  expect(file.current.config).toEqual({ settings: { playSound: false } });
  expect(configurationCommand(['--config-schema'], file)?.output).not.toContain('openAtStartup');
  expect(configurationCommand(['--config-check'], file)?.code).toBe(1);
  expect(file.update({ settings: { openAtStartup: false } } as never).error).toBe('write');
  expect(fs.readFileSync(filename, 'utf8')).toBe(source);

  expect(file.update({ settings: { playSound: true } }).error).toBeNull();
  expect(JSON.parse(fs.readFileSync(filename, 'utf8'))).toEqual({ settings: { playSound: true } });
});

it('ignores unknown keys in memory and removes them only on a real save', () => {
  const source = JSON.stringify({
    version: 2,
    settings: { playSounds: true, playSound: false },
    filters: { accounts: ['local'], reasons: ['mention'] },
  });
  fs.writeFileSync(filename, source);
  const file = new ConfigurationFile(filename);
  const config = { settings: { playSound: false }, filters: { reasons: ['mention'] } };
  expect(file.initialize({}).config).toEqual(config);
  expect(file.update({ settings: { playSound: false } }).error).toBeNull();
  expect(fs.readFileSync(filename, 'utf8')).toBe(source);
  expect(configurationCommand(['--config-check'], file)?.code).toBe(1);
  expect(file.update({ settings: { theme: Theme.DARK } }).error).toBeNull();
  expect(JSON.parse(fs.readFileSync(filename, 'utf8'))).toEqual({
    settings: { playSound: false, theme: 'DARK' },
    filters: config.filters,
  });
  expect(configurationCommand(['--config-check'], file)?.code).toBe(0);
});

it('checks the original file strictly without exposing unknown keys or changing app state', () => {
  const source = '{"settings":{"privateKey":"privateValue","playSound":true}}';
  fs.writeFileSync(filename, source);
  const file = new ConfigurationFile(filename);
  const check = configurationCommand(['--config-check'], file)!;
  expect(check.code).toBe(1);
  expect(JSON.parse(check.output)).toMatchObject({
    valid: false,
    error: 'invalid',
    detail: '/settings contains unknown keys',
  });
  expect(check.output).not.toContain('private');
  expect(file.current).toMatchObject({ error: null, config: { settings: { playSound: true } } });
  expect(fs.readFileSync(filename, 'utf8')).toBe(source);
});

it('clears a file containing only unknown keys on explicit reset', () => {
  fs.writeFileSync(filename, '{"accounts":[],"settings":{"obsolete":true}}');
  const file = new ConfigurationFile(filename);
  expect(file.reset().error).toBeNull();
  expect(JSON.parse(fs.readFileSync(filename, 'utf8'))).toEqual({});
});

it('drops unknown object keys without exposing them to app writes', () => {
  const source = '{"__proto__":{},"settings":{"constructor":1},"filters":{"toString":true}}';
  fs.writeFileSync(filename, source);
  const file = new ConfigurationFile(filename);
  expect(file.current.config).toEqual({ settings: {}, filters: {} });
  expect(file.check().error).toBe('invalid');
  expect(file.update({ filters: { accounts: [] } } as never).error).toBe('write');
  expect(fs.readFileSync(filename, 'utf8')).toBe(source);
});

it.each([
  '{',
  '{"settings":null}',
  '{"obsolete":true,"settings":{"playSound":"yes"}}',
  '{"filters":{"old":true,"reasons":["bad"]}}',
])('keeps the previous configuration on malformed or unsupported input %s', (source) => {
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
});

it('reports failed writes without committing optimistic changes', () => {
  const file = new ConfigurationFile(filename);
  file.initialize({});
  vi.spyOn(writeFileAtomic, 'sync').mockImplementationOnce(() => {
    throw new Error('disk full');
  });
  expect(file.update({ settings: { playSound: false } })).toMatchObject({
    error: 'write',
    config: { $schema: devSchema },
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
  const original = JSON.stringify({ $schema: schema('v8.4.0'), obsolete: true });
  fs.writeFileSync(target, original, { mode: 0o444 });
  expect(file.update({ settings: { playSound: false } }).readOnly).toBe(true);
  expect(file.reset().readOnly).toBe(true);
  expect(fs.readFileSync(target, 'utf8')).toBe(original);
  fs.chmodSync(target, 0o600);
  expect(file.update({ settings: { playSound: false } }).error).toBeNull();
  expect(fs.lstatSync(filename).isSymbolicLink()).toBe(true);
  expect(JSON.parse(fs.readFileSync(target, 'utf8'))).not.toHaveProperty('obsolete');
  expect(JSON.parse(fs.readFileSync(target, 'utf8')).settings.playSound).toBe(false);
});

it('picks up a replacement between loading the config and starting the watcher', async () => {
  const file = new ConfigurationFile(filename);
  file.initialize({ settings: { theme: Theme.DARK } });
  const replacement = '{"settings":{"theme":"LIGHT"}}';
  writeFileAtomic.sync(filename, replacement);
  const listener = vi.fn();
  vi.spyOn(fs.promises, 'stat').mockImplementation(async () =>
    fs.statSync(filename, { bigint: true }),
  );
  vi.useFakeTimers();
  const stop = file.watch(listener);
  try {
    await vi.advanceTimersByTimeAsync(5000);
    expect(listener).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ config: { settings: { theme: 'LIGHT' } } }),
    );
    expect(fs.readFileSync(filename, 'utf8')).toBe(replacement);
  } finally {
    stop();
    vi.useRealTimers();
  }
});

it('reconciles an edit during a slow first poll and ignores late results after stop', async () => {
  const file = new ConfigurationFile(filename);
  file.initialize({});
  const listener = vi.fn();
  const first = Promise.withResolvers<fs.BigIntStats>();
  const last = Promise.withResolvers<fs.BigIntStats>();
  const stat = vi
    .spyOn(fs.promises, 'stat')
    .mockReturnValueOnce(first.promise)
    .mockImplementationOnce(async () => fs.statSync(filename, { bigint: true }))
    .mockReturnValueOnce(last.promise);
  vi.useFakeTimers();
  const stop = file.watch(listener);
  try {
    await vi.advanceTimersByTimeAsync(20_000);
    expect(stat).toHaveBeenCalledOnce();
    const replacement = '{"settings":{"theme":"LIGHT"}}';
    writeFileAtomic.sync(filename, replacement);
    first.resolve(fs.statSync(filename, { bigint: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(listener).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ config: { settings: { theme: 'LIGHT' } } }),
    );

    const reload = vi.spyOn(file, 'reload');
    await vi.advanceTimersByTimeAsync(5000);
    expect(stat).toHaveBeenCalledTimes(2);
    expect(reload).not.toHaveBeenCalled();
    expect(fs.readFileSync(filename, 'utf8')).toBe(replacement);

    await vi.advanceTimersByTimeAsync(5000);
    stop();
    writeFileAtomic.sync(filename, '{}');
    last.resolve(fs.statSync(filename, { bigint: true }));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(stat).toHaveBeenCalledTimes(3);
    expect(listener).toHaveBeenCalledOnce();
    expect(reload).not.toHaveBeenCalled();
  } finally {
    stop();
    vi.useRealTimers();
  }
});

it('distinguishes a missing path from a dangling link', async () => {
  if (process.platform === 'win32') {
    return;
  }
  const file = new ConfigurationFile(filename);
  vi.spyOn(fs.promises, 'stat').mockImplementation(async () =>
    fs.statSync(filename, { bigint: true }),
  );
  vi.spyOn(fs.promises, 'lstat').mockImplementation(async () => fs.lstatSync(filename));
  vi.useFakeTimers();
  const stop = file.watch(vi.fn());
  try {
    expect(file.current.error).toBe('missing');
    fs.symlinkSync(path.join(directory, 'missing-target.json'), filename);
    await vi.advanceTimersByTimeAsync(4999);
    expect(file.current.error).toBe('missing');
    await vi.advanceTimersByTimeAsync(1);
    expect(file.current.error).toBe('unreadable');
    fs.unlinkSync(filename);
    await vi.advanceTimersByTimeAsync(5000);
    expect(file.current.error).toBe('missing');
  } finally {
    stop();
    vi.useRealTimers();
  }
});

it('recovers after missing, malformed and temporarily unreadable files', async () => {
  const file = new ConfigurationFile(filename);
  file.initialize({ settings: { theme: Theme.DARK } });
  const listener = vi.fn();
  vi.spyOn(fs.promises, 'stat').mockImplementation(async () =>
    fs.statSync(filename, { bigint: true }),
  );
  vi.spyOn(fs.promises, 'lstat').mockImplementation(async () => fs.lstatSync(filename));
  vi.useFakeTimers();
  const stop = file.watch(listener);
  try {
    const reload = vi.spyOn(file, 'reload');
    fs.unlinkSync(filename);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(listener).toHaveBeenCalledOnce();
    expect(file.current.error).toBe('missing');
    expect(reload).toHaveBeenCalledOnce();

    writeFileAtomic.sync(filename, '{');
    await vi.advanceTimersByTimeAsync(5000);
    expect(file.current.error).toBe('invalid');
    expect(file.current.config.settings?.theme).toBe(Theme.DARK);

    writeFileAtomic.sync(filename, '{"settings":{"theme":"LIGHT"}}');
    vi.spyOn(fs, 'readFileSync').mockImplementationOnce(() => {
      throw new Error('temporarily unavailable');
    });
    await vi.advanceTimersByTimeAsync(5000);
    expect(file.current.error).toBe('unreadable');
    await vi.advanceTimersByTimeAsync(5000);
    expect(file.current.error).toBeNull();
    expect(file.current.config.settings?.theme).toBe(Theme.LIGHT);
    expect(listener).toHaveBeenCalledTimes(4);
  } finally {
    stop();
    vi.useRealTimers();
  }
});

it('recovers from a failed manual reload even when the file has not changed', async () => {
  const file = new ConfigurationFile(filename);
  file.initialize({});
  const listener = vi.fn();
  vi.spyOn(fs.promises, 'stat').mockImplementation(async () =>
    fs.statSync(filename, { bigint: true }),
  );
  vi.useFakeTimers();
  const stop = file.watch(listener);
  try {
    await vi.advanceTimersByTimeAsync(5000);
    expect(listener).not.toHaveBeenCalled();
    vi.spyOn(fs, 'readFileSync').mockImplementationOnce(() => {
      throw new Error('temporarily unavailable');
    });
    expect(file.reload().error).toBe('unreadable');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(listener).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ error: null, readOnly: false }),
    );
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

it('uses the local schema during development and still protects files from newer releases', () => {
  const file = new ConfigurationFile(filename, '8.4.0', false);
  expect(file.initialize({}).config).toEqual({ $schema: devSchema });
  fs.writeFileSync(filename, JSON.stringify({ $schema: schema('v8.5.0') }));
  expect(file.reload()).toMatchObject({ readOnly: true, newerSchema: true });
});

it('pins a newly created file to the packaged release asset', () => {
  const file = new ConfigurationFile(filename, '8.4.0');
  expect(file.initialize({}).config).toEqual({ $schema: schema('v8.4.0') });
  expect(JSON.parse(fs.readFileSync(filename, 'utf8'))).toEqual({ $schema: schema('v8.4.0') });
});

it.each(['v8.10.0', 'v9.0.0-beta.1'])(
  'protects settings from a newer release %s even after an external edit',
  (ref) => {
    const file = new ConfigurationFile(filename, '8.5.0');
    file.initialize({});
    const source = JSON.stringify({
      $schema: schema(ref),
      settings: { playSound: false, future: true },
    });
    fs.writeFileSync(filename, source);
    expect(file.update({ settings: { playSound: true } })).toEqual({
      config: { $schema: schema(ref), settings: { playSound: false } },
      readOnly: true,
      newerSchema: true,
      error: null,
    });
    expect(file.reset().readOnly).toBe(true);
    expect(file.check()).toMatchObject({ error: 'invalid', readOnly: true });
    expect(fs.readFileSync(filename, 'utf8')).toBe(source);
    fs.writeFileSync(filename, JSON.stringify({ $schema: schema('v8.5.0') }));
    expect(file.update({ settings: { playSound: false } }).readOnly).toBe(false);
  },
);

it('recommends upgrading when a newer file uses an unsupported value for a known key', () => {
  const file = new ConfigurationFile(filename, '8.5.0');
  file.initialize({ settings: { theme: Theme.DARK } });
  const source = JSON.stringify({ $schema: schema('v8.6.0'), settings: { theme: 'FUTURE' } });
  fs.writeFileSync(filename, source);
  expect(file.reload()).toMatchObject({
    config: { settings: { theme: Theme.DARK } },
    newerSchema: true,
    error: 'invalid',
    readOnly: true,
  });
  expect(file.reset().error).toBe('invalid');
  expect(fs.readFileSync(filename, 'utf8')).toBe(source);
});

it('treats a newer release as read-only even when all keys are recognized', () => {
  const source = JSON.stringify({ $schema: schema('v8.5.0') });
  fs.writeFileSync(filename, source);
  const file = new ConfigurationFile(filename, '8.5.0-beta.1');
  const check = configurationCommand(['--config-check'], file)!;
  expect(JSON.parse(check.output)).toMatchObject({ valid: true, readOnly: true });
  expect(file.update({ settings: { playSound: true } }).readOnly).toBe(true);
  expect(fs.readFileSync(filename, 'utf8')).toBe(source);
});

it.each([
  devSchema,
  'https://raw.githubusercontent.com/gitify-app/gitify/main/src/shared/config.schema.json',
  'https://raw.githubusercontent.com/gitify-app/gitify/v8.3.0/src/shared/config.schema.json',
  schema('v8.4.0'),
  schema('v8.5.0-beta.1'),
])('refreshes the %s schema only with a real edit', (ref) => {
  const original = JSON.stringify({ $schema: ref, settings: { playSound: true } });
  fs.writeFileSync(filename, original);
  const file = new ConfigurationFile(filename, '8.5.0');
  file.initialize({});
  file.update({ settings: { playSound: true } });
  expect(fs.readFileSync(filename, 'utf8')).toBe(original);
  expect(file.update({ settings: { playSound: false } }).config).toEqual({
    $schema: schema('v8.5.0'),
    settings: { playSound: false },
  });
});

it.each([
  undefined,
  './custom.json',
  'file:///custom/config.schema.json',
  'https://raw.githubusercontent.com/gitify-app/gitify/my-branch/src/shared/config.schema.json',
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
    $schema: schema('v8.4.0'),
    settings: { playSound: true },
    filters: { includeSearchTokens: ['title:'] },
  };
  const serialize = () => JSON.stringify(config, null, 2) + '\n';
  config.filters.includeSearchTokens[0] += 'x'.repeat(1024 * 1024 - Buffer.byteLength(serialize()));
  const original = serialize();
  fs.writeFileSync(filename, original);
  const file = new ConfigurationFile(filename, '8.10.0');
  expect(file.update({ settings: { playSound: true } }).error).toBeNull();
  expect(fs.readFileSync(filename, 'utf8') === original).toBe(true);
  expect(file.update({ settings: { playSound: false } }).error).toBe('write');
});

it('recovers when the folder becomes writable again', async () => {
  if (process.platform === 'win32') {
    return;
  }
  const file = new ConfigurationFile(filename);
  file.initialize({});
  vi.spyOn(fs.promises, 'stat').mockImplementation(async () =>
    fs.statSync(filename, { bigint: true }),
  );
  const listener = vi.fn();
  vi.useFakeTimers();
  const stop = file.watch(listener);
  try {
    fs.chmodSync(path.dirname(filename), 0o500);
    expect(file.reload().readOnly).toBe(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(listener).not.toHaveBeenCalled();
    fs.chmodSync(path.dirname(filename), 0o700);
    await vi.advanceTimersByTimeAsync(5000);
    expect(listener).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ error: null, readOnly: false }),
    );
  } finally {
    fs.chmodSync(path.dirname(filename), 0o700);
    stop();
    vi.useRealTimers();
  }
});
