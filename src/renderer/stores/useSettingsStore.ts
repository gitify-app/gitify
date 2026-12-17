import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

import type { SettingsStore } from './types';

import { DEFAULT_SETTINGS_STATE } from './defaults';

// Portable preferences are hydrated before rendering by connectConfiguration.
const useSettingsStore = create<SettingsStore>()(
  subscribeWithSelector((set) => ({
    ...DEFAULT_SETTINGS_STATE,

    updateSetting: (name, value) => {
      set({ [name]: value });
    },

    toggleSetting: (name) => {
      set((state) => {
        const current = state[name];

        if (typeof current !== 'boolean') {
          throw new TypeError(`toggleSetting: '${String(name)}' is not a boolean setting`);
        }

        return { [name]: !current };
      });
    },

    reset: () => {
      set({ ...DEFAULT_SETTINGS_STATE });
    },
  })),
);

export default useSettingsStore;
