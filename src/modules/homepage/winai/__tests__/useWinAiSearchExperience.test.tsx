import { act, renderHook } from '@testing-library/react-native';

import { WINAI_SEARCH_CINEMATIC_MS, WINAI_SEARCH_FAST_MS } from '../constants';
import { useWinAiSearchExperience } from '../hooks/useWinAiSearchExperience';

describe('useWinAiSearchExperience', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('gates the first (cinematic) search on the reveal step, then confirms to ready', async () => {
    const onSearch = jest.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() => useWinAiSearchExperience({ onSearch }));

    expect(result.current.phase).toBe('idle');

    let promise: Promise<unknown>;
    act(() => {
      promise = result.current.startSearch();
    });

    expect(result.current.phase).toBe('searching');

    await act(async () => {
      jest.advanceTimersByTime(WINAI_SEARCH_CINEMATIC_MS);
      await promise;
    });

    // Hold di 100% prima dell'apertura.
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(result.current.phase).toBe('reveal');
    expect(result.current.progress).toBe(1);

    act(() => {
      result.current.confirmReveal();
    });

    expect(result.current.phase).toBe('ready');
  });

  it('skips the reveal gate on later searches (fast path straight to ready)', async () => {
    const onSearch = jest.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() => useWinAiSearchExperience({ onSearch }));

    let firstSearch: Promise<unknown>;
    act(() => {
      firstSearch = result.current.startSearch();
    });
    await act(async () => {
      jest.advanceTimersByTime(WINAI_SEARCH_CINEMATIC_MS);
      await firstSearch;
    });
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    act(() => {
      result.current.confirmReveal();
    });
    expect(result.current.phase).toBe('ready');

    let secondSearch: Promise<unknown>;
    act(() => {
      secondSearch = result.current.startSearch();
    });
    expect(result.current.phase).toBe('searching');

    await act(async () => {
      jest.advanceTimersByTime(WINAI_SEARCH_FAST_MS);
      await secondSearch;
    });
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(onSearch).toHaveBeenCalledTimes(2);
    expect(result.current.phase).toBe('ready');
  });

  it('moves to error when the search callback fails', async () => {
    const onSearch = jest.fn().mockRejectedValue(new Error('Boom'));
    const { result } = renderHook(() => useWinAiSearchExperience({ onSearch }));

    await act(async () => {
      await result.current.startSearch();
    });

    expect(result.current.phase).toBe('error');
    expect(result.current.errorMessage).toBe('Boom');
  });
});
