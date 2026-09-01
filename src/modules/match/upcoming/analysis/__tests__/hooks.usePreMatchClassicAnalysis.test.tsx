import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { usePreMatchClassicAnalysis } from '../hooks/usePreMatchClassicAnalysis';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

const mockUseAnalysisMatchesQuery = jest.fn<
  {
    data: {
      homeMatches: Array<Record<string, unknown>>;
      awayMatches: Array<Record<string, unknown>>;
    };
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

const homeTeam = { id: '10', name: 'Home', logo: '' } as const;
const awayTeam = { id: '20', name: 'Away', logo: '' } as const;

describe('usePreMatchClassicAnalysis', () => {
  beforeEach(() => {
    mockUseAnalysisMatchesQuery.mockReset();
  });

  it('inoltra i league id specifici per squadra alla query', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: {
        homeMatches: [],
        awayMatches: [],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    renderHook(
      () =>
        usePreMatchClassicAnalysis({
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

  it('voids HT-dependent combo outcomes when HT data is missing', async () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: {
        homeMatches: [
          {
            id: 1,
            home_team_id: 10,
            away_team_id: 33,
            score_home: 2,
            score_away: 1,
            ht_home: null,
            ht_away: null,
            home_team: { name: 'Home', logo: '' },
            away_team: { name: 'Opp', logo: '' },
          },
        ],
        awayMatches: [],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchClassicAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    act(() => {
      result.current.onChangeMarket('combo_base');
      result.current.onChangeComboMarketKey('c21_1t_1x2_uo');
    });

    await waitFor(() => expect(result.current.comboOutcomeOptions.length).toBeGreaterThan(0));

    expect(result.current.homeMatches[0]?.settlement).toBe('void');
  });

  it('marks drawn matches with a draw result for card tone without changing market settlement', async () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: {
        homeMatches: [
          {
            id: 3,
            home_team_id: 10,
            away_team_id: 33,
            score_home: 1,
            score_away: 1,
            ht_home: 0,
            ht_away: 0,
            home_team: { name: 'Home', logo: '' },
            away_team: { name: 'Opp', logo: '' },
          },
        ],
        awayMatches: [],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchClassicAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    expect(result.current.homeMatches[0]?.settlement).toBe('loss');
    expect(result.current.homeMatches[0]?.teamResult).toBe('draw');
  });

  it('settles FT-only combo outcomes even without HT data', async () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: {
        homeMatches: [
          {
            id: 2,
            home_team_id: 10,
            away_team_id: 44,
            score_home: 2,
            score_away: 1,
            ht_home: null,
            ht_away: null,
            home_team: { name: 'Home', logo: '' },
            away_team: { name: 'Opp', logo: '' },
          },
        ],
        awayMatches: [],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchClassicAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    act(() => {
      result.current.onChangeMarket('combo_base');
      result.current.onChangeComboMarketKey('c01_1x2_uo');
    });

    await waitFor(() => expect(result.current.comboOutcomeOptions.length).toBeGreaterThan(0));

    const overOutcome = result.current.comboOutcomeOptions.find((item) =>
      item.id.endsWith('-1-Over'),
    );
    expect(overOutcome).toBeDefined();

    act(() => {
      if (overOutcome) result.current.onChangeComboOutcomeId(overOutcome.id);
    });

    await waitFor(() => expect(result.current.homeMatches.length).toBe(1));
    expect(result.current.homeMatches[0]?.settlement).toBe('win');
  });

  it('uses each historical fixture side for 1X2 and team Over/Under with Tutte', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: {
        // Future home team (Milan) was away at Torino and won 2-1.
        homeMatches: [
          {
            id: 19713610,
            home_team_id: 613,
            away_team_id: 10,
            score_home: 1,
            score_away: 2,
            home_team: { name: 'Torino', logo: '' },
            away_team: { name: 'Milan', logo: '' },
          },
        ],
        // Future away team (Venezia) was home against Lecce and lost 0-2.
        awayMatches: [
          {
            id: 19713608,
            home_team_id: 20,
            away_team_id: 7790,
            score_home: 0,
            score_away: 2,
            home_team: { name: 'Venezia', logo: '' },
            away_team: { name: 'Lecce', logo: '' },
          },
        ],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchClassicAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    act(() => result.current.onChangeLocation('Tutte'));
    expect(result.current.homeSummary).toMatchObject({ wins: 1, settled: 1 });
    expect(result.current.awaySummary).toMatchObject({ wins: 0, settled: 1 });

    act(() => {
      result.current.onChangeMarket('uo_team');
      result.current.onChangeDirection('over');
      result.current.onChangeTeamLine(1.5);
    });
    expect(result.current.homeSummary).toMatchObject({ wins: 1, settled: 1 });
    expect(result.current.awaySummary).toMatchObject({ wins: 0, settled: 1 });

    act(() => result.current.onChangeDirection('under'));
    expect(result.current.homeSummary).toMatchObject({ wins: 0, settled: 1 });
    expect(result.current.awaySummary).toMatchObject({ wins: 1, settled: 1 });

    act(() => {
      result.current.onChangeMarket('multigol_team');
      result.current.onChangeMultigolLine('1-3');
    });
    // Milan's 2 is inside the range; Venezia's 0 is below it.
    expect(result.current.homeSummary).toMatchObject({ wins: 1, settled: 1 });
    expect(result.current.awaySummary).toMatchObject({ wins: 0, settled: 1 });
  });

  it('uses historical sides for team Multigol, including below and above range', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: {
        homeMatches: [
          {
            id: 101,
            home_team_id: 10,
            away_team_id: 30,
            score_home: 4,
            score_away: 1,
            home_team: { name: 'Home', logo: '' },
            away_team: { name: 'Opp', logo: '' },
          },
        ],
        awayMatches: [
          {
            id: 102,
            home_team_id: 40,
            away_team_id: 20,
            score_home: 1,
            score_away: 4,
            home_team: { name: 'Opp', logo: '' },
            away_team: { name: 'Away', logo: '' },
          },
        ],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchClassicAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    act(() => {
      result.current.onChangeLocation('Tutte');
      result.current.onChangeMarket('multigol_team');
      result.current.onChangeMultigolLine('1-3');
    });
    expect(result.current.homeSummary).toMatchObject({ wins: 0, settled: 1 });
    expect(result.current.awaySummary).toMatchObject({ wins: 0, settled: 1 });

    act(() => result.current.onChangeMultigolLine('4-6'));
    expect(result.current.homeSummary).toMatchObject({ wins: 1, settled: 1 });
    expect(result.current.awaySummary).toMatchObject({ wins: 1, settled: 1 });
  });

  it('preserves Casa/Trasferta filtering when historical venues already match', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: {
        homeMatches: [
          {
            id: 201,
            home_team_id: 10,
            away_team_id: 30,
            score_home: 2,
            score_away: 1,
            home_team: { name: 'Home', logo: '' },
            away_team: { name: 'Opp', logo: '' },
          },
        ],
        awayMatches: [
          {
            id: 202,
            home_team_id: 40,
            away_team_id: 20,
            score_home: 2,
            score_away: 0,
            home_team: { name: 'Opp', logo: '' },
            away_team: { name: 'Away', logo: '' },
          },
        ],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchClassicAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    expect(result.current.locationFilter).toBe('Casa/Trasferta');
    expect(result.current.homeSummary).toMatchObject({ wins: 1, settled: 1 });
    expect(result.current.awaySummary).toMatchObject({ wins: 0, settled: 1 });
  });

  it('uses historical sides for Double Chance with Tutte', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: {
        // Future home team was away and won: it must settle as X2, not 1X.
        homeMatches: [
          {
            id: 301,
            home_team_id: 30,
            away_team_id: 10,
            score_home: 1,
            score_away: 2,
            home_team: { name: 'Opp', logo: '' },
            away_team: { name: 'Home', logo: '' },
          },
        ],
        // Future away team was home and lost: it must settle as 1X, not X2.
        awayMatches: [
          {
            id: 302,
            home_team_id: 20,
            away_team_id: 40,
            score_home: 0,
            score_away: 2,
            home_team: { name: 'Away', logo: '' },
            away_team: { name: 'Opp', logo: '' },
          },
        ],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchClassicAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    act(() => {
      result.current.onChangeLocation('Tutte');
      result.current.onChangeMarket('double_chance');
    });
    expect(result.current.homeSummary).toMatchObject({ wins: 1, settled: 1 });
    expect(result.current.awaySummary).toMatchObject({ wins: 0, settled: 1 });
  });

  it('uses historical sides for DNB and preserves draw as void', () => {
    mockUseAnalysisMatchesQuery.mockReturnValue({
      data: {
        homeMatches: [
          {
            id: 401,
            home_team_id: 30,
            away_team_id: 10,
            score_home: 1,
            score_away: 2,
            home_team: { name: 'Opp', logo: '' },
            away_team: { name: 'Home', logo: '' },
          },
          {
            id: 402,
            home_team_id: 30,
            away_team_id: 10,
            score_home: 1,
            score_away: 1,
            home_team: { name: 'Opp', logo: '' },
            away_team: { name: 'Home', logo: '' },
          },
        ],
        awayMatches: [
          {
            id: 403,
            home_team_id: 20,
            away_team_id: 40,
            score_home: 0,
            score_away: 2,
            home_team: { name: 'Away', logo: '' },
            away_team: { name: 'Opp', logo: '' },
          },
          {
            id: 404,
            home_team_id: 20,
            away_team_id: 40,
            score_home: 1,
            score_away: 1,
            home_team: { name: 'Away', logo: '' },
            away_team: { name: 'Opp', logo: '' },
          },
        ],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: jest.fn(),
    });

    const { result } = renderHook(
      () => usePreMatchClassicAnalysis({ homeTeam, awayTeam, leagueId: '1' }),
      { wrapper },
    );

    act(() => {
      result.current.onChangeLocation('Tutte');
      result.current.onChangeMarket('dnb');
    });
    expect(result.current.homeSummary).toMatchObject({ wins: 1, settled: 1, void: 1 });
    expect(result.current.awaySummary).toMatchObject({ wins: 0, settled: 1, void: 1 });
  });
});
