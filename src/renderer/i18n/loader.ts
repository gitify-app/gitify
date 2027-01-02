import { initReactI18next } from 'react-i18next';

import i18n from 'i18next';

import { DEFAULT_LANGUAGE, type Language, SUPPORTED_LANGUAGES } from './types';

// Locales
import enTranslation from './locales/en.json';
import jaTranslation from './locales/ja.json';
import zhHansTranslation from './locales/zh-Hans.json';

const LANGUAGE_STARTUP_TIMEOUT_MS = 2000;

const locales: Record<Language, typeof enTranslation> = {
  en: enTranslation,
  'zh-Hans': zhHansTranslation,
  ja: jaTranslation,
};

const resources = Object.fromEntries(
  Object.entries(locales).map(([lng, data]) => [lng, { translation: data }]),
) as Record<Language, { translation: typeof enTranslation }>;

void i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: [...SUPPORTED_LANGUAGES],
  load: 'currentOnly',
  initAsync: false,
  debug: process.env.NODE_ENV === 'development',
  interpolation: {
    escapeValue: false, // not needed for react as it escapes by default
  },
});
i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});

/**
 * Apply the main process's persisted or system-resolved language before rendering.
 *
 * @throws If the main process cannot provide its language state.
 */
export async function initializeLanguage(): Promise<void> {
  // Race only the read so a late reply cannot override a subsequent user choice.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { language } = await Promise.race([
      window.gitify.language.get(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Timed out waiting for the application language')),
          LANGUAGE_STARTUP_TIMEOUT_MS,
        );
      }),
    ]);
    await i18n.changeLanguage(language);
  } finally {
    clearTimeout(timer);
  }
}

/** Read the current language supplied by the main process. */
export function loadLanguageLocale(): Language {
  return i18n.language as Language;
}

/**
 * Ask the main process to persist the choice before changing the renderer language.
 *
 * @param language - The supported language selected by the user.
 * @throws If persistence or language synchronization fails; the current language is retained.
 */
export async function setLanguage(language: Language): Promise<void> {
  const state = await window.gitify.language.set(language);
  await i18n.changeLanguage(state.language);
}

export default i18n;
