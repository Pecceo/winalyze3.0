import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { useLeagueTeamStatistics } from '../hooks/useLeagueTeamStatistics';
import * as localQueries from '../services/queries';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../services/queries', () => {
  const actual = jest.requireActual('../services/queries');
  return {
    ...actual,
    fetchStandingsByLeague: jest.fn(),
    fetchTeamCrossAveragesByLeague: jest.fn(),
    fetchTeamPerformanceByLeague: jest.fn(),
  };
});

const fetchStandingsByLeague = localQueries.fetchStandingsByLeague as jest.Mock;
const fetchTeamCrossAveragesByLeague = localQueries.fetchTeamCrossAveragesByLeague as jest.Mock;
const fetchTeamPerformanceByLeague = localQueries.fetchTeamPerformanceByLeague as jest.Mock;

let queryClient: QueryClient;

function wrapper({ children }: { children: React.ReactNode }) {
  return createElement(QueryClientProvider, { client: queryClient }, children as React.ReactNode);
}

function makeStanding(teamId: string, name: string, goalsFor: number, goalsAgainst: number) {
  return {
    team_id: teamId,
    league_id: 'L1',
    points: 0,
    played: 0,
    won: 0,
    draw: 0,
    lost: 0,
    goals_for: goalsFor,
    goals_against: goalsAgainst,
    form: null,
    goalDifference: goalsFor - goalsAgainst,
    season_id: '2026',
    team: { id: teamId, name, logo: `${name}-logo` },
  };
}

function makePerformanceTeam(teamId: string, name: string, overrides: Record<string, number> = {}) {
  return {
    team_id: teamId,
    league_id: 'L1',
    season_id: '2026',
    avg_possession: 0,
    avg_shots_for: 0,
    avg_shots_against: 0,
    avg_shots_on_target_for: 0,
    avg_shots_on_target_against: 0,
    avg_shots_off_for: 0,
    avg_shots_off_against: 0,
    avg_shots_inside_for: 0,
    avg_shots_inside_against: 0,
    avg_shots_outside_for: 0,
    avg_shots_outside_against: 0,
    avg_shots_blocked_for: 0,
    avg_shots_blocked_against: 0,
    avg_corners_for: 0,
    avg_corners_against: 0,
    avg_fouls_for: 0,
    avg_fouls_against: 0,
    avg_offsides_for: 0,
    avg_offsides_against: 0,
    avg_saves_for: 0,
    avg_saves_against: 0,
    avg_tackles_for: 0,
    avg_tackles_against: 0,
    avg_interceptions_for: 0,
    avg_interceptions_against: 0,
    avg_yellow_cards_for: 0,
    avg_yellow_cards_against: 0,
    avg_red_cards_for: 0,
    avg_red_cards_against: 0,
    team: { id: teamId, name, logo: `${name}-logo` },
    ...overrides,
  };
}

beforeEach(() => {
  jest.resetAllMocks();
  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
});

afterEach(() => {
  queryClient.clear();
});

