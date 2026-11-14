import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';

import { useTodayMatches } from '../hooks/useTodayMatches';
import { fetchTodayMatches } from '../services/queries';
import * as persist from '../utils/persist';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/config/env', () => ({ bootstrapEnv: () => ({ EXPO_PUBLIC_SUPABASE_URL: 'https://test.supabase.co' }) }));
jest.mock('@/core/logger/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('../services/queries', () => ({
  fetchTodayMatches: jest.fn(async ({ from, to: _to }: { from: string; to: string }) => {
    if (from === '2099-01-01') return [];
    return [
      {
        id: '1',
        date: `${from}T12:00:00.000Z`,
        status: 'NS',
        home_team: { id: 'a', name: 'A' },
        away_team: { id: 'b', name: 'B' },
      },
      {
        id: '2',
        date: `${from}T15:00:00.000Z`,
        status: 'NS',
        home_team: { id: 'c', name: 'C' },
        away_team: { id: 'd', name: 'D' },
      },
    ];
  }),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retryDelay: 0 } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useTodayMatches', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchTodayMatches as jest.Mock).mockImplementation(async ({ from }: { from: string }) => from === '2099-01-01' ? [] : [
      { id: '1', date: `${from}T12:00:00.000Z`, status: 'NS', home_team: { id: 'a', name: 'A' }, away_team: { id: 'b', name: 'B' } },
      { id: '2', date: `${from}T15:00:00.000Z`, status: 'NS', home_team: { id: 'c', name: 'C' }, away_team: { id: 'd', name: 'D' } },
    ]);
    jest.spyOn(persist, 'persistGet').mockResolvedValue(null);
    jest.spyOn(persist, 'persistSet').mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('does not carry a persisted day into the next day after a failed fetch', async () => {
    const dayA = '2025-01-01T00:00:00.000Z';
    const dayB = '2025-01-02T00:00:00.000Z';
    const dayC = '2025-01-03T00:00:00.000Z';
    jest.spyOn(persist, 'persistGet').mockImplementation(async (key) => key.includes(dayA)
      ? { v: [{ id: 'A', date: '2025-01-01T12:00:00.000Z' }], ts: Date.now() } as never
      : null);
    (fetchTodayMatches as jest.Mock).mockRejectedValue(new Error('unavailable'));
    const { result, rerender } = renderHook(({ from, to }: { from: string; to: string }) => useTodayMatches(from, to), {
      initialProps: { from: dayA, to: dayB }, wrapper,
    });
    await waitFor(() => expect(result.current.data.map((match) => match.id)).toEqual(['A']));
    expect(result.current.isCached).toBe(true);
    rerender({ from: dayB, to: dayC });
    expect(result.current.data).toEqual([]);
    await waitFor(() => expect(result.current.error?.message).toBe('unavailable'));
    expect(result.current.hasData).toBe(false);
    rerender({ from: dayA, to: dayB });
    await waitFor(() => expect(result.current.data.map((match) => match.id)).toEqual(['A']));
    await waitFor(() => expect(result.current.error?.message).toBe('unavailable'));
  });

  test('retains an empty same-day cache as data after a failed fetch', async () => {
    jest.spyOn(persist, 'persistGet').mockResolvedValue({ v: [], ts: Date.now() });
    (fetchTodayMatches as jest.Mock).mockRejectedValue(new Error('unavailable'));
    const { result } = renderHook(() => useTodayMatches('2025-01-01T00:00:00Z', '2025-01-02T00:00:00Z'), { wrapper });
    await waitFor(() => expect(result.current.error?.message).toBe('unavailable'));
    expect(result.current.hasData).toBe(true);
    expect(result.current.isCached).toBe(true);
    expect(result.current.data).toEqual([]);
  });

  test('rejects a corrupt or out-of-day cache entry', async () => {
    jest.spyOn(persist, 'persistGet').mockResolvedValue({ v: [{ id: 'wrong', date: '2025-01-02T12:00:00Z' }], ts: Date.now() });
    (fetchTodayMatches as jest.Mock).mockRejectedValue(new Error('unavailable'));
    const { result } = renderHook(() => useTodayMatches('2025-01-01T00:00:00Z', '2025-01-02T00:00:00Z'), { wrapper });
    await waitFor(() => expect(result.current.error?.message).toBe('unavailable'));
    expect(result.current.hasData).toBe(false);
    expect(result.current.data).toEqual([]);
  });

  test('keeps the same-day data when refresh fails', async () => {
    const original = [{ id: 'A', date: '2025-01-01T12:00:00Z', status: 'NS' }];
    (fetchTodayMatches as jest.Mock).mockResolvedValueOnce(original).mockRejectedValue(new Error('refresh failed'));
    const { result } = renderHook(() => useTodayMatches('2025-01-01T00:00:00Z', '2025-01-02T00:00:00Z'), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(original));
    await act(async () => { await expect(result.current.refresh()).rejects.toThrow('refresh failed'); });
    expect(result.current.data).toEqual(original);
    expect(result.current.hasData).toBe(true);
    await waitFor(() => expect(result.current.error?.message).toBe('refresh failed'));
  });

  test('does not persist a late result after its query was cancelled', async () => {
    let resolveFetch!: (value: unknown) => void;
    (fetchTodayMatches as jest.Mock).mockImplementation(() => new Promise((resolve) => { resolveFetch = resolve; }));
    const save = jest.spyOn(persist, 'persistSet');
    const { unmount } = renderHook(() => useTodayMatches('2025-01-01T00:00:00Z', '2025-01-02T00:00:00Z'), { wrapper });
    await waitFor(() => expect(resolveFetch).toBeDefined());
    unmount();
    await act(async () => { resolveFetch([{ id: 'late', date: '2025-01-01T12:00:00Z' }]); });
    expect(save).not.toHaveBeenCalled();
  });

  test('ritorna dati quando abilitato', async () => {
    const { result } = renderHook(() => useTodayMatches('2025-01-01', '2025-01-02', true), {
      wrapper,
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data.length).toBe(2);
    expect(result.current.error).toBeNull();
  });

  test('ritorna array vuoto quando disabled', async () => {
    const { result } = renderHook(() => useTodayMatches('2025-01-01', '2025-01-02', false), {
      wrapper,
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual([]);
  });

  test('does not track success when the upstream fetch fails technically', async () => {
    (fetchTodayMatches as jest.Mock).mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useTodayMatches('2025-01-01', '2025-01-02', true), {
      wrapper,
    });

    await waitFor(() => expect(result.current.error?.message).toBe('boom'));

    expect(track).toHaveBeenCalledWith('Homepage.Today.Fetch.Error', { message: 'boom' });
    expect(track).not.toHaveBeenCalledWith('Homepage.Today.Fetch.Success', expect.anything());
  });
});
