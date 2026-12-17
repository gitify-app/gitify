import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import { mockSettings } from '../../__mocks__/state-mocks';

import { useShortcutRegistration } from '../../hooks/useShortcutRegistration';
import { useSettingsStore } from '../../stores';

import type { KeyboardAcceleratorShortcut } from '../../types';

import i18n from '../../i18n';
import { SystemSettings } from './SystemSettings';

describe('renderer/components/settings/SystemSettings.tsx', () => {
  let toggleSettingSpy: ReturnType<typeof vi.spyOn>;
  let updateSettingSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    toggleSettingSpy = vi.spyOn(useSettingsStore.getState(), 'toggleSetting');
    updateSettingSpy = vi.spyOn(useSettingsStore.getState(), 'updateSetting');
  });

  it('changes the link focus choice', async () => {
    await act(async () => {
      renderWithProviders(<SystemSettings />);
    });

    await userEvent.click(screen.getByTestId('choice-openLinks-background'));

    expect(updateSettingSpy).toHaveBeenCalledTimes(1);
    expect(updateSettingSpy).toHaveBeenCalledWith('openLinks', 'BACKGROUND');
  });

  it.each([
    ['Enable global shortcut', 'keyboardShortcut'],
    ['Keep window open when unfocused', 'keepWindowOnBlur'],
  ] as const)('toggles %s switch', async (label, setting) => {
    await act(async () => {
      renderWithProviders(<SystemSettings />);
    });

    await userEvent.click(screen.getByRole('button', { name: label }));

    expect(toggleSettingSpy).toHaveBeenCalledTimes(1);
    expect(toggleSettingSpy).toHaveBeenCalledWith(setting);
  });

  it('explains the managed default and persists explicit update choices', async () => {
    vi.mocked(window.gitify.getUpdateManager).mockResolvedValue('Scoop');
    await act(async () => {
      renderWithProviders(<SystemSettings />);
    });
    expect(screen.getByText('Off by default. Update Gitify with Scoop.')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('choice-automaticUpdates-enabled'));
    expect(useSettingsStore.getState().automaticUpdates).toBe('enabled');
    expect(
      screen.getByText('Gitify downloads updates automatically and installs them when you quit.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('choice-automaticUpdates-disabled'));
    expect(useSettingsStore.getState().automaticUpdates).toBe('disabled');
    expect(
      screen.getByText('Automatic updates are off. View releases from the tray menu.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('choice-automaticUpdates-default'));
    expect(useSettingsStore.getState().automaticUpdates).toBe('default');
  });

  it('translates update choices without changing the selected preference or manager', async () => {
    vi.mocked(window.gitify.getUpdateManager).mockResolvedValue('Scoop');
    await act(async () => {
      renderWithProviders(<SystemSettings />);
    });
    await act(async () => {
      await i18n.changeLanguage('zh-Hans');
    });
    expect(screen.getByText('默认关闭。请通过 Scoop 更新 Gitify。')).toBeInTheDocument();
    expect(useSettingsStore.getState().automaticUpdates).toBe('default');
    expect(window.gitify.getUpdateManager).toHaveBeenCalledOnce();
  });

  it('points a packager opt-in to the package manager', async () => {
    vi.mocked(window.gitify.getUpdateManager).mockResolvedValue('packager');
    await act(async () => {
      renderWithProviders(<SystemSettings />);
    });
    expect(
      screen.getByText('Off by default. Update Gitify with your package manager.'),
    ).toBeInTheDocument();
  });

  it('explains the default for a direct installation', async () => {
    await act(async () => {
      renderWithProviders(<SystemSettings />);
    });
    expect(screen.getByText('On by default.')).toBeInTheDocument();
  });

  describe('X11 backend switch', () => {
    // `window.gitify` is rebuilt in a global `beforeEach`, so the mock has to
    // be read inside each test rather than captured at describe scope.
    const isLinuxMock = () => window.gitify.platform.isLinux as unknown as ReturnType<typeof vi.fn>;

    it('is hidden off Linux', async () => {
      isLinuxMock().mockReturnValue(false);

      await act(async () => {
        renderWithProviders(<SystemSettings />);
      });

      expect(screen.queryByTestId('switch-useX11Backend')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'GNOME extension installation' }),
      ).not.toBeInTheDocument();
    });

    it('is shown and toggles on Linux', async () => {
      isLinuxMock().mockReturnValue(true);

      await act(async () => {
        renderWithProviders(<SystemSettings />);
      });

      await userEvent.click(
        screen.getByRole('button', { name: 'Use X11 backend (restart required)' }),
      );

      expect(toggleSettingSpy).toHaveBeenCalledWith('useX11Backend');
    });

    it('evaluates the Linux platform predicate once per render', async () => {
      isLinuxMock().mockReturnValue(true);

      await act(async () => {
        renderWithProviders(<SystemSettings />);
      });

      expect(isLinuxMock()).toHaveBeenCalledTimes(1);
    });

    it('opens standalone GNOME installation instructions on Linux', async () => {
      isLinuxMock().mockReturnValue(true);
      renderWithProviders(<SystemSettings />);

      await userEvent.click(screen.getByRole('button', { name: 'GNOME extension installation' }));

      expect(window.gitify.openExternalLink).toHaveBeenCalledWith(
        'https://github.com/gitify-app/gnome#-install',
        expect.any(Boolean),
      );
    });

    it('opens KDE Plasma KWin script installation instructions on Linux', async () => {
      isLinuxMock().mockReturnValue(true);
      renderWithProviders(<SystemSettings />);

      await userEvent.click(screen.getByRole('button', { name: 'KDE Plasma script installation' }));

      expect(window.gitify.openExternalLink).toHaveBeenCalledWith(
        'https://github.com/gitify-app/kde#-install',
        expect.any(Boolean),
      );
    });
  });

  it('resets global shortcut to default when customized', async () => {
    renderWithProviders(<SystemSettings />, {
      settings: {
        ...mockSettings,
        openGitifyShortcut: 'CommandOrControl+Shift+X' as KeyboardAcceleratorShortcut,
      },
    });

    await userEvent.click(screen.getByTestId('settings-shortcut-reset'));

    expect(updateSettingSpy).toHaveBeenCalledWith(
      'openGitifyShortcut',
      useSettingsStore.getInitialState().openGitifyShortcut,
    );
  });

  it('does not render the shortcut group when the shortcut is disabled', async () => {
    await act(async () => {
      renderWithProviders(<SystemSettings />, {
        settings: { ...mockSettings, keyboardShortcut: false },
      });
    });

    expect(screen.getByTestId('reveal-shortcutRecorder')).toHaveAttribute('data-state', 'closed');
  });

  it('shows the shortcut rules on the recorder row', async () => {
    renderWithProviders(<SystemSettings />, {
      settings: { ...mockSettings, keyboardShortcut: true },
    });

    expect(screen.getByText('Global shortcut')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Help: Global shortcut' }));

    expect(screen.getByText('Shortcuts must include:')).toBeInTheDocument();
  });

  describe('recording global shortcut', () => {
    it('enters recording mode and shows "Press keys…" prompt', async () => {
      renderWithProviders(<SystemSettings />, {
        settings: { ...mockSettings, keyboardShortcut: true },
      });

      await userEvent.click(screen.getByTestId('settings-shortcut-edit'));

      expect(screen.getByText('Press keys…')).toBeInTheDocument();
    });

    it('shows live modifier keys as they are pressed', async () => {
      renderWithProviders(<SystemSettings />, {
        settings: { ...mockSettings, keyboardShortcut: true },
      });

      await userEvent.click(screen.getByTestId('settings-shortcut-edit'));

      // Press Meta (⌘) — isMacOS is mocked to true in test setup
      act(() => {
        window.dispatchEvent(
          new KeyboardEvent('keydown', {
            code: 'MetaLeft',
            key: 'Meta',
            metaKey: true,
            bubbles: true,
            cancelable: true,
          }),
        );
      });
      expect(screen.getByText('⌘…')).toBeInTheDocument();

      // Add Shift while Meta is still held
      act(() => {
        window.dispatchEvent(
          new KeyboardEvent('keydown', {
            code: 'ShiftLeft',
            key: 'Shift',
            metaKey: true,
            shiftKey: true,
            bubbles: true,
            cancelable: true,
          }),
        );
      });
      expect(screen.getByText('⌘·⇧…')).toBeInTheDocument();

      // Release Shift
      act(() => {
        window.dispatchEvent(
          new KeyboardEvent('keyup', {
            code: 'ShiftLeft',
            key: 'Shift',
            metaKey: true,
            shiftKey: false,
            bubbles: true,
          }),
        );
      });
      expect(screen.getByText('⌘…')).toBeInTheDocument();
    });

    it('finalizes shortcut when a non-modifier key is pressed', async () => {
      renderWithProviders(<SystemSettings />, {
        settings: { ...mockSettings, keyboardShortcut: true },
      });

      await userEvent.click(screen.getByTestId('settings-shortcut-edit'));

      act(() => {
        window.dispatchEvent(
          new KeyboardEvent('keydown', {
            code: 'KeyG',
            key: 'g',
            metaKey: true,
            shiftKey: true,
            bubbles: true,
            cancelable: true,
          }),
        );
      });

      expect(updateSettingSpy).toHaveBeenCalledWith(
        'openGitifyShortcut',
        'CommandOrControl+Shift+G',
      );
      // Recording mode should exit
      expect(screen.queryByText('Click outside this area to cancel.')).not.toBeInTheDocument();
    });

    it('cancels recording when clicking outside the shortcut area', async () => {
      renderWithProviders(<SystemSettings />, {
        settings: { ...mockSettings, keyboardShortcut: true },
      });

      await userEvent.click(screen.getByTestId('settings-shortcut-edit'));
      expect(screen.getByText('Press keys…')).toBeInTheDocument();

      // Click somewhere outside the shortcut row
      await userEvent.click(document.body);

      expect(screen.queryByText('Click outside this area to cancel.')).not.toBeInTheDocument();
    });
  });

  describe('login item status', () => {
    it.each([
      [{ openAtLogin: true, status: 'enabled' }, true],
      [{ openAtLogin: false, status: 'not-registered' }, false],
      [{ openAtLogin: true, status: 'not-found' }, false],
      [{ openAtLogin: true, status: 'requires-approval' }, false],
      [{ openAtLogin: true, executableWillLaunchAtLogin: false }, false],
      [{ openAtLogin: false, executableWillLaunchAtLogin: true }, true],
    ] as const)('shows the OS status %o', async (status, checked) => {
      vi.mocked(window.gitify.getLoginItemSettings).mockResolvedValue(status);
      await act(async () => {
        renderWithProviders(<SystemSettings />);
      });
      const toggle = screen.getByRole('button', { name: 'Launch at startup' });
      expect(toggle).toHaveAttribute('aria-pressed', String(checked));
      expect(toggle).not.toHaveAccessibleDescription();
      expect(screen.queryByText('Open System Settings')).not.toBeInTheDocument();
      expect(window.gitify.setAutoLaunch).not.toHaveBeenCalled();
    });

    it.each([
      { openAtLogin: false, status: 'not-found' },
      { openAtLogin: true, executableWillLaunchAtLogin: false },
    ] as const)('enables a missing or disabled entry in one click %o', async (initial) => {
      vi.mocked(window.gitify.getLoginItemSettings)
        .mockResolvedValueOnce(initial)
        .mockResolvedValueOnce({ openAtLogin: true });
      renderWithProviders(<SystemSettings />);
      const toggle = await screen.findByRole('button', { name: 'Launch at startup' });
      await userEvent.click(toggle);
      expect(window.gitify.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(true);
      expect(toggle).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByText('Open System Settings')).not.toBeInTheDocument();
    });

    it('checks the OS after a change without touching preferences', async () => {
      vi.mocked(window.gitify.getLoginItemSettings)
        .mockResolvedValueOnce({ openAtLogin: true })
        .mockResolvedValueOnce({ openAtLogin: false });
      await act(async () => {
        renderWithProviders(<SystemSettings />);
      });
      const toggle = screen.getByRole('button', { name: 'Launch at startup' });
      await userEvent.click(toggle);
      expect(window.gitify.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(false);
      expect(toggle).toHaveAttribute('aria-pressed', 'false');
      expect(toggleSettingSpy).not.toHaveBeenCalled();
      expect(updateSettingSpy).not.toHaveBeenCalled();
    });

    it('offers system settings only if a separate Windows entry keeps launching the app', async () => {
      vi.mocked(window.gitify.getLoginItemSettings).mockResolvedValue({
        openAtLogin: false,
        executableWillLaunchAtLogin: true,
      });
      await act(async () => {
        renderWithProviders(<SystemSettings />);
      });
      const toggle = screen.getByRole('button', { name: 'Launch at startup' });
      await userEvent.click(toggle);
      expect(window.gitify.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(false);
      expect(toggle).toHaveAttribute('aria-pressed', 'true');
      await userEvent.click(await screen.findByRole('button', { name: 'Open System Settings' }));
      expect(window.gitify.openLoginItemSettings).toHaveBeenCalledOnce();
      vi.mocked(window.gitify.getLoginItemSettings).mockResolvedValue({ openAtLogin: false });
      await act(async () => {
        window.dispatchEvent(new Event('focus'));
      });
      expect(toggle).toHaveAttribute('aria-pressed', 'false');
      expect(screen.queryByText('Open System Settings')).not.toBeInTheDocument();
      expect(window.gitify.setAutoLaunch).toHaveBeenCalledOnce();
    });

    it('gives a manual fallback only if opening Login Items fails', async () => {
      vi.mocked(window.gitify.getLoginItemSettings).mockResolvedValue({
        openAtLogin: false,
        status: 'requires-approval',
      });
      vi.mocked(window.gitify.openLoginItemSettings).mockResolvedValue(false);
      renderWithProviders(<SystemSettings />);
      await userEvent.click(await screen.findByRole('button', { name: 'Launch at startup' }));
      const open = screen.getByRole('button', { name: 'Open System Settings' });
      expect(open).toHaveAccessibleDescription('Couldn’t change startup settings.');
      await userEvent.click(open);
      expect(screen.getByRole('alert')).toHaveTextContent('Check Login Items in System Settings.');
    });

    it('offers a fresh read when both OS checks fail', async () => {
      const get = vi
        .mocked(window.gitify.getLoginItemSettings)
        .mockResolvedValueOnce({ openAtLogin: false })
        .mockRejectedValue(new Error('denied'));
      await act(async () => {
        renderWithProviders(<SystemSettings />);
      });
      const status = screen.getByRole('status');
      expect(status).toBeEmptyDOMElement();
      await act(async () => {
        window.dispatchEvent(new Event('focus'));
      });
      expect(status).toHaveTextContent('Couldn’t check your startup settings.');
      expect(status).toHaveClass('sr-only');
      get.mockResolvedValue({ openAtLogin: true });
      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(screen.getByRole('status')).toBe(status);
      expect(status).toBeEmptyDOMElement();
      expect(screen.getByRole('button', { name: 'Launch at startup' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(window.gitify.setAutoLaunch).not.toHaveBeenCalled();
    });

    it('does not present an unknown login item as disabled', async () => {
      vi.mocked(window.gitify.getLoginItemSettings).mockResolvedValue(null);
      await act(async () => {
        renderWithProviders(<SystemSettings />);
      });
      expect(screen.queryByRole('button', { name: 'Launch at startup' })).not.toBeInTheDocument();
    });

    it('reflects Linux autostart changes without opening Windows settings on failure', async () => {
      vi.mocked(window.gitify.platform.isLinux).mockReturnValue(true);
      const get = vi
        .mocked(window.gitify.getLoginItemSettings)
        .mockResolvedValue({ openAtLogin: false });
      renderWithProviders(<SystemSettings />);
      const toggle = await screen.findByRole('button', { name: 'Launch at startup' });
      await userEvent.click(toggle);
      expect(window.gitify.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(true);
      await waitFor(() =>
        expect(screen.getByRole('status')).toHaveTextContent('Couldn’t change startup settings.'),
      );
      expect(screen.getByRole('status')).not.toHaveClass('sr-only');
      expect(screen.queryByText('Open System Settings')).not.toBeInTheDocument();

      get.mockResolvedValue({ openAtLogin: true });
      window.dispatchEvent(new Event('focus'));
      await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'true'));
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      expect(window.gitify.setAutoLaunch).toHaveBeenCalledOnce();
    });
  });

  it('retranslates an existing shortcut failure without registering the shortcut again', async () => {
    vi.mocked(window.gitify.applyKeyboardShortcut).mockResolvedValue({ success: false });
    function Fixture() {
      useShortcutRegistration();
      return <SystemSettings />;
    }
    renderWithProviders(<Fixture />);
    await waitFor(() =>
      expect(
        screen.getByText('This shortcut could not be registered. It may already be in use.'),
      ).toBeInTheDocument(),
    );
    const calls = vi.mocked(window.gitify.applyKeyboardShortcut).mock.calls.length;
    await act(async () => {
      await i18n.changeLanguage('zh-Hans');
    });
    expect(screen.getByText('无法注册此快捷键，可能已被其他应用占用。')).toBeInTheDocument();
    expect(window.gitify.applyKeyboardShortcut).toHaveBeenCalledTimes(calls);
  });
});
