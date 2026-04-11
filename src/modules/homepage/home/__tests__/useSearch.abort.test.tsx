import { act, renderHook } from '@testing-library/react-native';

import { useSearch } from '../hooks/useSearch';
import type { SearchResult } from '../types';

jest.mock('@/src/core/flags', () => ({
  __esModule: true,
  isHomeSearchEnabled: () => true,
}));

jest.mock('../services/search', () => ({
  __esModule: true,
  searchAll: jest.fn(
    (q: string, opts?: { signal?: AbortSignal }) =>
      new Promise((resolve, reject) => {
        const signal = opts?.signal;
        if (signal) {
          const onAbort = () => {
            const err = Object.assign(new Error('aborted'), { name: 'AbortError' as const });
            reject(err);
          };
          if (signal.aborted) return onAbort();
          signal.addEventListener('abort', onAbort, { once: true });
        }
        // delay resolution to simulate network
        setTimeout(() => resolve([{ id: 'x', name: `res:${q}`, type: 'team' }]), 200);
      }),
  ),
}));

describe('home/useSearch abort behavior', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.resetAllMocks();
  });

  it('aborts previous request and keeps only last results', async () => {
    const { result } = renderHook(() => useSearch());

    await act(async () => {
      await result.current.performSearch('tea');
    });

    await act(async () => {
      jest.advanceTimersByTime(250);
    });

    await act(async () => {
      await result.current.performSearch('team');
    });

    await act(async () => {
      jest.advanceTimersByTime(250);
    });

    await act(async () => {
      jest.advanceTimersByTime(200);
    });

    const expected: SearchResult[] = [{ id: 'x', name: 'res:team', type: 'team' } as SearchResult];
    expect(result.current.searchResults).toEqual(expected);
    expect(result.current.searchStatus).toBe('success');
  });

  it('exposes the empty state when the search resolves with no rows', async () => {
    const { searchAll } = jest.requireMock('../services/search') as {
      searchAll: jest.MockedFunction<
        (q: string, opts?: { signal?: AbortSignal }) => Promise<SearchResult[]>
      >;
    };
    searchAll.mockResolvedValueOnce([]);

    const { result } = renderHook(() => useSearch());

    await act(async () => {
      await result.current.performSearch('emp');
    });

    await act(async () => {
      jest.advanceTimersByTime(250);
    });

    expect(result.current.searchStatus).toBe('empty');
    expect(result.current.searchResults).toEqual([]);
  });

  it('exposes the error state when the search fails', async () => {
    const { searchAll } = jest.requireMock('../services/search') as {
      searchAll: jest.MockedFunction<
        (q: string, opts?: { signal?: AbortSignal }) => Promise<SearchResult[]>
      >;
    };
    searchAll.mockRejectedValueOnce(new Error('boom'));

    const { result } = renderHook(() => useSearch());

    await act(async () => {
      await result.current.performSearch('err');
    });

    await act(async () => {
      jest.advanceTimersByTime(250);
    });

    expect(result.current.searchStatus).toBe('error');
    expect(result.current.searchResults).toEqual([]);
  });

  it('resets state on clearSearch', async () => {
    const { result } = renderHook(() => useSearch());

    await act(async () => {
      await result.current.performSearch('tea');
    });

    act(() => {
      result.current.clearSearch();
    });

    expect(result.current.searchQuery).toBe('');
    expect(result.current.searchResults).toEqual([]);
    expect(result.current.searchStatus).toBe('idle');
  });
});
