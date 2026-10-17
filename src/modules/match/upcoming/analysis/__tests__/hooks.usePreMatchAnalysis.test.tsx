import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act } from '@testing-library/react-native';
import React from 'react';

import { usePreMatchAnalysis } from '../hooks/usePreMatchAnalysis';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
type MatchData = {
  id: number | string;
  date?: string | null;
  home_team_id: number | string;
  away_team_id: number | string;
  match_statistics?: Record<string, number | null> | null;
  home_team?: { name?: string | null; logo?: string | null } | null;
  away_team?: { name?: string | null; logo?: string | null } | null;
};
const mockUseAnalysisMatchesQuery = jest.fn<
  {
    data: { homeMatches: MatchData[]; awayMatches: MatchData[] };
    isLoading: boolean;
    isFetching: boolean;
    error: Error | null;
    refetch: jest.Mock;
  },
  [unknown]
>();
jest.mock('../services/queries', () => ({
  useAnalysisMatchesQuery: (args: unknown) => mockUseAnalysisMatchesQuery(args),
}));

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const qc = new QueryClient();
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

describe('usePreMatchAnalysis', () => {
  const homeTeam = { id: '10', name: 'H', logo: '' } as const;
  const awayTeam = { id: '20', name: 'A', logo: '' } as const;

  test('default state e derived buttons', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: { homeMatches: [], awayMatches: [] },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    const { result } = renderHook(
      () => usePreMatchAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );
    expect(result.current.analysisMode).toBe('U/O Squadra');
    expect(result.current.locationFilter).toBe('Casa/Trasferta');
    expect(result.current.selectedStat).toBe('Tiri Totali');
    expect(result.current.isAwayStats).toBe(false);
    expect(Array.isArray(result.current.availableStatButtons)).toBe(true);
  });

  test('inoltra i league id specifici per squadra alla query', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: { homeMatches: [], awayMatches: [] },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    renderHook(
      () =>
        usePreMatchAnalysis({
          homeTeam,
          awayTeam,
          leagueId: '1',
          seasonId: 2026,
          homeLeagueId: '1',
          awayLeagueId: '2',
        }),
      { wrapper },
    );

    expect(mockUseAnalysisMatchesQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        awayLeagueId: '2',
        homeLeagueId: '1',
        leagueId: '1',
        seasonId: 2026,
      }),
    );
  });

  test('cambia mode e filtra Possesso Palla dai bottoni', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: { homeMatches: [], awayMatches: [] },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    const { result } = renderHook(
      () => usePreMatchAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    act(() => result.current.onChangeMode('U/O Partita'));
    expect(result.current.analysisMode).toBe('U/O Partita');
    expect(result.current.availableStatButtons.includes('Possesso Palla')).toBe(false);

    act(() => result.current.onChangeMode('1X2'));
    expect(result.current.availableStatButtons.includes('Possesso Palla')).toBe(false);
  });

  test('toggle away stats e cambio linea normalizza', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: { homeMatches: [], awayMatches: [] },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });
    const { result } = renderHook(
      () => usePreMatchAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    act(() => result.current.onToggleAwayStats());
    expect(result.current.isAwayStats).toBe(true);

    act(() => result.current.onChangeLine('abc12'));
    expect(result.current.lineaValue).toBe('12.5');
  });

  test('Possesso Palla normalizzato 0–100 e linea percentuale', () => {
    jest.useFakeTimers();
    const matchStat: Record<string, number | null> = {
      possession_home: 105, // fuori range
      possession_away: -5, // fuori range
    };
    const homeMatch: MatchData = {
      id: 1,
      date: '2024-01-01',
      home_team_id: 10,
      away_team_id: 99,
      match_statistics: matchStat,
      home_team: { name: 'H', logo: '' },
      away_team: { name: 'X', logo: '' },
    };
    const awayMatch: MatchData = {
      id: 2,
      date: '2024-01-02',
      home_team_id: 88,
      away_team_id: 20,
      match_statistics: matchStat,
      home_team: { name: 'Y', logo: '' },
      away_team: { name: 'A', logo: '' },
    };

    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: { homeMatches: [homeMatch], awayMatches: [awayMatch] },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    act(() => result.current.onChangeStat('Possesso Palla'));
    act(() => result.current.onChangeMode('U/O Partita'));
    act(() => result.current.onChangeLine('60'));
    act(() => jest.advanceTimersByTime(200));

    const hv = result.current.getNumericForMatch(homeMatch, homeTeam.id);
    const av = result.current.getNumericForMatch(awayMatch, awayTeam.id);

    expect(hv).toBeGreaterThanOrEqual(0);
    expect(hv).toBeLessThanOrEqual(100);
    expect(av).toBeGreaterThanOrEqual(0);
    expect(av).toBeLessThanOrEqual(100);
    jest.useRealTimers();
  });

  test('Filtro Casa/Trasferta funziona anche con dati incompleti', () => {
    const homeMatchMixed: MatchData = {
      id: 3,
      date: '2024-01-03',
      home_team_id: 10,
      away_team_id: 99,
      match_statistics: null,
      home_team: { name: 'H', logo: '' },
      away_team: { name: 'X', logo: '' },
    };
    const awayMatchMixed: MatchData = {
      id: 4,
      date: '2024-01-04',
      home_team_id: 88,
      away_team_id: 20,
      // statistiche mancanti
      home_team: { name: 'Y', logo: '' },
      away_team: { name: 'A', logo: '' },
    };

    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: { homeMatches: [homeMatchMixed], awayMatches: [awayMatchMixed] },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    // default: Casa/Trasferta
    expect(result.current.filteredHomeMatches.length).toBe(1);
    expect(result.current.filteredAwayMatches.length).toBe(1);

    act(() => result.current.onChangeLocation('Tutte'));
    expect(result.current.filteredHomeMatches.length).toBe(1);
    expect(result.current.filteredAwayMatches.length).toBe(1);
  });
});
