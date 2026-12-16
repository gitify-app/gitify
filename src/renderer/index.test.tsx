import { mockGitHubCloudAccount } from './__mocks__/account-mocks';

import type { LanguageState } from '../shared/i18n/types';

import { Theme } from './types';

import { getAccountUUID } from './utils/auth/utils';

const { render } = vi.hoisted(() => ({ render: vi.fn() }));

vi.mock('react-dom/client', () => ({ createRoot: () => ({ render }) }));
vi.mock('./App', () => ({ App: () => null }));
vi.mock('./components/AppErrorBoundary', () => ({ AppErrorBoundary: () => null }));

describe('renderer startup', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
  });

  it('resets the app even while startup is waiting for the language', async () => {
    vi.mocked(window.gitify.language.get).mockReturnValueOnce(new Promise(() => {}));
    const { useAccountsStore, useFiltersStore, useSettingsStore, useShortcutRegistrationStore } =
      await import('./stores');
    const { queryClient } = await import('./utils/api/queryClient');
    useAccountsStore.setState({ accounts: [mockGitHubCloudAccount] });
    useSettingsStore.setState({ theme: Theme.DARK });
    useFiltersStore.setState({ accounts: [getAccountUUID(mockGitHubCloudAccount)] });
    useShortcutRegistrationStore.setState({ shortcutRegistrationError: 'in use' });
    queryClient.setQueryData(['test'], 1);

    await import('./index');
    expect(render).not.toHaveBeenCalled();
    expect(window.gitify.onResetApp).toHaveBeenCalledOnce();
    vi.mocked(window.gitify.onResetApp).mock.calls[0][0]();

    expect(useAccountsStore.getState().accounts).toEqual([]);
    expect(useSettingsStore.getState().theme).toBe(Theme.SYSTEM);
    expect(useFiltersStore.getState().hasActiveFilters()).toBe(false);
    expect(useShortcutRegistrationStore.getState().shortcutRegistrationError).toBeNull();
    expect(queryClient.getQueryData(['test'])).toBeUndefined();
    expect(window.gitify.nativeNotifications.removeAll).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(2000);
    expect(window.gitify.onResetApp).toHaveBeenCalledOnce();
  });

  it('renders with the bundled language if the main process rejects the request', async () => {
    vi.mocked(window.gitify.language.get).mockRejectedValueOnce(new Error('language unavailable'));
    await import('./index');
    await vi.advanceTimersByTimeAsync(0);
    expect(render).toHaveBeenCalledOnce();
    expect(window.gitify.language.set).not.toHaveBeenCalled();
  });

  it('stops waiting for an unresponsive main process and ignores late replies', async () => {
    const reply = Promise.withResolvers<LanguageState>();
    vi.mocked(window.gitify.language.get).mockReturnValueOnce(reply.promise);
    const { default: i18n } = await import('./i18n');
    const changeLanguage = vi.spyOn(i18n, 'changeLanguage');
    await import('./index');
    expect(render).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2000);
    expect(render).toHaveBeenCalledOnce();

    reply.resolve({ language: 'en', preference: null });
    await vi.advanceTimersByTimeAsync(0);
    expect(changeLanguage).not.toHaveBeenCalled();
    expect(render).toHaveBeenCalledOnce();
  });
});
