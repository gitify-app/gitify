import fs from 'node:fs';
import path from 'node:path';

import { app } from 'electron';

import type { ConfigPatch, ConfigSnapshot } from '../../shared/configuration';
import { isLanguage } from '../../shared/i18n/types';
import { logWarn } from '../../shared/logger';

import { applyPreference, getLanguageState, readLegacyLanguage } from '../language';
import { configurationPath, ConfigurationFile } from './file';

/** One writer in main, including the preferences needed before the window exists. */
export class ConfigurationService {
  private revision = 0;
  private resetting = false;
  private readonly legacySettings: ConfigPatch['settings'];
  private publish?: (snapshot: ConfigSnapshot) => void;

  constructor(
    readonly file: ConfigurationFile,
    private readonly custom: boolean,
  ) {
    if (!custom && file.current.error === 'missing') {
      const language = readLegacyLanguage();
      const useX11Backend = fs.existsSync(path.join(app.getPath('userData'), 'UseX11Backend'));
      this.legacySettings = {
        ...(language && { language }),
        ...(useX11Backend && { useX11Backend }),
      };
    }
  }

  get startupSettings() {
    return this.file.current.config.settings ?? this.legacySettings;
  }

  initialize(legacy: ConfigPatch): ConfigSnapshot {
    if (this.resetting) {
      return this.snapshot();
    }
    const seed = this.custom
      ? {}
      : { filters: legacy?.filters, settings: { ...legacy?.settings, ...this.legacySettings } };
    const state = this.file.initialize(seed);
    if (!this.custom && !state.error) {
      // Retire old native preferences only once a valid replacement is on disk.
      // Otherwise removing config.json after a reset could restore stale values.
      for (const name of ['language.json', 'UseX11Backend']) {
        try {
          fs.rmSync(path.join(app.getPath('userData'), name), { force: true });
        } catch {
          logWarn('configuration', 'Unable to remove a legacy preference file');
        }
      }
    }
    return this.snapshot(state);
  }

  private snapshot(state = this.file.current): ConfigSnapshot {
    const preference = state.config.settings?.language ?? null;
    if (getLanguageState().preference !== preference) {
      applyPreference(preference);
    }
    return {
      ...state,
      path: this.file.filename,
      revision: ++this.revision,
      language: getLanguageState().language,
      preserveLegacy: this.custom,
    };
  }

  update(patch: ConfigPatch, previous?: ConfigPatch) {
    return this.snapshot(this.resetting ? this.file.current : this.file.update(patch, previous));
  }

  setLanguage(value: unknown) {
    if (!isLanguage(value)) {
      throw new Error('Invalid language preference');
    }
    const result = this.update({ settings: { language: value } });
    this.publish?.(result);
    if (this.resetting || result.error || result.readOnly) {
      throw new Error('Unable to save language');
    }
    return getLanguageState();
  }

  reload() {
    return this.snapshot(this.file.reload());
  }

  reset() {
    return this.snapshot(this.file.reset());
  }

  /** Removing the settings also makes the language follow the system. */
  resetSettings() {
    return this.snapshot(
      this.resetting ? this.file.current : this.file.reset({ keepFilters: true }),
    );
  }

  resetForQuit() {
    // Read any edit the watcher has not seen, so it cannot block the reset.
    this.file.reload();
    // A managed file must never prevent signing out. Keep it intact on disk.
    if (!this.file.current.readOnly && this.reset().error) {
      throw new Error('Unable to reset configuration');
    }
    this.resetting = true;
  }

  watch(publish: (snapshot: ConfigSnapshot) => void) {
    this.publish = publish;
    const stop = this.file.watch((state) => {
      if (!this.resetting) {
        publish(this.snapshot(state));
      }
    });
    return () => {
      this.publish = undefined;
      stop();
    };
  }
}

let instance: ConfigurationService | undefined;
export function getConfiguration() {
  if (!instance) {
    const filename = configurationPath(app.getPath('home'), app.getPath('appData'), app.isPackaged);
    instance = new ConfigurationService(
      new ConfigurationFile(filename, app.getVersion(), app.isPackaged),
      Boolean(process.env.GITIFY_CONFIG_PATH),
    );
  }
  return instance;
}
