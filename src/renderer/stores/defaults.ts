import type { PortableFilters, SettingsState } from '../../shared/configuration';

import type { AccountsState, FiltersState } from './types';

declare const __GITIFY_CONFIG_DEFAULTS__: { settings: SettingsState; filters: PortableFilters };

export const DEFAULT_ACCOUNTS_STATE: AccountsState = { accounts: [] };
export const DEFAULT_SETTINGS_STATE = { ...__GITIFY_CONFIG_DEFAULTS__.settings };
export const DEFAULT_FILTERS_STATE: FiltersState = {
  ...__GITIFY_CONFIG_DEFAULTS__.filters,
  accounts: [],
};
