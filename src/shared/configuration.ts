import type { z } from 'zod';

import type { Language } from './i18n/types';

import type { configSchema } from './configSchema';

export type ConfigDocument = z.output<typeof configSchema>;
export type SettingsState = Required<Omit<NonNullable<ConfigDocument['settings']>, 'language'>>;
export type PortableFilters = Required<NonNullable<ConfigDocument['filters']>>;

export type ConfigPatch = Pick<ConfigDocument, 'settings' | 'filters'>;

export interface ConfigSnapshot {
  config: ConfigDocument;
  path: string;
  revision: number;
  readOnly: boolean;
  newerSchema?: boolean;
  preserveLegacy?: boolean;
  error: 'invalid' | 'unreadable' | 'missing' | 'changed' | 'write' | 'unavailable' | null;
  detail?: string;
  language: Language;
}
