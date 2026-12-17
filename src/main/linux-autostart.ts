import { randomUUID } from 'node:crypto';
import { link, lstat, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { detectLinuxRuntime } from './update-manager';

const OWNER = 'X-Gitify-Autostart=true';

// Desktop entries unescape the value before parsing Exec's double-quoted arguments.
function execLine(executable: string) {
  const quoted = executable.replaceAll(/["\\$`]/g, '\\$&').replaceAll('\\', '\\\\');
  return `Exec="${quoted}"`;
}

async function readEntry(file: string) {
  try {
    const stat = await lstat(file);
    // Never follow a link, read a pipe or replace a desktop entry owned by the user.
    if (!stat.isFile() || stat.size > 64 * 1024) {
      return null;
    }
    const source = await readFile(file, 'utf8');
    const lines = source.split('\n').map((line) => line.trim().replace(/^([\w-]+)\s*=\s*/, '$1='));
    const start = lines.indexOf('[Desktop Entry]');
    const end = lines.findIndex((line, i) => i > start && line.startsWith('['));
    const entry = new Set(lines.slice(start + 1, end === -1 ? undefined : end));
    return start >= 0 && entry.has(OWNER) ? entry : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }
}

/** Only bundled builds have a standalone executable that the desktop can launch. */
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
  // Exec disallows '=' in the program name. systemd looks up a literal '%%'
  // in filenames instead of decoding it to '%' like the desktop spec requires.
  if (!path.isAbsolute(executable) || /[%=\r\n]/.test(executable)) {
    return null;
  }
  const xdg = env.XDG_CONFIG_HOME;
  const root = xdg && path.isAbsolute(xdg) ? xdg : path.join(os.homedir(), '.config');
  const directory = path.join(root, 'autostart');
  const file = path.join(directory, 'gitify.desktop');
  const exec = execLine(executable);

  return {
    async read() {
      const entry = await readEntry(file);
      if (entry === null) {
        return null;
      }
      const openAtLogin =
        !!entry &&
        entry.has(exec) &&
        entry.has('Type=Application') &&
        !entry.has('Hidden=true') &&
        !entry.has('X-GNOME-Autostart-enabled=false');
      return { openAtLogin };
    },
    async set(enabled: boolean) {
      const entry = await readEntry(file);
      if (entry === null) {
        return;
      }
      if (!enabled) {
        if (entry) {
          await rm(file, { force: true });
        }
        return;
      }
      await mkdir(directory, { recursive: true, mode: 0o700 });
      const contents = ['[Desktop Entry]', 'Type=Application', 'Name=Gitify', exec, OWNER, ''].join(
        '\n',
      );
      const temp = path.join(directory, `.gitify-${randomUUID()}`);
      try {
        await writeFile(temp, contents, { flag: 'wx', mode: 0o600 });
        if (entry) {
          await rename(temp, file);
        } else {
          // A desktop tool may have created its own file since the first read.
          await link(temp, file);
        }
      } finally {
        await rm(temp, { force: true });
      }
    },
  };
}
