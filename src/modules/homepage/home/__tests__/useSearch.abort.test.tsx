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

    // first debounce (likely 600ms on initial)
    jest.advanceTimersByTime(600);

    // queue a second search shortly after
    await act(async () => {
      await result.current.performSearch('team');
    });

    // run second debounce (~300-600ms)
    jest.advanceTimersByTime(600);

    // resolve network delays
    await act(async () => {
      jest.advanceTimersByTime(250);
    });

    const expected: SearchResult[] = [{ id: 'x', name: 'res:team', type: 'team' } as SearchResult];
    expect(result.current.searchResults).toEqual(expected);
  });
});
