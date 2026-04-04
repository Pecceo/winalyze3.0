import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { useMatchEvents } from '../hooks/useMatchEvents';
jest.mock('../services/getMatchEvents', () => ({
  getMatchEvents: jest.fn(),
}));
import { getMatchEvents } from '../services/getMatchEvents';
import type { RawEvent } from '../types';

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0, // disable GC timers to avoid open handles in Jest
      },
    },
  });
  return createElement(QueryClientProvider, { client }, children as React.ReactNode);
}

describe('hooks/useMatchEvents', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns sections and data on success', async () => {
    (getMatchEvents as jest.Mock).mockResolvedValue({
      status: 'success',
      data: [
        {
          id: 1,
          fixture_id: 'f',
          minute: 10,
          type: { id: 14, name: 'Goal' },
          player: null,
          related_player: null,
        },
        {
          id: 2,
          fixture_id: 'f',
          minute: 55,
          type: { id: 14, name: 'Goal' },
          player: null,
          related_player: null,
        },
      ],
    });
    const { result } = renderHook(() => useMatchEvents({ fixtureId: 'f' }), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.status).toBe('success');
    expect(result.current.data.length).toBe(2);
    expect(result.current.sections.first.map((e: RawEvent) => e.id)).toEqual([1]);
    expect(result.current.sections.second.map((e: RawEvent) => e.id)).toEqual([2]);
  });

  test('empty result produces empty sections', async () => {
    (getMatchEvents as jest.Mock).mockResolvedValue({ status: 'empty', data: [] });
    const { result } = renderHook(() => useMatchEvents({ fixtureId: 'f' }), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.status).toBe('empty');
    expect(result.current.data).toEqual([]);
    expect(result.current.sections.first).toEqual([]);
    expect(result.current.sections.second).toEqual([]);
  });

  test('error result propagates', async () => {
    (getMatchEvents as jest.Mock).mockResolvedValue({
      status: 'error',
      error: new Error('boom'),
      errorCode: 'fetch',
    });
    const { result } = renderHook(() => useMatchEvents({ fixtureId: 'f' }), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.isError).toBe(true);
    expect(result.current.errorCode).toBe('fetch');
    expect(result.current.error?.message).toBe('boom');
  });

  test('does not run query when fixtureId is falsy', async () => {
    const { result } = renderHook(() => useMatchEvents({ fixtureId: '' as unknown as string }), {
      wrapper,
    });

    expect(result.current.isLoading).toBe(false);
    expect(getMatchEvents).not.toHaveBeenCalled();
  });
});
