import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import { mockSettings } from '../../__mocks__/state-mocks';

import { useSettingsStore } from '../../stores';

import type { Percentage } from '../../types';

import * as audio from '../../utils/system/audio';
import { AlertSettings } from './AlertSettings';

describe('renderer/components/settings/AlertSettings.tsx', () => {
  let toggleSettingSpy: ReturnType<typeof vi.spyOn>;
  let updateSettingSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    toggleSettingSpy = vi.spyOn(useSettingsStore.getState(), 'toggleSetting');
    updateSettingSpy = vi.spyOn(useSettingsStore.getState(), 'updateSetting');
  });

  it.each([
    ['Show desktop notifications', 'showNotifications'],
    ['Play notification sound', 'playSound'],
    ['Show app update notifications', 'showUpdateNotifications'],
  ] as const)('toggles %s switch', async (label, setting) => {
    renderWithProviders(<AlertSettings />);

    await userEvent.click(screen.getByRole('button', { name: label }));

    expect(toggleSettingSpy).toHaveBeenCalledTimes(1);
    expect(toggleSettingSpy).toHaveBeenCalledWith(setting);
  });

  it('shows detailed help in tooltips', async () => {
    renderWithProviders(<AlertSettings />);

    await userEvent.click(screen.getByRole('button', { name: 'Help: Play notification sound' }));

    expect(
      screen.getByText(
        'Play a sound when new unread notifications arrive after filtering. Use the notification volume controls to adjust the sound level.',
      ),
    ).toBeInTheDocument();
  });

  it('explains the test notification in its help tooltip', async () => {
    renderWithProviders(<AlertSettings />);

    await userEvent.click(screen.getByRole('button', { name: 'Help: Test desktop notifications' }));

    expect(
      screen.getByText(
        'Send a sample desktop notification to see how alerts appear on this device. The notification sound plays too when it is enabled.',
      ),
    ).toBeInTheDocument();
  });

  it('sends one test notification without enabling desktop notifications', async () => {
    const show = vi.mocked(window.gitify.nativeNotifications.show);
    show.mockClear();
    renderWithProviders(<AlertSettings />, {
      settings: { ...mockSettings, showNotifications: false },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Send test notification' }));

    expect(show).toHaveBeenCalledExactlyOnceWith({
      id: expect.stringMatching(/^test-\d+$/),
      title: 'Gitify test notification',
      body: 'Desktop notifications from Gitify appear here.',
    });
    expect(useSettingsStore.getState().showNotifications).toBe(false);
  });

  it.each([
    [true, [[35]]],
    [false, []],
  ])('plays the test sound at the current volume when sound is %s', async (playSound, calls) => {
    const raiseSound = vi.spyOn(audio, 'raiseSoundNotification').mockResolvedValue();
    renderWithProviders(<AlertSettings />, {
      settings: { ...mockSettings, playSound, notificationVolume: 35 as Percentage },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Send test notification' }));

    expect(raiseSound.mock.calls).toEqual(calls);
    raiseSound.mockRestore();
  });

  it('shows notification volume and its tooltip when sound is enabled', async () => {
    renderWithProviders(<AlertSettings />);

    expect(screen.getByText('Notification volume')).toBeInTheDocument();
    expect(screen.getByTestId('reveal-volume')).toHaveAttribute('data-state', 'open');

    await userEvent.click(screen.getByRole('button', { name: 'Help: Notification volume' }));

    expect(screen.getByText('Adjust the volume of the notification sound.')).toBeInTheDocument();
  });

  it('hides volume controls when playSound is false', () => {
    renderWithProviders(<AlertSettings />, {
      settings: { ...mockSettings, playSound: false },
    });

    expect(screen.getByTestId('reveal-volume')).toHaveAttribute('data-state', 'closed');
  });

  it('increases notification volume', async () => {
    renderWithProviders(<AlertSettings />);

    await userEvent.click(screen.getByRole('button', { name: 'Volume up' }));

    expect(updateSettingSpy).toHaveBeenCalledTimes(1);
    expect(updateSettingSpy).toHaveBeenCalledWith('notificationVolume', 30);
  });

  it('decreases notification volume', async () => {
    renderWithProviders(<AlertSettings />);

    await userEvent.click(screen.getByRole('button', { name: 'Volume down' }));

    expect(updateSettingSpy).toHaveBeenCalledTimes(1);
    expect(updateSettingSpy).toHaveBeenCalledWith('notificationVolume', 10);
  });

  it('resets notification volume', async () => {
    renderWithProviders(<AlertSettings />, {
      settings: { ...mockSettings, notificationVolume: 30 as Percentage },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Reset volume' }));

    expect(updateSettingSpy).toHaveBeenCalledTimes(1);
    expect(updateSettingSpy).toHaveBeenCalledWith('notificationVolume', 20);
  });
});
