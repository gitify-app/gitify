import { act, renderHook } from '@testing-library/react';

import { DesignLanguage, OpenPreference, type Percentage, Theme } from '../types';

import { DEFAULT_SETTINGS_STATE } from './defaults';
import useSettingsStore from './useSettingsStore';

describe('renderer/stores/useSettingsStore.ts', () => {
  test('starts with default settings', () => {
    const { result } = renderHook(() => useSettingsStore());

    expect(result.current).toMatchObject(DEFAULT_SETTINGS_STATE);
  });

  describe('Toggle Setting', () => {
    test('toggles a representative setting', () => {
      const { result } = renderHook(() => useSettingsStore());

      expect(result.current.keepWindowOnBlur).toBe(false);

      act(() => {
        result.current.toggleSetting('keepWindowOnBlur');
      });

      expect(result.current.keepWindowOnBlur).toBe(true);
    });

    test('throws error toggling non-boolean settings', () => {
      const { result } = renderHook(() => useSettingsStore());

      expect(() => {
        act(() => {
          result.current.toggleSetting('openLinks');
        });
      }).toThrow("toggleSetting: 'openLinks' is not a boolean setting");
    });
  });

  describe('Update Setting', () => {
    test('updates a representative appearance setting', () => {
      const { result } = renderHook(() => useSettingsStore());

      act(() => {
        result.current.updateSetting('theme', Theme.DARK);
      });

      expect(result.current.theme).toBe(Theme.DARK);
    });

    test('updates a representative notification setting', () => {
      const { result } = renderHook(() => useSettingsStore());

      act(() => {
        result.current.updateSetting('markAsDoneOnOpen', false);
      });

      expect(result.current.markAsDoneOnOpen).toBe(false);
    });

    test('updates a representative tray setting', () => {
      const { result } = renderHook(() => useSettingsStore());

      act(() => {
        result.current.updateSetting('showNotificationsCountInTray', false);
      });

      expect(result.current.showNotificationsCountInTray).toBe(false);
    });

    test('updates a representative system setting', () => {
      const { result } = renderHook(() => useSettingsStore());

      act(() => {
        result.current.updateSetting('openLinks', OpenPreference.BACKGROUND);
      });

      expect(result.current.openLinks).toBe(OpenPreference.BACKGROUND);
    });

    test('updates arbitrary setting key', () => {
      const { result } = renderHook(() => useSettingsStore());
      act(() => {
        result.current.updateSetting('zoomPercentage', 150 as Percentage);
      });
      expect(result.current.zoomPercentage).toBe(150);
    });

    test('updates multiple settings independently', () => {
      const { result } = renderHook(() => useSettingsStore());

      act(() => {
        result.current.updateSetting('theme', Theme.DARK);
        result.current.updateSetting('markAsDoneOnOpen', false);
        result.current.updateSetting('openLinks', OpenPreference.BACKGROUND);
      });

      expect(result.current.theme).toBe(Theme.DARK);
      expect(result.current.markAsDoneOnOpen).toBe(false);
      expect(result.current.openLinks).toBe(OpenPreference.BACKGROUND);
    });
  });

  describe('Reset', () => {
    test('resets all settings to default', () => {
      const { result } = renderHook(() => useSettingsStore());

      act(() => {
        result.current.updateSetting('theme', Theme.DARK);
        result.current.updateSetting('markAsDoneOnOpen', false);
        result.current.updateSetting('zoomPercentage', 150 as Percentage);
        result.current.updateSetting('openLinks', OpenPreference.BACKGROUND);
        result.current.reset();
      });

      expect(result.current).toMatchObject(DEFAULT_SETTINGS_STATE);
    });
  });

  test('defaults the design language to Classic', () => {
    const { result } = renderHook(() => useSettingsStore());

    expect(result.current.designLanguage).toBe(DesignLanguage.CLASSIC);
  });

  test('updates the design language', () => {
    const { result } = renderHook(() => useSettingsStore());

    act(() => {
      result.current.updateSetting('designLanguage', DesignLanguage.GLASS);
    });

    expect(result.current.designLanguage).toBe(DesignLanguage.GLASS);
  });
});
