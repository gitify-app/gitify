import { useEffect } from 'react';

import { useSettingsStore, useShortcutRegistrationStore } from '../stores';

import { applyKeyboardShortcut } from '../utils/system/comms';

/**
 * Registers the global open/close shortcut whenever the setting changes,
 * leaving the requested accelerator intact if this machine cannot bind it.
 *
 * Mount once at the app level (GlobalEffects).
 */
export function useShortcutRegistration(): void {
  const keyboardShortcut = useSettingsStore((s) => s.keyboardShortcut);
  const openGitifyShortcut = useSettingsStore((s) => s.openGitifyShortcut);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const result = await applyKeyboardShortcut({
        enabled: keyboardShortcut,
        accelerator: openGitifyShortcut,
      });

      if (cancelled) {
        return;
      }

      const { setLastAppliedShortcut, setShortcutRegistrationError } =
        useShortcutRegistrationStore.getState();

      if (!result.success) {
        setShortcutRegistrationError(
          'This shortcut could not be registered. It may already be in use.',
        );
        return;
      }

      setLastAppliedShortcut(openGitifyShortcut);
      setShortcutRegistrationError(null);
    })();

    return () => {
      cancelled = true;
    };
  }, [keyboardShortcut, openGitifyShortcut]);
}
