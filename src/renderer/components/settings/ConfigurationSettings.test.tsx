import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import { mockAuth } from '../../__mocks__/state-mocks';

import { FiltersRoute } from '../../routes/Filters';
import { useFiltersStore } from '../../stores';
import { useConfigurationStore } from '../../stores/configuration';

import { ConfigurationNotice, ConfigurationSettings } from './ConfigurationSettings';

afterEach(() => {
  act(() => useConfigurationStore.setState(useConfigurationStore.getInitialState()));
});

it('shows the path only while the file cannot be opened', async () => {
  const snapshot = await window.gitify.configuration.initialize({});
  useConfigurationStore.setState({ snapshot });
  vi.mocked(window.gitify.configuration.open)
    .mockRejectedValueOnce(new Error('No handler'))
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  renderWithProviders(<ConfigurationSettings />);
  const open = screen.getByRole('button', { name: 'Open file' });
  expect(screen.queryByText(snapshot.path)).not.toBeInTheDocument();
  await userEvent.click(open);
  expect(await screen.findByRole('alert')).toHaveTextContent(snapshot.path);
  await userEvent.click(open);
  expect(await screen.findByRole('alert')).toHaveTextContent(/Copy this path/);
  await userEvent.click(open);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('offers a retry only when the configuration is unavailable', async () => {
  const snapshot = await window.gitify.configuration.initialize({});
  const reload = vi.fn();
  useConfigurationStore.setState({
    snapshot: { ...snapshot, error: 'invalid', readOnly: true },
    reload,
  });
  renderWithProviders(<ConfigurationNotice />);
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  act(() =>
    useConfigurationStore.setState({
      snapshot: { ...snapshot, error: 'unavailable', readOnly: true },
    }),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(reload).toHaveBeenCalledOnce();
});

it('shows the configuration failure until recovery', async () => {
  const snapshot = await window.gitify.configuration.initialize({});
  useConfigurationStore.setState({
    snapshot: { ...snapshot, error: 'invalid', readOnly: true, detail: '/settings/theme' },
  });
  renderWithProviders(<ConfigurationNotice />);
  expect(screen.getByText('/settings/theme')).toBeInTheDocument();
  act(() => useConfigurationStore.setState({ snapshot }));
  expect(screen.queryByText('/settings/theme')).not.toBeInTheDocument();
});

it('keeps account selection local and enabled for managed filters', async () => {
  const snapshot = await window.gitify.configuration.initialize({});
  useConfigurationStore.setState({ snapshot: { ...snapshot, readOnly: true } });
  await act(async () => {
    renderWithProviders(<FiltersRoute />, { accounts: mockAuth.accounts });
  });
  expect(screen.getByText(/read-only/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Clear filters' })).toBeDisabled();
  const account = screen.getAllByTestId(/^checkbox-account-/)[0];
  expect(account).toBeEnabled();
  await userEvent.click(account);
  expect(useFiltersStore.getState().accounts).toHaveLength(1);
  expect(screen.getAllByRole('checkbox').at(-1)).toBeDisabled();
});
