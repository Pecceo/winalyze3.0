import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { useRoster } from '../hooks/useRoster';
import * as service from '../services/getRoster';

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('../services/getRoster');

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient();
  return createElement(QueryClientProvider, { client }, children as React.ReactElement);
}

describe('useRoster', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('filtra per ruolo e ricerca', async () => {
    (service.getRoster as jest.Mock).mockResolvedValue({
      players: [
        { id: '1', display_name: 'Mario Rossi', jersey: 9, captain: false, role: 'Attacker' },
        { id: '2', display_name: 'Luca Bianchi', jersey: 5, captain: false, role: 'Defender' },
        { id: '3', display_name: 'Gigi Buffon', jersey: 1, captain: false, role: 'Goalkeeper' },
      ],
      coach: null,
    });

    const { result } = renderHook(() => useRoster('10'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(3);

    act(() => result.current.setRole('DEF'));
    expect(result.current.data).toHaveLength(1);
    expect(result.current.data[0].id).toBe('2');

    act(() => result.current.setSearch('mario'));
    act(() => {
      jest.advanceTimersByTime(260);
    });
    // ruolo DEF + search "mario" => 0
    expect(result.current.data).toHaveLength(0);

    act(() => result.current.setRole('ALL'));
    expect(result.current.rawData).toHaveLength(3);
    expect(result.current.data).toHaveLength(1);
    expect(result.current.data[0].id).toBe('1');
  });
});
