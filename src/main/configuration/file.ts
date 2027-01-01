import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { gt, valid } from 'semver';
import writeFileAtomic from 'write-file-atomic';

import type { ConfigDocument, ConfigPatch, ConfigSnapshot } from '../../shared/configuration';

import { parseConfigFile, sanitizeLegacy, validateConfig } from './validation';

const MAX_BYTES = 1024 * 1024;
const WATCH_INTERVAL_MS = 5000;
const SCHEMA_ROOT = 'https://github.com/gitify-app/gitify/releases/download/';
const SCHEMA_PATH = '/config.schema.json';
const SOURCE_ROOT = 'https://raw.githubusercontent.com/gitify-app/gitify/';
const DEV_SCHEMA = pathToFileURL(path.join(__dirname, 'config.schema.json')).href;

function gitifySchemaRef(url: unknown): string | null {
  if (typeof url !== 'string') {
    return null;
  }
  if (url === DEV_SCHEMA) {
    return 'dev';
  }
  const source = url.startsWith(SOURCE_ROOT);
  const root = source ? SOURCE_ROOT : SCHEMA_ROOT;
  const suffix = source ? '/src/shared' + SCHEMA_PATH : SCHEMA_PATH;
  if (!url.startsWith(root) || !url.endsWith(suffix)) {
    return null;
  }
  const ref = url.slice(root.length, -suffix.length);
  if (source && ref === 'main') {
    return 'dev';
  }
  return ref.startsWith('v') && ref.trim() === ref ? valid(ref) : null;
}

export function configurationPath(
  home: string,
  appData: string,
  packaged: boolean,
  platform = process.platform,
  env = process.env,
): string {
  if (env.GITIFY_CONFIG_PATH) {
    return path.resolve(env.GITIFY_CONFIG_PATH);
  }
  const xdg = platform === 'linux' && env.XDG_CONFIG_HOME;
  const directory =
    platform === 'win32' ? appData : xdg && path.isAbsolute(xdg) ? xdg : path.join(home, '.config');
  const name = platform === 'win32' ? 'Gitify' : 'gitify';
  return path.join(directory, packaged ? name : name + '-dev', 'config.json');
}

type FileState = Pick<ConfigSnapshot, 'config' | 'error' | 'detail' | 'readOnly' | 'newerSchema'>;

// Include file identity for atomic replacement and symlink target changes.
function fileStamp(stat: fs.BigIntStats): string {
  return [stat.dev, stat.ino, stat.mode, stat.size, stat.mtimeNs, stat.ctimeNs].join(':');
}

async function pollStamp(filename: string): Promise<string> {
  try {
    return fileStamp(await fs.promises.stat(filename, { bigint: true }));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      return 'unreadable';
    }
  }

  // A dangling symlink and a missing path both fail stat with ENOENT.
  try {
    await fs.promises.lstat(filename);
    return 'unreadable';
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'missing' : 'unreadable';
  }
}

function sorted<T extends object>(section: T): T {
  return Object.fromEntries(
    Object.entries(section).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  ) as T;
}

function serialize(document: ConfigDocument, schemaUrl: string): string {
  const { $schema, settings, filters } = document;
  const stable: ConfigDocument = {
    ...($schema && { $schema: gitifySchemaRef($schema) ? schemaUrl : $schema }),
    ...(settings && Object.keys(settings).length && { settings: sorted(settings) }),
    ...(filters && Object.keys(filters).length && { filters: sorted(filters) }),
  };
  return JSON.stringify(stable, null, 2) + '\n';
}

/** Keep the last valid document while an editor is saving or a managed file is absent. */
export class ConfigurationFile {
  private source: string | undefined;
  private lastReadStamp: string | undefined;
  private state: FileState = { config: {}, error: 'missing', readOnly: false };
  private initialized = false;
  private readonly schemaUrl: string;

  constructor(
    readonly filename: string,
    private readonly version?: string,
    packaged = true,
  ) {
    this.schemaUrl = packaged && version ? `${SCHEMA_ROOT}v${version}${SCHEMA_PATH}` : DEV_SCHEMA;
    this.reload();
  }

  get current(): FileState {
    return this.state;
  }

  /** Check the original file, including keys omitted from the app's snapshot. */
  check() {
    const { error, detail, readOnly } = this.state;
    if (!error && this.source !== undefined) {
      try {
        validateConfig(JSON.parse(this.source));
      } catch (issue) {
        return { error: 'invalid', detail: (issue as Error).message, readOnly };
      }
    }
    return { error, detail, readOnly };
  }

  private fail(error: FileState['error'], detail?: string, newerSchema?: boolean): FileState {
    this.state = { config: this.state.config, error, detail, readOnly: true, newerSchema };
    return this.state;
  }

