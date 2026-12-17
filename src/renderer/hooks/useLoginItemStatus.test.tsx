import { act, renderHook, waitFor } from '@testing-library/react';

import { useLoginItemStatus } from './useLoginItemStatus';

describe('renderer/hooks/useLoginItemStatus.ts', () => {
  it('reads the login-item status on mount', async () => {
    vi.mocked(window.gitify.getLoginItemSettings).mockResolvedValue({
      openAtLogin: true,
      status: 'enabled',
    });

    const { result } = renderHook(() => useLoginItemStatus());

    await waitFor(() => expect(result.current).toEqual({ openAtLogin: true, status: 'enabled' }));
  });

  it('re-reads the status when the window regains focus', async () => {
    const getLoginItemSettings = vi.mocked(window.gitify.getLoginItemSettings);
    getLoginItemSettings.mockResolvedValueOnce({
      openAtLogin: true,
      status: 'requires-approval',
    });

    const { result } = renderHook(() => useLoginItemStatus());
    await waitFor(() => expect(result.current?.status).toBe('requires-approval'));

    getLoginItemSettings.mockResolvedValueOnce({
      openAtLogin: true,
      status: 'enabled',
    });

    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

    await waitFor(() => expect(result.current?.status).toBe('enabled'));
    expect(getLoginItemSettings).toHaveBeenCalledTimes(2);
  });

  it('ignores a slow read that completes after a focus refresh', async () => {
    const slow = Promise.withResolvers<{ openAtLogin: boolean }>();
    vi.mocked(window.gitify.getLoginItemSettings)
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce({ openAtLogin: true, status: 'enabled' });
    const { result } = renderHook(() => useLoginItemStatus());
    await act(async () => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(result.current?.status).toBe('enabled');
    await act(async () => {
      slow.resolve({ openAtLogin: false });
    });
    expect(result.current?.status).toBe('enabled');
  });

  it('retains the last good read during a failure and ignores a pending read after unmount', async () => {
    const pending = Promise.withResolvers<{ openAtLogin: boolean }>();
    const get = vi
      .mocked(window.gitify.getLoginItemSettings)
      .mockResolvedValueOnce({ openAtLogin: true })
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockReturnValueOnce(pending.promise);
    const { result, unmount } = renderHook(() => useLoginItemStatus());
    await waitFor(() => expect(result.current?.openAtLogin).toBe(true));
    await act(async () => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(result.current?.openAtLogin).toBe(true);
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    unmount();
    pending.resolve({ openAtLogin: false });
    window.dispatchEvent(new Event('focus'));
    expect(get).toHaveBeenCalledTimes(3);
  });

  it('returns null when the status read fails', async () => {
    vi.mocked(window.gitify.getLoginItemSettings).mockRejectedValue(new Error('unavailable'));

    const { result } = renderHook(() => useLoginItemStatus());

    await waitFor(() => expect(window.gitify.getLoginItemSettings).toHaveBeenCalled());
    expect(result.current).toBeNull();
  });
});
