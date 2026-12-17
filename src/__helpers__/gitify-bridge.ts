import { vi } from 'vitest';

export type TestPlatform = 'linux' | 'macos' | 'windows';

/**
 * Create the `window.gitify` preload bridge used by renderer tests.
 *
 * The real bridge is platform-specific; tests pick a platform so platform
 * branches (Tray on macOS, X11 on Linux) render deterministically.
 */
export function createGitifyBridgeApi(platform: TestPlatform = 'macos'): Window['gitify'] {
  const snapshot = {
    config: {},
    revision: 1,
    path: '/mock/config.json',
    readOnly: false,
    error: null,
    language: 'en',
  };
  return {
    configuration: {
      initialize: vi.fn().mockResolvedValue(snapshot),
      update: vi.fn().mockResolvedValue(snapshot),
      reload: vi.fn().mockResolvedValue(snapshot),
      reset: vi.fn().mockResolvedValue(snapshot),
      open: vi.fn().mockResolvedValue(true),
      reveal: vi.fn().mockResolvedValue(true),
      onChange: vi.fn(() => vi.fn()),
    },
    language: {
      get: vi.fn(async () => ({ language: 'en' as const, preference: null })),
      set: vi.fn(async (language) => ({ language, preference: language })),
    },
    app: {
      version: vi.fn().mockResolvedValue('v0.0.1'),
      hide: vi.fn(),
      quit: vi.fn(),
      show: vi.fn(),
    },
    twemojiDirectory: vi.fn().mockResolvedValue('/mock/images/assets'),
    openExternalLink: vi.fn(),
    decryptValue: vi.fn().mockResolvedValue({ token: 'decrypted' }),
    encryptValue: vi.fn().mockResolvedValue('encrypted'),
    githubCliToken: vi.fn().mockResolvedValue({ token: 'gh-cli-token' }),
    githubCliAccounts: vi.fn().mockResolvedValue({
      accounts: [{ identity: { kind: 'account', login: 'octocat' }, active: true }],
    }),
    setWindowVibrancy: vi.fn().mockResolvedValue(undefined),
    setNativeTheme: vi.fn().mockResolvedValue(undefined),
    platform: {
      isLinux: vi.fn(() => platform === 'linux'),
      isMacOS: vi.fn(() => platform === 'macos'),
      isWindows: vi.fn(() => platform === 'windows'),
    },
    zoom: {
      getLevel: vi.fn(),
      setLevel: vi.fn(),
    },
    tray: {
      updateColor: vi.fn(),
      updateTitle: vi.fn(),
      setAppearance: vi.fn(),
      useUnreadActiveIcon: vi.fn(),
    },
    notificationSoundPath: vi.fn(),
    onResetApp: vi.fn(() => vi.fn()),
    onSystemWake: vi.fn(() => vi.fn()),
    onSystemSleep: vi.fn(() => vi.fn()),
    onZoom: vi.fn(() => vi.fn()),
    setAutoLaunch: vi.fn(),
    getLoginItemSettings: vi.fn().mockResolvedValue({ openAtLogin: false }),
    openLoginItemSettings: vi.fn().mockResolvedValue(true),
    setKeepWindowOnBlur: vi.fn(),
    setUpdatePreferences: vi.fn(),
    getUpdateManager: vi.fn().mockResolvedValue(null),
    applyKeyboardShortcut: vi.fn().mockResolvedValue({ success: true }),
    nativeNotifications: {
      show: vi.fn(),
      remove: vi.fn(),
      removeAll: vi.fn(),
      notifyReady: vi.fn(),
      onAction: vi.fn(() => vi.fn()),
      onClick: vi.fn(() => vi.fn()),
    },
  };
}
