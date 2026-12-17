import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { lstat, mkdir, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { detectLinuxRuntime } from './update-manager';

const MAX_ENTRY_SIZE = 64n * 1024n;
const OWNER = 'X-Gitify-Autostart=true';

// Desktop entries unescape the value before parsing Exec's double-quoted arguments.
function execLine(executable: string) {
  const quoted = executable.replaceAll(/["\\$`]/g, (character) =>
    character === '\\' ? String.raw`\\\\` : String.raw`\\${character}`,
  );
  return `Exec="${quoted}"`;
}

function entryFile(root: string) {
  return path.join(root, 'autostart', 'gitify.desktop');
}

function userEntry(env: NodeJS.ProcessEnv) {
  const xdg = env.XDG_CONFIG_HOME;
  return entryFile(xdg && path.isAbsolute(xdg) ? xdg : path.join(os.homedir(), '.config'));
}

// Exec disallows '=' in the program name. systemd looks up a literal '%%'
// in filenames instead of decoding it to '%' like the desktop spec requires.
function supportedPath(executable: string) {
  return path.isAbsolute(executable) && !/[%=\r\n]/.test(executable);
}

function parseEntry(source: string, exec: string) {
  const lines = source.split('\n');
  const normalized = lines.map((line) => line.trim().replace(/^([\w-]+)\s*=\s*/, '$1='));
  const start = normalized.indexOf('[Desktop Entry]');
  const end = normalized.findIndex((line, i) => i > start && line.startsWith('['));
  const entry = new Set(normalized.slice(start + 1, end === -1 ? undefined : end));
  if (start < 0 || !entry.has(OWNER)) {
    return null;
  }
  const enabled =
    entry.has(exec) &&
    entry.has('Type=Application') &&
    !entry.has('Hidden=true') &&
    !entry.has('X-GNOME-Autostart-enabled=false');
  return { enabled, lines, execIndex: normalized.indexOf(exec, start + 1) };
}

function unchanged(file: string, before: fs.BigIntStats) {
  const now = fs.lstatSync(file, { bigint: true, throwIfNoEntry: false });
  return now?.dev === before.dev && now.ino === before.ino && now.ctimeNs === before.ctimeNs;
}

async function readEntry(file: string, exec: string) {
  try {
    const stat = await lstat(file, { bigint: true });
    if (!stat.isFile() || stat.size > MAX_ENTRY_SIZE) {
      return null;
    }
    const entry = parseEntry(await readFile(file, 'utf8'), exec);
    return entry && { enabled: entry.enabled, stat };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }
}

/**
 * Retarget an enabled entry when electron-updater renames a versioned AppImage.
 *
 * @param destination - Installed path from the updater's synchronous quit handler.
 * @throws If the existing entry cannot be read or replaced.
 */
export function retargetAppImage(destination: string) {
  const previous = process.env.APPIMAGE;
  if (
    !previous ||
    !supportedPath(destination) ||
    path.dirname(previous) !== path.dirname(destination)
  ) {
    return;
  }
  // electron-updater may exit immediately after this event, before promises settle.
  const file = userEntry(process.env);
  const stat = fs.lstatSync(file, { bigint: true, throwIfNoEntry: false });
  if (!stat?.isFile() || stat.size > MAX_ENTRY_SIZE) {
    return;
  }
  const entry = parseEntry(fs.readFileSync(file, 'utf8'), execLine(previous));
  if (entry?.enabled) {
    entry.lines[entry.execIndex] = execLine(destination);
    saveEntry(file, entry.lines.join('\n'), stat);
  }
}

// Keep the identity check next to the rename. A first write must never replace
// an entry that another desktop tool created while the temporary file was open.
function saveEntry(file: string, contents: string, before?: fs.BigIntStats) {
  const temp = file + '.' + randomUUID();
  try {
    fs.writeFileSync(temp, contents, { flag: 'wx', mode: 0o600 });
    if (!before) {
      fs.linkSync(temp, file);
    } else if (unchanged(file, before)) {
      fs.renameSync(temp, file);
    }
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

/**
 * Manage the current user's XDG autostart entry for a bundled Linux build.
 *
 * @param appPath - Application path reported by Electron.
 * @param executablePath - Path of the running executable, by default this process.
 * @param env - Installation and XDG paths, by default the process environment.
 * @returns Controls for this installation, or null when registration is unsupported.
 * @throws If the installation or autostart directories cannot be inspected.
 */
export async function linuxAutostart(
  appPath: string,
  executablePath = process.execPath,
  env = process.env,
) {
  if (await detectLinuxRuntime({ appPath, executablePath, env })) {
    return null;
  }

  // AppImage mounts disappear on exit. Register the original file instead.
  // A different AppImage may have launched Gitify and passed down its own environment.
  const mounted = !env.APPDIR || executablePath.startsWith(env.APPDIR + path.sep);
  const executable = (mounted && env.APPIMAGE) || executablePath;
  if (!supportedPath(executable)) {
    return null;
  }
  // Removing a user entry would reactivate a same-name system entry.
  const roots = (env.XDG_CONFIG_DIRS || '/etc/xdg').split(':').filter(path.isAbsolute);
  for (const root of roots) {
    if (fs.existsSync(entryFile(root))) {
      return null;
    }
  }
  const file = userEntry(env);
  const directory = path.dirname(file);
  const exec = execLine(executable);

  return {
    async read() {
      const entry = await readEntry(file, exec);
      if (entry === null) {
        return null;
      }
      return { openAtLogin: entry?.enabled ?? false };
    },
    async set(enabled: boolean) {
      const entry = await readEntry(file, exec);
      if (entry === null) {
        return;
      }
      if (!enabled) {
        if (entry && unchanged(file, entry.stat)) {
          fs.unlinkSync(file);
        }
        return;
      }
      await mkdir(directory, { recursive: true, mode: 0o700 });
      const contents = ['[Desktop Entry]', 'Type=Application', 'Name=Gitify', exec, OWNER, ''].join(
        '\n',
      );
      saveEntry(file, contents, entry?.stat);
    },
  };
}
