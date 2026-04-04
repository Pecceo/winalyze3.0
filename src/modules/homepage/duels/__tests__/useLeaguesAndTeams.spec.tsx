import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useLeaguesList } from '../hooks/useLeaguesList';
import { useTeamsByLeague } from '../hooks/useTeamsByLeague';
import { fetchLeagues } from '../services/queries';

interface TTeam {
  id: string;
  name: string;
  logo: string | null;
  leagueId: string;
}

jest.mock('../services/queries', () => ({
  fetchLeagues: jest.fn(async () => [
    { id: '100', name: 'Serie A', logo: null },
    { id: '200', name: 'Premier League', logo: null },
  ]),
  fetchTeamsByLeague: jest.fn(async (leagueId?: string) => {
    if (!leagueId) return [];
    if (leagueId === '100')
      return [
        { id: '1', name: 'Juventus', logo: null, leagueId: '100' },
        { id: '2', name: 'Inter', logo: null, leagueId: '100' },
      ];
    return [{ id: '10', name: 'Arsenal', logo: null, leagueId: '200' }];
  }),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retryDelay: 0 } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useLeaguesList & useTeamsByLeague', () => {
  test('useLeaguesList ritorna lista campionati', async () => {
    const { result } = renderHook(() => useLeaguesList(true, 'home'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data.length).toBe(2);
    expect(result.current.error).toBeNull();
  });

  test('useTeamsByLeague filtra per league e ritorna squadre', async () => {
    const { result, rerender } = renderHook(
      ({ id, enabled }) => useTeamsByLeague(id, enabled, 'home'),
      {
        wrapper,
        initialProps: { id: '100', enabled: true },
      },
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data.map((t: TTeam) => t.id).sort()).toEqual(['1', '2']);

    rerender({ id: '200', enabled: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data.map((t: TTeam) => t.id)).toEqual(['10']);
  });

  test('useTeamsByLeague non chiama se disabled', async () => {
    const { result } = renderHook(() => useTeamsByLeague('100', false, 'home'), { wrapper });
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual([]);
  });

  test('useLeaguesList surfaces service failures as errors', async () => {
    (fetchLeagues as jest.Mock).mockRejectedValue(new Error('duels-down'));

    const { result } = renderHook(() => useLeaguesList(true, 'home'), { wrapper });

    await waitFor(() => expect(result.current.error?.message).toBe('duels-down'));

    expect(result.current.data).toEqual([]);
    expect(result.current.error?.message).toBe('duels-down');
  });
});
