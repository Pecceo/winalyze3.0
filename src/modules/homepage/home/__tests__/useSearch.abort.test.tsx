import { act, renderHook } from '@testing-library/react-native';

import { useSearch } from '../hooks/useSearch';
import { searchAll } from '../services/search';
import type { SearchResult } from '../types';

jest.mock('@/src/core/flags', () => ({
  __esModule: true,
  isHomeSearchEnabled: () => true,
}));

jest.mock('../services/search', () => ({
  __esModule: true,
  mergeSearchResults: (leagueResults: SearchResult[], remoteResults: SearchResult[]) => [
    ...leagueResults,
    ...remoteResults,
  ],
  searchLeagueResults: jest.fn(() => []),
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
  const mockSearchAll = searchAll as jest.MockedFunction<typeof searchAll>;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.requireMock('../services/search').searchLeagueResults.mockReturnValue([]);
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

  it('retains local leagues and exposes the remote error when the RPC fails', async () => {
    const service = jest.requireMock('../services/search');
    const league = { id: '8', name: 'Premier League', type: 'league' };
    service.searchLeagueResults.mockReturnValueOnce([league]);
    mockSearchAll.mockRejectedValueOnce(new Error('Remote search unavailable'));
    const { result } = renderHook(() => useSearch());
    await act(async () => {
      await result.current.performSearch('premier');
      await jest.advanceTimersByTimeAsync(250);
    });
    expect(result.current.searchResults).toEqual([league]);
    expect(result.current.searchStatus).toBe('error');
    expect(result.current.searchErrorMessage).toBe('Remote search unavailable');
    expect(result.current.searching).toBe(false);
  });

  it('debounces rapid input so only the final query reaches the RPC', async () => {
    mockSearchAll.mockResolvedValue([{ id: 'x', name: 'Lautaro Martínez', type: 'player' }]);
    const { result } = renderHook(() => useSearch());

    await act(async () => {
      await result.current.performSearch('lau');
      await result.current.performSearch('lautaro');
    });

    await act(async () => {
      await jest.advanceTimersByTimeAsync(249);
    });
    expect(mockSearchAll).not.toHaveBeenCalled();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(1);
    });
    expect(mockSearchAll).toHaveBeenCalledTimes(1);
    expect(mockSearchAll).toHaveBeenCalledWith(
      'lautaro',
      expect.objectContaining({ signal: expect.any(Object) }),
    );
  });

  it('ignores a late result even when a transport does not honor abort', async () => {
    let resolveSlow: ((results: SearchResult[]) => void) | undefined;
    const slowRequest = new Promise<SearchResult[]>((resolve) => {
      resolveSlow = resolve;
    });
    mockSearchAll
      .mockImplementationOnce(() => slowRequest)
      .mockResolvedValueOnce([{ id: 'new', name: 'Lautaro Martínez', type: 'player' }]);
    const { result } = renderHook(() => useSearch());

    await act(async () => {
      await result.current.performSearch('lau');
      await jest.advanceTimersByTimeAsync(250);
    });
    await act(async () => {
      await result.current.performSearch('lautaro');
      await jest.advanceTimersByTimeAsync(250);
    });

    expect(result.current.searchResults).toEqual([
      { id: 'new', name: 'Lautaro Martínez', type: 'player' },
    ]);

    await act(async () => {
      resolveSlow?.([{ id: 'old', name: 'Old result', type: 'team' }]);
      await Promise.resolve();
    });

    expect(result.current.searchResults).toEqual([
      { id: 'new', name: 'Lautaro Martínez', type: 'player' },
    ]);
    expect(result.current.searchStatus).toBe('success');
  });

  it('does not repopulate state when a pending request resolves after clear', async () => {
    let resolvePending: ((results: SearchResult[]) => void) | undefined;
    mockSearchAll.mockImplementationOnce(
      () =>
        new Promise<SearchResult[]>((resolve) => {
          resolvePending = resolve;
        }),
    );
    const { result } = renderHook(() => useSearch());

    await act(async () => {
      await result.current.performSearch('lau');
      await jest.advanceTimersByTimeAsync(250);
    });
    act(() => result.current.clearSearch());

    await act(async () => {
      resolvePending?.([{ id: 'stale', name: 'Stale result', type: 'team' }]);
      await Promise.resolve();
    });

    expect(result.current.searchQuery).toBe('');
    expect(result.current.searchResults).toEqual([]);
    expect(result.current.searchStatus).toBe('idle');
  });
});
