import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';

import { useTodayMatches } from '../hooks/useTodayMatches';
import { fetchTodayMatches } from '../services/queries';
import * as persist from '../utils/persist';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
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
    jest.spyOn(persist, 'persistGet').mockResolvedValue(null);
    jest.spyOn(persist, 'persistSet').mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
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
