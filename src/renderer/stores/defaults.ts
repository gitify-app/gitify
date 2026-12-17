import schema from '../../shared/config.schema.json';
import type { PortableFilters, SettingsState } from '../../shared/configuration';

import type { AccountsState, FiltersState } from './types';

export const DEFAULT_ACCOUNTS_STATE: AccountsState = { accounts: [] };

// Use the generated schema so the renderer doesn't need to load Zod.
function defaults<T>(fields: Record<keyof T, { default: unknown }>): T {
  return Object.fromEntries(
    Object.entries<{ default: unknown }>(fields).map(([name, field]) => [name, field.default]),
  ) as T;
}

const { language: _language, ...settings } = schema.properties.settings.properties;
export const DEFAULT_SETTINGS_STATE = defaults<SettingsState>(settings);
export const DEFAULT_FILTERS_STATE: FiltersState = {
  ...defaults<PortableFilters>(schema.properties.filters.properties),
  accounts: [],
};