describe('useLeagueTeamStatistics', () => {
  it('returns top3 per category and success status', async () => {
    fetchStandingsByLeague.mockResolvedValue([
      makeStanding('1', 'Lazio', 70, 20),
      makeStanding('2', 'Roma', 60, 18),
      makeStanding('3', 'Milan', 58, 25),
      makeStanding('4', 'Inter', 55, 27),
    ]);
    fetchTeamPerformanceByLeague.mockResolvedValue([
      makePerformanceTeam('1', 'Lazio', {
        avg_shots_for: 16,
        avg_shots_on_target_for: 6,
        avg_corners_for: 7,
        avg_tackles_for: 18,
        avg_fouls_for: 12,
        avg_yellow_cards_for: 2.4,
        avg_red_cards_for: 0.3,
      }),
      makePerformanceTeam('2', 'Roma', {
        avg_shots_for: 14,
        avg_shots_on_target_for: 5,
        avg_corners_for: 6,
        avg_tackles_for: 17,
        avg_fouls_for: 11,
        avg_yellow_cards_for: 2.1,
        avg_red_cards_for: 0.2,
      }),
      makePerformanceTeam('3', 'Milan', {
        avg_shots_for: 13,
        avg_shots_on_target_for: 4.5,
        avg_corners_for: 5,
        avg_tackles_for: 15,
        avg_fouls_for: 10,
        avg_yellow_cards_for: 1.8,
        avg_red_cards_for: 0.1,
      }),
      makePerformanceTeam('4', 'Inter', {
        avg_shots_for: 12,
        avg_shots_on_target_for: 4,
        avg_corners_for: 4,
        avg_tackles_for: 14,
        avg_fouls_for: 9,
        avg_yellow_cards_for: 1.5,
        avg_red_cards_for: 0.1,
      }),
    ]);
    fetchTeamCrossAveragesByLeague.mockResolvedValue([
      { teamId: '2', sampleMatches: 4, value: 19 },
      { teamId: '1', sampleMatches: 4, value: 18 },
      { teamId: '3', sampleMatches: 4, value: 15 },
    ]);

    const { result } = renderHook(() => useLeagueTeamStatistics('L1', { seasonId: 2026 }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fetchStandingsByLeague).toHaveBeenCalledWith(
      expect.objectContaining({ leagueId: 'L1', seasonId: 2026 }),
    );
    expect(fetchTeamPerformanceByLeague).toHaveBeenCalledWith(
      expect.objectContaining({ leagueId: 'L1', seasonId: 2026 }),
    );
    expect(fetchTeamCrossAveragesByLeague).toHaveBeenCalledWith(
      expect.objectContaining({ leagueId: 'L1', seasonId: 2026 }),
    );
    expect(result.current.status).toBe('success');
    expect(result.current.failedCategories).toEqual([]);
    expect(result.current.data.best_attack?.[0]?.name).toBe('Lazio');
    expect(result.current.data.best_defense?.[0]?.name).toBe('Roma');
    expect(result.current.data.shots?.[0]?.name).toBe('Lazio');
    expect(result.current.data.crosses?.[0]?.name).toBe('Roma');
  });

  it('marks partial failures without losing healthy categories', async () => {
    fetchStandingsByLeague.mockResolvedValue([
      makeStanding('1', 'Lazio', 70, 20),
      makeStanding('2', 'Roma', 60, 18),
    ]);
    fetchTeamPerformanceByLeague.mockRejectedValue(new Error('Performance down'));
    fetchTeamCrossAveragesByLeague.mockResolvedValue([
      { teamId: '1', sampleMatches: 2, value: 17 },
    ]);

    const { result } = renderHook(() => useLeagueTeamStatistics('L1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.status).toBe('partial-error');
    expect(result.current.failedCategories).toEqual(
      expect.arrayContaining([
        'shots',
        'shots_on_target',
        'corners',
        'tackles',
        'fouls',
        'yellow_cards',
        'red_cards',
      ]),
    );
    expect(result.current.data.best_attack?.[0]?.name).toBe('Lazio');
    expect(result.current.data.crosses?.[0]?.name).toBe('Lazio');
  });

  it('retries only the requested source bucket and repairs the failed category', async () => {
    fetchStandingsByLeague.mockResolvedValue([
      makeStanding('1', 'Lazio', 70, 20),
      makeStanding('2', 'Roma', 60, 18),
    ]);
    fetchTeamPerformanceByLeague
      .mockRejectedValueOnce(new Error('Performance down'))
      .mockResolvedValueOnce([
        makePerformanceTeam('1', 'Lazio', { avg_shots_for: 16 }),
        makePerformanceTeam('2', 'Roma', { avg_shots_for: 14 }),
      ]);
    fetchTeamCrossAveragesByLeague.mockResolvedValue([]);

    const { result } = renderHook(() => useLeagueTeamStatistics('L1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.failedCategories).toContain('shots');

    await act(async () => {
      await result.current.retryCategory('shots');
    });

    await waitFor(() => expect(result.current.failedCategories).not.toContain('shots'));
    expect(result.current.data.shots?.[0]?.name).toBe('Lazio');
  });
});
