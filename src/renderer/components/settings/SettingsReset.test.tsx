import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';

import { useConfigurationStore } from '../../stores/configuration';

import * as logger from '../../utils/core/logger';
import { SettingsReset } from './SettingsReset';

describe('renderer/components/settings/SettingsReset.tsx', () => {
  const resetSettings = vi.fn();

  beforeEach(() => {
    useConfigurationStore.setState({ resetSettings });
  });

  afterEach(() => {
    act(() => useConfigurationStore.setState(useConfigurationStore.getInitialState()));
  });

  it('resets the settings after confirmation', async () => {
    const info = vi.spyOn(logger, 'rendererLogInfo').mockImplementation(vi.fn());
    renderWithProviders(<SettingsReset />);

    await userEvent.click(screen.getByTestId('settings-reset'));
    await userEvent.click(screen.getByText('Reset'));

    expect(resetSettings).toHaveBeenCalledOnce();
    expect(window.gitify.setAutoLaunch).not.toHaveBeenCalled();
    expect(info).toHaveBeenCalledOnce();
  });

  it.each([{ error: 'changed' as const }, { readOnly: true }])(
    'does not report success after a reset with %o',
    async (failure) => {
      const info = vi.spyOn(logger, 'rendererLogInfo').mockImplementation(vi.fn());
      const snapshot = await window.gitify.configuration.initialize({});
      resetSettings.mockImplementationOnce(async () =>
        useConfigurationStore.setState({ snapshot: { ...snapshot, ...failure } }),
      );
      renderWithProviders(<SettingsReset />);

      await userEvent.click(screen.getByTestId('settings-reset'));
      await userEvent.click(screen.getByText('Reset'));

      expect(resetSettings).toHaveBeenCalledOnce();
      expect(info).not.toHaveBeenCalled();
    },
  );

  it('keeps the settings when cancelled', async () => {
    renderWithProviders(<SettingsReset />);

    await userEvent.click(screen.getByTestId('settings-reset'));
    await userEvent.click(screen.getByText('Cancel'));

    expect(resetSettings).not.toHaveBeenCalled();
  });
});
