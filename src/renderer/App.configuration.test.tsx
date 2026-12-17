import { act, render } from '@testing-library/react';

import { connectConfiguration, useConfigurationStore } from './stores/configuration';
import { initializeStoreSubscriptions } from './stores/subscriptions';

import { GlobalEffects } from './components/GlobalEffects';

import { App } from './App';

vi.mock('./router', () => ({ router: {} }));
vi.mock('react-router/dom', () => ({ RouterProvider: () => null }));
vi.mock('./stores/subscriptions', () => ({ initializeStoreSubscriptions: vi.fn() }));
vi.mock('./components/GlobalEffects', () => ({ GlobalEffects: vi.fn(() => null) }));

it('defers native startup effects until the first valid configuration and retains them on later failures', async () => {
  const snapshot = await window.gitify.configuration.initialize({});
  vi.mocked(window.gitify.configuration.initialize).mockRejectedValueOnce(new Error('Unavailable'));
  const connection = connectConfiguration();
  await connection.ready;
  const publish = vi.mocked(window.gitify.configuration.onChange).mock.calls[0][0];
  const result = render(<App />);
  try {
    expect(initializeStoreSubscriptions).not.toHaveBeenCalled();
    expect(GlobalEffects).not.toHaveBeenCalled();
    act(() => publish({ ...snapshot, error: 'invalid', readOnly: true }));
    expect(initializeStoreSubscriptions).not.toHaveBeenCalled();
    act(() => publish({ ...snapshot, revision: 2 }));
    expect(initializeStoreSubscriptions).toHaveBeenCalledOnce();
    act(() => publish({ ...snapshot, revision: 3, error: 'unreadable', readOnly: true }));
    expect(useConfigurationStore.getState().hasValidConfig).toBe(true);
    expect(initializeStoreSubscriptions).toHaveBeenCalledOnce();
    expect(GlobalEffects).toHaveBeenCalled();
  } finally {
    connection.dispose();
    result.unmount();
    useConfigurationStore.setState(useConfigurationStore.getInitialState());
  }
});
