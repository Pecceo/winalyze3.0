import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useLeaguesList } from '../hooks/useLeaguesList';
import { useTeamsByLeague } from '../hooks/useTeamsByLeague';
import { fetchLeagues } from '../services/queries';

interface TTeam {
  id: string;
  name: string;
  shortCode: string | null;
  logo: string | null;
}

jest.mock('@/src/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

jest.mock('../services/queries', () => ({
  fetchLeagues: jest.fn(async () => [
    { id: '100', name: 'Serie A', logo: null, seasonId: '2026' },
    { id: '200', name: 'Premier League', logo: null, seasonId: '2026' },
  ]),
  fetchTeamsByLeague: jest.fn(async (leagueId?: string) => {
    if (!leagueId) return [];
    if (leagueId === '100')
      return [
        { id: '1', name: 'Juventus', shortCode: 'JUV', logo: null },
        { id: '2', name: 'Inter', shortCode: 'INT', logo: null },
      ];
    return [{ id: '10', name: 'Arsenal', shortCode: 'ARS', logo: null }];
  }),
}));

type TeamsHookProps = {
  id: string | undefined;
  seasonId: string | undefined;
  enabled: boolean;
};

type TeamsHookResult = ReturnType<typeof useTeamsByLeague>;

const queryClients: QueryClient[] = [];

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retryDelay: 0 } },
  });
  queryClients.push(client);

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('useLeaguesList & useTeamsByLeague', () => {
  afterEach(() => {
    while (queryClients.length > 0) {
      const client = queryClients.pop();
      client?.clear();
    }
  });

  test('useLeaguesList ritorna lista campionati', async () => {
    const { result, unmount } = renderHook(() => useLeaguesList(true, 'home'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data.length).toBe(2);
    expect(result.current.error).toBeNull();
    unmount();
  });

  test('useTeamsByLeague filtra per league e ritorna squadre', async () => {
    const useTeamsHook = ({ id, seasonId, enabled }: TeamsHookProps): TeamsHookResult =>
      useTeamsByLeague(id, seasonId, enabled, 'home');

    const { result, rerender, unmount } = renderHook(useTeamsHook, {
      wrapper: createWrapper(),
      initialProps: { id: '100', seasonId: '2026', enabled: true } satisfies TeamsHookProps,
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data.map((t: TTeam) => t.id).sort()).toEqual(['1', '2']);

    rerender({ id: '200', seasonId: '2026', enabled: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data.map((t: TTeam) => t.id)).toEqual(['10']);
    unmount();
  });

  test('useTeamsByLeague non chiama se disabled', async () => {
    const { result, unmount } = renderHook(() => useTeamsByLeague('100', '2026', false, 'home'), {
      wrapper: createWrapper(),
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual([]);
    unmount();
  });

  test('useLeaguesList surfaces service failures as errors', async () => {
    (fetchLeagues as jest.Mock).mockRejectedValue(new Error('duels-down'));

    const { result, unmount } = renderHook(() => useLeaguesList(true, 'home'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.error?.message).toBe('duels-down'));

    expect(result.current.data).toEqual([]);
    expect(result.current.error?.message).toBe('duels-down');
    unmount();
  });
});
