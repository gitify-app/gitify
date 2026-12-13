import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import { mockSettings } from '../../__mocks__/state-mocks';

import { useSettingsStore } from '../../stores';

import { DisplaySettings } from './DisplaySettings';

describe('renderer/components/settings/DisplaySettings.tsx', () => {
  let toggleSettingSpy: ReturnType<typeof vi.spyOn>;
  let updateSettingSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    toggleSettingSpy = vi.spyOn(useSettingsStore.getState(), 'toggleSetting');
    updateSettingSpy = vi.spyOn(useSettingsStore.getState(), 'updateSetting');
  });

  it('changes the groupBy choice', async () => {
    await act(async () => {
      renderWithProviders(<DisplaySettings />);
    });

    await userEvent.click(screen.getByRole('button', { name: 'Date' }));

    expect(updateSettingSpy).toHaveBeenCalledTimes(1);
    expect(updateSettingSpy).toHaveBeenCalledWith('groupBy', 'DATE');
  });

  it.each([
    ['Show full titles', 'wrapNotificationTitle'],
    ['Show reference', 'showNumber'],
    ['Show metrics', 'showPills'],
  ] as const)('toggles %s switch', async (label, setting) => {
    await act(async () => {
      renderWithProviders(<DisplaySettings />);
    });

    await userEvent.click(screen.getByRole('button', { name: label }));

    expect(toggleSettingSpy).toHaveBeenCalledTimes(1);
    expect(toggleSettingSpy).toHaveBeenCalledWith(setting);
  });

  it('shows the shared display controls even when detailed notifications are disabled', async () => {
    await act(async () => {
      renderWithProviders(<DisplaySettings />, {
        settings: { ...mockSettings, detailedNotifications: false },
      });
    });

    expect(screen.getByRole('button', { name: 'Show metrics' })).toBeInTheDocument();
  });

  it.each([['Group by'], ['Show full titles'], ['Show reference'], ['Show metrics']] as const)(
    'renders the %s tooltip',
    async (label) => {
      await act(async () => {
        renderWithProviders(<DisplaySettings />);
      });

      expect(screen.getByRole('button', { name: `Help: ${label}` })).toBeInTheDocument();
    },
  );
});
