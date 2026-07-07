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
});
