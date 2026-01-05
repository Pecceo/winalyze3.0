// Descrizione: Test per l'hook useUnavailablePlayers (split per squadra e analytics)
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';

import { useUnavailablePlayers } from '../hooks/useUnavailablePlayers';
import * as service from '../services/fetchUnavailablePlayers';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

describe('useUnavailablePlayers', () => {
  const createWrapper = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return { wrapper, client };
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('splits players per team and tracks success', async () => {
    jest.spyOn(service, 'fetchUnavailablePlayers').mockResolvedValueOnce([
      {
        player: { id: '10', display_name: 'H', team_id: 't1' },
        type_id: 1,
        type_name: 'Injury',
        teamId: 't1',
      },
      {
        player: { id: '20', display_name: 'A', team_id: 't2' },
        type_id: 2,
        type_name: 'Suspended',
        teamId: 't2',
      },
    ] as never);

    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useUnavailablePlayers({ matchId: 'm1', homeId: 't1', awayId: 't2' }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.home).toHaveLength(1);
    expect(result.current.away).toHaveLength(1);
    expect(result.current.hasData).toBe(true);
    expect(result.current.isEmpty).toBe(false);
    expect(track).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Unavailable.Fetch.Success',
      expect.objectContaining({ homeCount: 1, awayCount: 1 }),
    );
  });

  it('tracks empty correctly', async () => {
    jest.spyOn(service, 'fetchUnavailablePlayers').mockResolvedValueOnce([] as never);
    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useUnavailablePlayers({ matchId: 'm1', homeId: 't1', awayId: 't2' }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.home).toHaveLength(0);
    expect(result.current.away).toHaveLength(0);
    expect(result.current.isEmpty).toBe(true);
    expect(track).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Unavailable.Fetch.Empty',
      expect.objectContaining({ matchId: 'm1' }),
    );
  });
});
