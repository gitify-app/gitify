import type { FiltersState } from '../renderer/stores/types';

import type { SettingsState } from '../renderer/types';
import type { Language } from './i18n/types';

export interface ConfigDocument {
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
  /** A legacy login preference already applied on this device. */
  migratedLoginItem?: boolean;
  error: 'invalid' | 'unreadable' | 'missing' | 'changed' | 'write' | 'unavailable' | null;
  detail?: string;
  language: Language;
}
