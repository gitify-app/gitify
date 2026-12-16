import { act, render } from '@testing-library/react';

import { useConfigurationStore } from './stores/configuration';
import { initializeStoreSubscriptions } from './stores/subscriptions';

import { GlobalEffects } from './components/GlobalEffects';

import { App } from './App';

vi.mock('./router', () => ({ router: {} }));
vi.mock('react-router/dom', () => ({ RouterProvider: () => null }));
vi.mock('./stores/subscriptions', () => ({ initializeStoreSubscriptions: vi.fn() }));
vi.mock('./components/GlobalEffects', () => ({ GlobalEffects: vi.fn(() => null) }));

it('defers native startup effects until a timed-out first read recovers', async () => {
  const snapshot = await window.gitify.configuration.initialize({});
  useConfigurationStore.setState({
    snapshot: { ...snapshot, revision: -1, readOnly: true, error: 'unavailable' },
  });
  const result = render(<App />);
  try {
    expect(initializeStoreSubscriptions).not.toHaveBeenCalled();
    expect(GlobalEffects).not.toHaveBeenCalled();
    act(() => useConfigurationStore.setState({ snapshot }));
    expect(initializeStoreSubscriptions).toHaveBeenCalledOnce();
    expect(GlobalEffects).toHaveBeenCalled();
  } finally {
    result.unmount();
    useConfigurationStore.setState(useConfigurationStore.getInitialState());
  }
});
