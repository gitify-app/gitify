import './layers.css';
import { createRoot } from 'react-dom/client';

import {
  useAccountsStore,
  useFiltersStore,
  useSettingsStore,
  useShortcutRegistrationStore,
} from './stores';
import { connectConfiguration } from './stores/configuration';

import { AppErrorBoundary } from './components/AppErrorBoundary';

import { App } from './App';
import { initializeLanguage } from './i18n';
import { queryClient } from './utils/api/queryClient';
import { rendererLogError, toError } from './utils/core/logger';

const container = document.getElementById('root');
const root = createRoot(container!);

const languageReady = initializeLanguage().catch((error) => {
  rendererLogError('language', 'Unable to initialize application language', toError(error));
});
const configuration = connectConfiguration(languageReady);

// The tray can request a reset before language initialization finishes and React mounts.
window.gitify.onResetApp(() => {
  configuration.dispose({ reset: true });
  useAccountsStore.getState().reset();
  useSettingsStore.getState().reset();
  useFiltersStore.getState().reset();
  queryClient.clear();
  useShortcutRegistrationStore.getState().reset();
  window.gitify.nativeNotifications.removeAll();
});

void configuration.ready.then(() =>
  root.render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>,
  ),
);
