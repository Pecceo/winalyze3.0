import { act, renderHook } from '@testing-library/react-native';

import { useWinAiSearchExperience } from '../hooks/useWinAiSearchExperience';

describe('useWinAiSearchExperience', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('moves from idle to searching to ready after the fake search completes', async () => {
    const onSearch = jest.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() => useWinAiSearchExperience({ onSearch }));

    expect(result.current.phase).toBe('idle');

    let promise: Promise<unknown>;
    act(() => {
      promise = result.current.startSearch();
    });

    expect(result.current.phase).toBe('searching');

    await act(async () => {
      jest.advanceTimersByTime(4200);
      await promise;
      jest.advanceTimersByTime(180);
    });

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(result.current.phase).toBe('ready');
    expect(result.current.progress).toBe(1);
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
