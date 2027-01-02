import fs from 'node:fs';
import path from 'node:path';

import { app } from 'electron';

import { createInstance } from 'i18next';

import enNative from '../shared/i18n/locales/en/native.json';
import jaNative from '../shared/i18n/locales/ja/native.json';
import zhHansNative from '../shared/i18n/locales/zh-Hans/native.json';
import {
  DEFAULT_LANGUAGE,
  isLanguage,
  type Language,
  type LanguageState,
  resolveLanguage,
} from '../shared/i18n/types';
import { logWarn, toError } from '../shared/logger';

export const i18n = createInstance();
void i18n.init({
  resources: {
    en: { native: enNative },
    'zh-Hans': { native: zhHansNative },
    ja: { native: jaNative },
  },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  initAsync: false,
  interpolation: { escapeValue: false },
});

let state: LanguageState = { language: DEFAULT_LANGUAGE, preference: null };

const preferencePath = () => path.join(app.getPath('userData'), 'language.json');

export function applyPreference(preference: Language | null): void {
  let language = preference ?? DEFAULT_LANGUAGE;
  if (preference === null) {
    try {
      language = resolveLanguage(null, app.getPreferredSystemLanguages());
    } catch (error) {
      logWarn('language', 'Unable to read system language; using English', [
        toError(error).message,
      ]);
    }
  }
  state = { language, preference };
  void i18n.changeLanguage(language);
}

export function readLegacyLanguage(): Language | null {
  let preference: Language | null = null;
  try {
    const stored: unknown = JSON.parse(fs.readFileSync(preferencePath(), 'utf8'));
    if (
      !stored ||
      typeof stored !== 'object' ||
      !('preference' in stored) ||
      (stored.preference !== null && !isLanguage(stored.preference))
    ) {
      throw new Error('Invalid language preference file');
    }
    preference = stored.preference;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      logWarn('language', 'Unable to read language preference; using system language', [
        toError(error).message,
      ]);
    }
  }
  return preference;
}

export function getLanguageState(): LanguageState {
  return { ...state };
}