  reload(): FileState {
    let source: string;
    let readOnly: boolean;
    try {
      const stat = fs.statSync(this.filename, { bigint: true });
      this.lastReadStamp = fileStamp(stat);
      if (!stat.isFile()) {
        return this.fail('unreadable');
      }
      if (stat.size > MAX_BYTES) {
        return this.fail('invalid', 'Maximum size: 1 MiB');
      }
      source = fs.readFileSync(this.filename, 'utf8');
      readOnly = (stat.mode & 0o222n) === 0n;
      try {
        fs.accessSync(this.filename, fs.constants.W_OK);
        fs.accessSync(path.dirname(fs.realpathSync(this.filename)), fs.constants.W_OK);
      } catch {
        readOnly = true;
      }
    } catch (error) {
      // Retry when stat succeeds again, even if a failed read left the metadata unchanged.
      this.lastReadStamp = undefined;
      // A dangling dotfile link belongs to its manager. Never replace it with a new file.
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        try {
          if (!fs.lstatSync(this.filename, { throwIfNoEntry: false })) {
            return this.fail('missing');
          }
        } catch {
          return this.fail('unreadable');
        }
      }
      return this.fail('unreadable');
    }
    let raw: unknown;
    try {
      raw = JSON.parse(source);
    } catch {
      return this.fail('invalid', 'Invalid JSON');
    }
    // A newer release may also have added values to a known setting.
    const ref = gitifySchemaRef(raw && typeof raw === 'object' && '$schema' in raw && raw.$schema);
    const newerSchema = Boolean(ref && ref !== 'dev' && this.version && gt(ref, this.version));
    let config: ConfigDocument;
    try {
      config = parseConfigFile(raw);
    } catch (error) {
      return this.fail('invalid', (error as Error).message, newerSchema);
    }
    this.source = source;
    this.state = newerSchema
      ? { config, readOnly: true, newerSchema: true, error: null }
      : { config, readOnly, error: null };
    return this.state;
  }

  /** Only the first renderer may seed a missing file. Never overlay local state on a user file. */
  initialize(legacy: ConfigPatch): FileState {
    const canSeed = !this.initialized && this.source === undefined;
    this.initialized = true;
    if (this.reload().error !== 'missing' || !canSeed) {
      return this.state;
    }
    const config: ConfigDocument = { $schema: this.schemaUrl, ...sanitizeLegacy(legacy) };
    this.state = { config, readOnly: false, error: null };
    return this.save(config);
  }

  update(patch: ConfigPatch, previous: ConfigPatch = this.state.config): FileState {
    const { config, error, readOnly } = this.reload();
    if (error || readOnly) {
      return this.state;
    }
    try {
      if (
        !patch ||
        typeof patch !== 'object' ||
        Object.keys(patch).some((k) => k !== 'settings' && k !== 'filters')
      ) {
        throw new Error();
      }
      validateConfig(patch);
      validateConfig(previous);
    } catch {
      return { ...this.state, error: 'write' };
    }
    // A concurrent edit of the same key wins over stale UI state. Preserve unrelated edits.
    for (const section of ['settings', 'filters'] as const) {
      for (const key of Object.keys(patch[section] ?? {})) {
        const before: Record<string, unknown> = previous[section] ?? {};
        const after: Record<string, unknown> = config[section] ?? {};
        if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
          return { ...this.state, error: 'changed' };
        }
      }
    }
    return this.save({
      ...config,
      settings: { ...config.settings, ...patch.settings },
      filters: { ...config.filters, ...patch.filters },
    });
  }

  reset({ keepFilters = false } = {}): FileState {
    const before = this.source;
    const { error, readOnly, config } = this.reload();
    if (error || readOnly) {
      return this.state;
    }
    if (before !== this.source) {
      return { ...this.state, error: 'changed' };
    }
    // Reset also removes unknown keys when the filtered document is already empty.
    return this.save(
      { $schema: config.$schema, ...(keepFilters && { filters: config.filters }) },
      !!this.check().error,
    );
  }

  private save(config: ConfigDocument, force = false): FileState {
    const text = serialize(config, this.schemaUrl);
    // Compare with the same schema hint so an upgrade alone never rewrites a dotfile.
    if (
      !force &&
      this.source !== undefined &&
      serialize(this.state.config, this.schemaUrl) === text
    ) {
      return this.state;
    }
    if (Buffer.byteLength(text) > MAX_BYTES) {
      return { ...this.state, error: 'write' };
    }
    try {
      if (this.source === undefined) {
        fs.mkdirSync(path.dirname(this.filename), { recursive: true, mode: 0o700 });
      }
      writeFileAtomic.sync(this.filename, text, {
        mode: 0o600,
        tmpfileCreated: () => {
          // Recheck after opening the temporary file, including edits that raced first launch.
          if (
            this.source === undefined
              ? fs.lstatSync(this.filename, { throwIfNoEntry: false })
              : fs.readFileSync(this.filename, 'utf8') !== this.source
          ) {
            throw new Error('Configuration changed');
          }
        },
      });
    } catch {
      const before = this.source;
      const latest = this.reload();
      if (before !== this.source) {
        return { ...latest, error: 'changed' };
      }
      return { ...latest, error: latest.error === 'invalid' ? 'invalid' : 'write' };
    }
    this.source = text;
    this.lastReadStamp = undefined;
    this.state = { config: JSON.parse(text), readOnly: false, error: null };
    return this.state;
  }

  watch(changed: (state: FileState) => void): () => void {
    let stopped = false;
    // fs.watchFile can take an edit made during startup as its initial baseline.
    // Reconcile the first poll with the config we actually loaded.
    const timer = setTimeout(async () => {
      const stamp = await pollStamp(this.filename);
      if (stopped) {
        return;
      }
      // Schedule only after the previous stat finishes, even on a slow volume.
      timer.refresh();
      // Folder permissions also make a file read-only, and its stamp does not include them.
      const recheckAccess = this.state.readOnly && !this.state.error;
      if (stamp === (this.lastReadStamp ?? this.state.error) && !recheckAccess) {
        return;
      }
      const before = this.state;
      const current = this.reload();
      if (JSON.stringify(current) !== JSON.stringify(before)) {
        changed(current);
      }
    }, WATCH_INTERVAL_MS);
    timer.unref();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }
}
