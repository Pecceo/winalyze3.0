// File: src/modules/leagues/performance/__tests__/useTeamPerformance.test.ts
// Descrizione: Test di unità per il hook useTeamPerformance.

import AsyncStorage from '@react-native-async-storage/async-storage';
// Import librerie di test
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import * as analytics from '@/core/analytics';

// Import modulo sotto test
import { useTeamPerformance } from '../hooks/useTeamPerformance';
import * as queries from '../services/queries';
// Tipi
import type { TeamStats } from '../services/schemas';

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient();
  return createElement(QueryClientProvider, { client }, children);
}

describe('useTeamPerformance', () => {
  const leagueId = 'league-1';
  const sample: TeamStats[] = [
    {
      team_id: 't1',
      league_id: leagueId,
      matches_played: 20,
      avg_goals_for: 1.8,
      avg_goals_against: 1,
      avg_possession: 55,
      avg_shots_for: 10,
      avg_shots_against: 8,
      avg_shots_on_target_for: 5,
      avg_shots_on_target_against: 3,
      avg_shots_off_for: 3,
      avg_shots_off_against: 2,
      avg_shots_inside_for: 2,
      avg_shots_inside_against: 1,
      avg_shots_outside_for: 1,
      avg_shots_outside_against: 1,
      avg_shots_blocked_for: 1,
      avg_shots_blocked_against: 1,
      avg_corners_for: 4,
      avg_corners_against: 3,
      avg_fouls_for: 12,
      avg_fouls_against: 10,
      avg_offsides_for: 1,
      avg_offsides_against: 1,
      avg_saves_for: 2,
      avg_saves_against: 3,
      avg_tackles_for: 10,
      avg_tackles_against: 9,
      avg_interceptions_for: 5,
      avg_interceptions_against: 6,
      avg_yellow_cards_for: 2,
      avg_yellow_cards_against: 3,
      avg_red_cards_for: 0,
      avg_red_cards_against: 0,
      avg_dangerous_attacks_for: 45,
      avg_passes_for: 430,
      pass_accuracy_for_pct: 84,
      cross_accuracy_for_pct: 32,
      team: { id: 't1', name: 'Team 1', logo: null },
    },
    {
      team_id: 't2',
      league_id: leagueId,
      matches_played: 18,
      avg_goals_for: 1.2,
      avg_goals_against: 1.4,
      avg_possession: 48,
      avg_shots_for: 8,
      avg_shots_against: 7,
      avg_shots_on_target_for: 3,
      avg_shots_on_target_against: 2,
      avg_shots_off_for: 2,
      avg_shots_off_against: 1,
      avg_shots_inside_for: 2,
      avg_shots_inside_against: 2,
      avg_shots_outside_for: 1,
      avg_shots_outside_against: 1,
      avg_shots_blocked_for: 1,
      avg_shots_blocked_against: 1,
      avg_corners_for: 3,
      avg_corners_against: 2,
      avg_fouls_for: 14,
      avg_fouls_against: 9,
      avg_offsides_for: 1,
      avg_offsides_against: 1,
      avg_saves_for: 1,
      avg_saves_against: 2,
      avg_tackles_for: 8,
      avg_tackles_against: 10,
      avg_interceptions_for: 4,
      avg_interceptions_against: 4,
      avg_yellow_cards_for: 3,
      avg_yellow_cards_against: 2,
      avg_red_cards_for: 0,
      avg_red_cards_against: 0,
      avg_dangerous_attacks_for: 38,
      avg_passes_for: 360,
      pass_accuracy_for_pct: 79,
      cross_accuracy_for_pct: 27,
      team: { id: 't2', name: 'Team 2', logo: null },
    },
  ];

  beforeEach(() => {
    jest.spyOn(queries, 'getTeamStatsByLeague').mockResolvedValue(sample);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fetches teams preserving fetch order', async () => {
    const fetchSpy = jest.spyOn(queries, 'getTeamStatsByLeague');
    const { result } = renderHook(() => useTeamPerformance(leagueId, 25646), { wrapper });
    await waitFor(() => expect(result.current.teamStats.length).toBeGreaterThan(0));
    expect(result.current.teamStats[0]?.avg_possession).toBe(55);
    expect(fetchSpy).toHaveBeenCalledWith(
      leagueId,
      'generale',
      expect.objectContaining({ seasonId: 25646 }),
    );
  });

  it('toggleTeam selects/deseleziona fino a due squadre e reset dopo terza', async () => {
    const { result } = renderHook(() => useTeamPerformance(leagueId), { wrapper });
    await waitFor(() => expect(result.current.teamStats.length).toBeGreaterThan(0));

    act(() => result.current.toggleTeam('t1'));
    expect(result.current.selectedTeams).toEqual(['t1']);
    expect(result.current.isSelected('t1')).toBe(true);

    act(() => result.current.toggleTeam('t2'));
    expect(result.current.selectedTeams).toEqual(['t1', 't2']);
    expect(result.current.canCompare).toBe(true);

    act(() => result.current.toggleTeam('t3')); // supera limite => reset a nuova selezione
    expect(result.current.selectedTeams).toEqual([]); // pulita perché non presente nei dati

    act(() => result.current.resetSelection());
    expect(result.current.selectedTeams).toEqual([]);
  });

  it('non mostra stato empty/errore su AbortError', async () => {
    const abortError = new Error('Aborted');
    abortError.name = 'AbortError';
    jest.spyOn(queries, 'getTeamStatsByLeague').mockRejectedValueOnce(abortError);

    const { result } = renderHook(() => useTeamPerformance(leagueId), { wrapper });

    await waitFor(() => expect(result.current.errorType).toBe('abort'));
    expect(result.current.error).toBeNull();
    expect(result.current.isEmpty).toBe(false);
  });

  it('pulisce selezione persisted e traccia Selection.Cleaned', async () => {
    const trackSpy = jest.spyOn(analytics, 'track');
    await AsyncStorage.setItem(`perfSel:v1:${leagueId}`, JSON.stringify(['ghost', 't1']));
    const { result } = renderHook(() => useTeamPerformance(leagueId), { wrapper });
    await waitFor(() => expect(result.current.teamStats.length).toBeGreaterThan(0));
    await waitFor(() => expect(result.current.selectedTeams).toEqual(['t1']));
    const eventNames = (trackSpy as jest.Mock).mock.calls.map((c: unknown[]) => String(c[0]));
    expect(eventNames.some((n) => n.includes('Selection.Cleaned'))).toBe(true);
  });
});
