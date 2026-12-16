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

it('shows the path, handles failed editor launches and lets the user cancel a reset', async () => {
  const snapshot = await window.gitify.configuration.initialize({});
  const reset = vi.fn();
  useConfigurationStore.setState({ snapshot, reset });
  vi.mocked(window.gitify.configuration.open).mockRejectedValueOnce(new Error('No handler'));
  renderWithProviders(<ConfigurationSettings />);
  expect(screen.getByText(snapshot.path)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Open file' }));
  expect(await screen.findByText(/Copy the path/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Reset file' }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(reset).not.toHaveBeenCalled();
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
