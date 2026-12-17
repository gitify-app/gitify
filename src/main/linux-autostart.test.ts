import fs from 'node:fs';
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { linuxAutostart } from './linux-autostart';

describe('Linux XDG autostart', () => {
  let home: string;
  let file: string;
  let exe: string;
  let app: string;

  beforeEach(async () => {
    home = await mkdtemp(path.join(os.tmpdir(), 'gitify-login-'));
    file = path.join(home, 'autostart', 'gitify.desktop');
    exe = path.join(home, 'Gitify App', 'gitify');
    app = path.join(home, 'Gitify App', 'resources', 'app.asar');
    await mkdir(path.dirname(app), { recursive: true });
    await writeFile(exe, '');
    await writeFile(app, '');
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(home, { recursive: true, force: true });
  });

  it('registers the installed executable only on request and removes only its own entry', async () => {
    const startup = (await linuxAutostart(app, exe, { XDG_CONFIG_HOME: home }))!;
    expect(await startup.read()).toEqual({ openAtLogin: false });
    expect(await readdir(home)).toEqual(['Gitify App']);
    await startup.set(true);
    expect(await readFile(file, 'utf8')).toContain('Gitify App');
    expect(await startup.read()).toEqual({ openAtLogin: true });
    await writeFile(path.join(home, 'autostart', 'other.desktop'), 'other');
    await startup.set(false);
    await startup.set(false);
    expect(await startup.read()).toEqual({ openAtLogin: false });
    expect(await readdir(path.dirname(file))).toEqual(['other.desktop']);
  });

  it('ignores the AppImage environment of a parent application', async () => {
    const startup = (await linuxAutostart(app, exe, {
      XDG_CONFIG_HOME: home,
      APPIMAGE: path.join(home, 'Other.AppImage'),
      APPDIR: path.join(home, 'other'),
    }))!;
    await startup.set(true);
    expect(await readFile(file, 'utf8')).toContain('Gitify App');
  });

  it('uses the original AppImage, escapes Exec, and repairs stale paths on demand', async () => {
    const image = path.join(home, 'Gitify \\ $USER "test".AppImage');
    const startup = (await linuxAutostart(app, exe, { XDG_CONFIG_HOME: home, APPIMAGE: image }))!;
    await startup.set(true);
    const contents = await readFile(file, 'utf8');
    expect(contents).toContain(String.raw`Gitify \\\\ \\$USER \\"test\\".AppImage"`);
    expect(contents).not.toContain('Gitify App');
    const moved = (await linuxAutostart(app, exe, {
      XDG_CONFIG_HOME: home,
      APPIMAGE: image + '.new',
    }))!;
    expect(await moved.read()).toEqual({ openAtLogin: false });
    expect(await readFile(file, 'utf8')).toBe(contents);
    await moved.set(true);
    expect(await moved.read()).toEqual({ openAtLogin: true });
  });

  it.each(['Hidden=true', 'Hidden = true', 'X-GNOME-Autostart-enabled=false'])(
    'respects %s and external deletion',
    async (flag) => {
      vi.spyOn(os, 'homedir').mockReturnValue(home);
      const startup = (await linuxAutostart(app, exe, { XDG_CONFIG_HOME: 'relative' }))!;
      const fallback = path.join(home, '.config', 'autostart', 'gitify.desktop');
      await startup.set(true);
      await writeFile(fallback, `${flag}\n`, { flag: 'a' });
      expect(await startup.read()).toEqual({ openAtLogin: false });
      await startup.set(true);
      expect(await startup.read()).toEqual({ openAtLogin: true });
      await rm(fallback);
      expect(await startup.read()).toEqual({ openAtLogin: false });
    },
  );

  it('does not shadow a system-wide entry from a secondary XDG config directory', async () => {
    const system = path.join(home, 'system');
    await mkdir(path.join(system, 'autostart'), { recursive: true });
    await writeFile(path.join(system, 'autostart', 'gitify.desktop'), '[Desktop Entry]');
    expect(
      await linuxAutostart(app, exe, {
        XDG_CONFIG_HOME: home,
        XDG_CONFIG_DIRS: [path.join(home, 'empty'), system].join(':'),
      }),
    ).toBeNull();
  });

  it('keeps an external replacement made during an update', async () => {
    const startup = (await linuxAutostart(app, exe, { XDG_CONFIG_HOME: home }))!;
    await startup.set(true);
    const replacement = path.join(home, 'replacement.desktop');
    await writeFile(replacement, 'external');
    const original = fs.writeFileSync;
    vi.spyOn(fs, 'writeFileSync').mockImplementationOnce((...args) => {
      original(...args);
      fs.renameSync(replacement, file);
    });
    await startup.set(true);
    expect(await readFile(file, 'utf8')).toBe('external');
  });

  it('leaves a pre-existing, independently managed desktop file alone', async () => {
    const startup = (await linuxAutostart(app, exe, { XDG_CONFIG_HOME: home }))!;
    await mkdir(path.dirname(file));
    const original =
      '[Desktop Entry]\nName=Personal\n[Desktop Action Test]\nX-Gitify-Autostart=true\n';
    await writeFile(file, original);
    expect(await startup.read()).toBeNull();
    await startup.set(true);
    await startup.set(false);
    expect(await readFile(file, 'utf8')).toBe(original);
  });

  it('does not follow a symlink when toggling', async ({ skip }) => {
    skip(process.platform === 'win32');
    const startup = (await linuxAutostart(app, exe, { XDG_CONFIG_HOME: home }))!;
    await mkdir(path.dirname(file));
    await symlink(exe, file);
    expect(await startup.read()).toBeNull();
    await startup.set(true);
    await startup.set(false);
    expect(await readFile(file, 'utf8')).toBe('');
  });

  it('reports read and write errors without treating them as disabled', async () => {
    const startup = (await linuxAutostart(app, exe, { XDG_CONFIG_HOME: exe }))!;
    await expect(startup.read()).rejects.toMatchObject({ code: 'ENOTDIR' });
    await expect(startup.set(true)).rejects.toMatchObject({ code: 'ENOTDIR' });
  });

  it.each([
    { FLATPAK_ID: 'io.gitify.Gitify' },
    { SNAP: '/snap/gitify', SNAP_NAME: 'gitify' },
    { APPIMAGE: 'relative' },
    { APPIMAGE: '/app%name.AppImage' },
    { APPIMAGE: '/app=name.AppImage' },
    { APPIMAGE: '/bad\nExec=other' },
  ])('skips unsupported launches %j', async (env) => {
    expect(await linuxAutostart(app, exe, env)).toBeNull();
  });

  it('does not register the system Electron binary', async () => {
    const electron = path.join(home, 'electron');
    await writeFile(electron, '');
    expect(await linuxAutostart(electron, exe, {})).toBeNull();
  });
});
