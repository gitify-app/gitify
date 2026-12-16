import type { LanguageState } from '../shared/i18n/types';

const { render } = vi.hoisted(() => ({ render: vi.fn() }));

vi.mock('react-dom/client', () => ({ createRoot: () => ({ render }) }));
vi.mock('./App', () => ({ App: () => null }));
vi.mock('./components/AppErrorBoundary', () => ({ AppErrorBoundary: () => null }));

describe('renderer startup', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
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
