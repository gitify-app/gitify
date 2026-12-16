import { createRoot } from 'react-dom/client';

import {
  useAccountsStore,
  useFiltersStore,
  useSettingsStore,
  useShortcutRegistrationStore,
} from './stores';

import { AppErrorBoundary } from './components/AppErrorBoundary';

import { App } from './App';
import { initializeLanguage } from './i18n';
import { queryClient } from './utils/api/queryClient';
import { rendererLogError, toError } from './utils/core/logger';

const container = document.getElementById('root');
const root = createRoot(container!);

// The tray can request a reset before language initialization finishes and React mounts.
window.gitify.onResetApp(() => {
  useAccountsStore.getState().reset();
  useSettingsStore.getState().reset();
  useFiltersStore.getState().reset();
  queryClient.clear();
  useShortcutRegistrationStore.getState().reset();
  window.gitify.nativeNotifications.removeAll();
});

void initializeLanguage()
  .catch((error) => {
    rendererLogError('language', 'Unable to initialize application language', toError(error));
  })
  .then(() =>
    root.render(
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>,
    ),
  );
