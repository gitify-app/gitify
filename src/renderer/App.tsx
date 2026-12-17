import { useEffect } from 'react';

import { BaseStyles } from '@primer/react';
import { ThemeProvider } from '@primer/react/next';

import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';

import { useConfigurationStore } from './stores/configuration';
import { initializeStoreSubscriptions } from './stores/subscriptions';

import { GlobalEffects } from './components/GlobalEffects';

import { router } from './router';
import './App.css';
import { queryClient } from './utils/api/queryClient';
import { rendererLogError, toError } from './utils/core/logger';

export function App() {
  // Until the first valid read, keep the UI available without applying
  // fallback login, update and notification preferences to the OS.
  const preferencesReady = useConfigurationStore((s) => s.hasValidConfig);
  useEffect(() => {
    if (preferencesReady) {
      return initializeStoreSubscriptions();
    }
  }, [preferencesReady]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BaseStyles>
          {preferencesReady && <GlobalEffects />}
          <RouterProvider
            onError={(error) => rendererLogError('router', 'Router error', toError(error))}
            router={router}
          />
        </BaseStyles>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
