import type { FiltersState } from '../renderer/stores/types';

import type { SettingsState } from '../renderer/types';
import type { Language } from './i18n/types';

export interface ConfigDocument {
  version: 1;
  $schema?: string;
  settings?: Partial<SettingsState> & { language?: Language };
  filters?: Partial<Omit<FiltersState, 'accounts'>>;
}

export type ConfigPatch = Pick<ConfigDocument, 'settings' | 'filters'>;

export interface ConfigSnapshot {
  config: ConfigDocument;
  path: string;
  revision: number;
  readOnly: boolean;
  preserveLegacy?: boolean;
  error: 'invalid' | 'unreadable' | 'missing' | 'changed' | 'write' | 'unavailable' | null;
  detail?: string;
  language: Language;
}
