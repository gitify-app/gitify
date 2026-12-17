import { act, renderHook, waitFor } from '@testing-library/react';

import { useLoginItemStatus } from './useLoginItemStatus';

describe('renderer/hooks/useLoginItemStatus.ts', () => {
  it('reads the login-item status on mount', async () => {
    vi.mocked(window.gitify.getLoginItemSettings).mockResolvedValue({
      openAtLogin: true,
      status: 'enabled',
    });

    const { result } = renderHook(() => useLoginItemStatus());

    await waitFor(() =>
      expect(result.current.item).toEqual({ openAtLogin: true, status: 'enabled' }),
    );
  });

  it('re-reads the status when the window regains focus', async () => {
    const getLoginItemSettings = vi.mocked(window.gitify.getLoginItemSettings);
    getLoginItemSettings.mockResolvedValueOnce({
      openAtLogin: true,
      status: 'requires-approval',
    });

    const { result } = renderHook(() => useLoginItemStatus());
    await waitFor(() => expect(result.current.item?.status).toBe('requires-approval'));

    getLoginItemSettings.mockResolvedValueOnce({
      openAtLogin: true,
      status: 'enabled',
    });

    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

    await waitFor(() => expect(result.current.item?.status).toBe('enabled'));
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
    expect(result.current.item?.status).toBe('enabled');
    await act(async () => {
      slow.resolve({ openAtLogin: false });
    });
    expect(result.current.item?.status).toBe('enabled');
  });

  it('retries a failed confirmation without repeating the write', async () => {
    vi.mocked(window.gitify.getLoginItemSettings)
      .mockResolvedValueOnce({ openAtLogin: false })
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce({ openAtLogin: true });
    const { result } = renderHook(() => useLoginItemStatus());
    await waitFor(() => expect(result.current.item?.openAtLogin).toBe(false));
    await act(async () => result.current.update(true));
    expect(result.current.item?.openAtLogin).toBe(true);
    expect(window.gitify.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(true);
  });

  it.each(['initial', 'delayed'])(
    'confirms a slow OS change even when the %s read fails once',
    async (stage) => {
      vi.useFakeTimers();
      try {
        const get = vi
          .mocked(window.gitify.getLoginItemSettings)
          .mockResolvedValueOnce({ openAtLogin: false });
        const { result } = renderHook(() => useLoginItemStatus());
        await act(async () => {
          await Promise.resolve();
        });
        if (stage === 'initial') {
          get.mockRejectedValueOnce(new Error('unavailable'));
        }
        get.mockResolvedValueOnce({ openAtLogin: false });
        await act(async () => result.current.update(true));
        expect(result.current.pending).toBe(true);
        if (stage === 'delayed') {
          get.mockRejectedValueOnce(new Error('unavailable'));
        }
        get.mockResolvedValueOnce({ openAtLogin: true });
        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(result.current).toMatchObject({ enabled: true, failed: false, pending: false });
        expect(get).toHaveBeenCalledTimes(4);
        expect(window.gitify.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(true);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it('keeps the confirmation check when focus returns before the OS applies a change', async () => {
    vi.useFakeTimers();
    try {
      const get = vi
        .mocked(window.gitify.getLoginItemSettings)
        .mockResolvedValue({ openAtLogin: false });
      const { result } = renderHook(() => useLoginItemStatus());
      await act(async () => result.current.update(true));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(50);
        window.dispatchEvent(new Event('focus'));
        await vi.advanceTimersByTimeAsync(100);
        get.mockResolvedValue({ openAtLogin: true });
        await vi.advanceTimersByTimeAsync(60);
      });
      expect(result.current.enabled).toBe(true);
      expect(result.current.failed).toBe(false);
      expect(window.gitify.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(['focus', 'retry'])(
    'keeps the approval action through %s until the OS confirms',
    async (via) => {
      const get = vi
        .mocked(window.gitify.getLoginItemSettings)
        .mockResolvedValueOnce({ openAtLogin: false })
        .mockResolvedValue({ openAtLogin: false, status: 'requires-approval' });
      if (via === 'retry') {
        get.mockRejectedValueOnce(new Error()).mockRejectedValueOnce(new Error());
      }
      const { result } = renderHook(() => useLoginItemStatus());
      await waitFor(() => expect(result.current.item?.openAtLogin).toBe(false));
      await act(async () => result.current.update(true));
      const focus = () =>
        act(async () => {
          window.dispatchEvent(new Event('focus'));
        });
      await (via === 'retry' ? act(async () => result.current.refresh()) : focus());
      expect(result.current.failed).toBe(true);
      get.mockResolvedValueOnce({ openAtLogin: true, status: 'enabled' });
      await focus();
      expect(result.current.failed).toBe(false);
      await focus();
      expect(result.current.failed).toBe(false);
      expect(window.gitify.setAutoLaunch).toHaveBeenCalledExactlyOnceWith(true);
    },
  );

  it('keeps the previous state until the OS confirms a write, even across a focus refresh', async () => {
    const slow = Promise.withResolvers<{ openAtLogin: boolean }>();
    vi.mocked(window.gitify.getLoginItemSettings)
      .mockResolvedValueOnce({ openAtLogin: false })
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce({ openAtLogin: true });
    const { result } = renderHook(() => useLoginItemStatus());
    await waitFor(() => expect(result.current.item?.openAtLogin).toBe(false));
    act(() => result.current.update(true));
    expect(result.current.pending).toBe(true);
    expect(result.current.item?.openAtLogin).toBe(false);
    await act(async () => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(result.current.pending).toBe(false);
    await act(async () => {
      slow.resolve({ openAtLogin: false });
    });
    expect(result.current.item?.openAtLogin).toBe(true);
  });

  it('bounds hung reads and ignores late replies after retry or unmount', async () => {
    vi.useFakeTimers();
    try {
      const slow = Promise.withResolvers<{ openAtLogin: boolean }>();
      const get = vi
        .mocked(window.gitify.getLoginItemSettings)
        .mockResolvedValueOnce({ openAtLogin: false })
        .mockReturnValue(slow.promise);
      const { result, unmount } = renderHook(() => useLoginItemStatus());
      await act(async () => {
        await Promise.resolve();
      });
      await act(async () => result.current.update(true));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });
      expect(result.current.pending).toBe(false);
      expect(result.current.item).toBeUndefined();
      get.mockResolvedValueOnce({ openAtLogin: true });
      await act(async () => result.current.refresh());
      await act(async () => slow.resolve({ openAtLogin: false }));
      expect(result.current.item?.openAtLogin).toBe(true);
      expect(window.gitify.setAutoLaunch).toHaveBeenCalledOnce();
      get.mockReturnValueOnce(new Promise(() => {}));
      act(() => {
        window.dispatchEvent(new Event('focus'));
      });
      unmount();
      await vi.advanceTimersByTimeAsync(4000);
      expect(get).toHaveBeenCalledTimes(5);
    } finally {
      vi.useRealTimers();
    }
  });
});
