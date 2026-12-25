import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { Theme } from '../../renderer/types';

import { applyPreference, getLanguageState, i18n } from '../language';
import { ConfigurationFile } from './file';
import { ConfigurationService, getConfiguration } from './service';

let directory: string;
let filename: string;
vi.mock('electron', () => ({
  app: {
    isPackaged: true,
    getVersion: () => '8.5.0',
    getPath: () => directory,
    getPreferredSystemLanguages: () => ['en'],
  },
}));
beforeEach(() => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'gitify-preferences-'));
  filename = path.join(directory, 'config.json');
  applyPreference(null);
});
afterEach(() => {
  fs.rmSync(directory, { recursive: true, force: true });
});

it('migrates early native preferences alongside legacy renderer data and resets before quitting', () => {
  fs.writeFileSync(path.join(directory, 'UseX11Backend'), '');
  fs.writeFileSync(path.join(directory, 'language.json'), '{"preference":"zh-Hans"}');
  const service = new ConfigurationService(new ConfigurationFile(filename), false);
  expect(service.startupSettings).toEqual({ useX11Backend: true, language: 'zh-Hans' });
  expect(service.initialize({ settings: { theme: Theme.DARK } }).config.settings).toEqual({
    language: 'zh-Hans',
    useX11Backend: true,
    theme: 'DARK',
  });
  expect(i18n.language).toBe('zh-Hans');
  service.resetForQuit();
  service.update({ settings: { theme: Theme.DARK } });
  expect(JSON.parse(fs.readFileSync(filename, 'utf8')).settings).toBeUndefined();
  expect(getLanguageState().preference).toBeNull();
  fs.unlinkSync(filename);
  const restarted = new ConfigurationService(new ConfigurationFile(filename), false);
  expect(restarted.initialize({}).config.settings).toBeUndefined();
});

it('does not seed a custom profile with preferences from this machine', () => {
  fs.writeFileSync(path.join(directory, 'UseX11Backend'), '');
  const service = new ConfigurationService(new ConfigurationFile(filename), true);
  expect(service.initialize({ settings: { theme: Theme.DARK } })).toMatchObject({
    preserveLegacy: true,
    config: { $schema: expect.stringMatching(/^file:\/\/.*\/config\.schema\.json$/) },
  });
  expect(service.file.current.config.settings).toBeUndefined();
});

it('uses an existing file before first render, reloads language, and persists before notifying', () => {
  fs.writeFileSync(filename, '{"settings":{"language":"zh-Hans"}}');
  const service = new ConfigurationService(new ConfigurationFile(filename), false);
  expect(service.startupSettings?.language).toBe('zh-Hans');
  const start = service.initialize({ settings: { theme: Theme.DARK } });
  expect(start.language).toBe('zh-Hans');
  const changed = vi.fn(() => {
    expect(JSON.parse(fs.readFileSync(filename, 'utf8')).settings.language).toBe('en');
  });
  const stop = service.watch(changed);
  try {
    service.setLanguage('en');
    expect(changed).toHaveBeenCalledOnce();
    expect(i18n.language).toBe('en');
    fs.writeFileSync(filename, '{"settings":{"language":"zh-Hans"}}');
    expect(service.reload().revision).toBeGreaterThan(start.revision);
    expect(i18n.language).toBe('zh-Hans');
  } finally {
    stop();
  }
});

it('resets the settings and language together and keeps the filters', () => {
  const service = new ConfigurationService(new ConfigurationFile(filename), false);
  service.initialize({
    settings: { language: 'zh-Hans', theme: Theme.DARK },
    filters: { states: ['open'] },
  });
  expect(service.resetSettings().error).toBeNull();
  expect(getLanguageState().preference).toBeNull();
  const saved = JSON.parse(fs.readFileSync(filename, 'utf8'));
  expect(saved.settings).toBeUndefined();
  expect(saved.filters).toEqual({ states: ['open'] });
});

it('reports an unseen external edit and resets nothing', () => {
  const service = new ConfigurationService(new ConfigurationFile(filename), false);
  service.initialize({ settings: { language: 'zh-Hans', theme: Theme.DARK } });
  const edited = '{"settings":{"language":"zh-Hans","theme":"LIGHT"}}';
  fs.writeFileSync(filename, edited);
  expect(service.resetSettings().error).toBe('changed');
  expect(fs.readFileSync(filename, 'utf8')).toBe(edited);
  expect(service.resetSettings().error).toBeNull();
});

it('clears an unseen external edit during a full reset', () => {
  const service = new ConfigurationService(new ConfigurationFile(filename), false);
  service.initialize({ settings: { theme: Theme.DARK } });
  fs.writeFileSync(filename, '{"settings":{"theme":"LIGHT"}}');
  service.resetForQuit();
  expect(JSON.parse(fs.readFileSync(filename, 'utf8')).settings).toBeUndefined();
});

it('preserves active language and file on invalid preference or write failure', () => {
  const service = new ConfigurationService(new ConfigurationFile(filename), false);
  service.initialize({ settings: { language: 'zh-Hans' } });
  expect(() => service.setLanguage('fr')).toThrow('Invalid language');
  fs.writeFileSync(filename, '{');
  expect(() => service.setLanguage('en')).toThrow('Unable to save');
  expect(getLanguageState().preference).toBe('zh-Hans');
  expect(fs.readFileSync(filename, 'utf8')).toBe('{');
});

it('uses the installed Gitify version for the generated editor hint', () => {
  vi.stubEnv('GITIFY_CONFIG_PATH', filename);
  try {
    expect(getConfiguration().initialize({}).config).toEqual({
      $schema: 'https://github.com/gitify-app/gitify/releases/download/v8.5.0/config.schema.json',
    });
  } finally {
    vi.unstubAllEnvs();
  }
});
