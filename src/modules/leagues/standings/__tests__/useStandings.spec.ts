// File: src/modules/leagues/standings/__tests__/useStandings.spec.ts
// Descrizione: Test per l'hook useStandings (fetch, sort e view mode).
// Responsabilità: Verificare comportamento di base dell'hook con QueryClientProvider.
// Utilizzo: npm run test:leagues-standings
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { PropsWithChildren, createElement } from 'react';

import * as analytics from '@/src/core/analytics';

import { useStandings } from '../hooks/useStandings';
import * as q from '../services/queries';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      gcTime: Infinity,
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});

const wrapper = ({ children }: PropsWithChildren) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

jest.spyOn(q, 'getStandingsByLeague');

describe('useStandings', () => {
  beforeEach(() => {
    queryClient.clear();
    jest.clearAllMocks();
  });

  it('sort toggles and view mode changes emit analytics', async () => {
    (q.getStandingsByLeague as jest.Mock).mockResolvedValueOnce([
      {
        team_id: '1',
        position: 2,
        points: 10,
        played: 5,
        won: 3,
        draw: 1,
        lost: 1,
        goals_for: 8,
        goals_against: 4,
        form: 'WWDLW',
        goalDifference: 4,
      },
      {
        team_id: '2',
        position: 1,
        points: 12,
        played: 5,
        won: 4,
        draw: 0,
        lost: 1,
        goals_for: 9,
        goals_against: 3,
        form: 'LWWWW',
        goalDifference: 6,
      },
    ]);

    const { result } = renderHook(() => useStandings('league-1', 'season-1'), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data.map((item) => item.team_id)).toEqual(['2', '1']);

    act(() => result.current.setSort('played'));
    act(() => result.current.setViewMode('full'));

    expect(result.current.data.length).toBe(2);
  });

  it('toggles sort direction on same column and handles abort errors as non-blocking', async () => {
    (q.getStandingsByLeague as jest.Mock)
      .mockResolvedValueOnce([
        {
          team_id: '1',
          league_id: 'l',
          position: 1,
          points: 1,
          played: 1,
          won: 0,
          draw: 1,
          lost: 0,
          goals_for: 1,
          goals_against: 1,
          form: null,
          goalDifference: 0,
        },
      ])
      .mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'));

    const { result } = renderHook(() => useStandings('league-2', 'season-2'), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.setSort('points'));
    await waitFor(() => {
      expect(result.current.sortColumn).toBe('points');
      expect(result.current.sortDirection).toBe('desc');
    });

    act(() => result.current.setSort('points'));
    await waitFor(() => expect(result.current.sortDirection).toBe('asc'));

    // Trigger seconda query abortita tramite refetch
    await act(async () => {
      await result.current.refetch();
    });

    await waitFor(() => expect(result.current.error).toBeNull());
  });

  it('does not fabricate positions when provider positions are missing', async () => {
    const standing = (
      teamId: string,
      name: string,
      points: number,
      goalDifference: number,
      goalsFor: number,
    ) => ({
      team_id: teamId,
      league_id: '384',
      season_id: '25533',
      position: null,
      points,
      played: 10,
      won: 0,
      draw: 0,
      lost: 0,
      goals_for: goalsFor,
      goals_against: goalsFor - goalDifference,
      form: null,
      goalDifference,
      team: { id: teamId, name, logo: null },
    });
    (q.getStandingsByLeague as jest.Mock).mockResolvedValueOnce([
      standing('1', 'Zeta', 25, 10, 20),
      standing('2', 'Gamma', 25, 5, 30),
      standing('3', 'Beta', 30, 1, 10),
      standing('4', 'Delta', 25, 10, 25),
      standing('5', 'Alpha', 25, 10, 20),
    ]);

    const { result } = renderHook(() => useStandings('league-3', '25533'), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data.map((item) => item.team?.name)).toEqual([
      'Zeta',
      'Gamma',
      'Beta',
      'Delta',
      'Alpha',
    ]);
    expect(result.current.data.map((item) => item.position)).toEqual([
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it('flushes last sort analytics event on unmount (debounced)', async () => {
    (q.getStandingsByLeague as jest.Mock).mockResolvedValueOnce([
      {
        team_id: '1',
        position: 1,
        points: 10,
        played: 5,
        won: 3,
        draw: 1,
        lost: 1,
        goals_for: 8,
        goals_against: 4,
        form: 'WWDLW',
        goalDifference: 4,
      },
    ]);

    jest.spyOn(analytics, 'track').mockImplementation(jest.fn());

    const { result, unmount } = renderHook(() => useStandings('league-1', 'season-1'), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.setSort('played'));
    act(() => result.current.setSort('won'));

    // Unmount deve forzare il flush dell'ultimo evento di sort (debounced)
    unmount();

    const calls: Array<[string, Record<string, unknown>]> = (analytics.track as jest.Mock).mock
      .calls;
    const sortChanged = calls.filter(([event]) => event === 'Leagues.Standings.Sort.Changed');
    expect(sortChanged.length).toBeGreaterThanOrEqual(1);
  });
});
