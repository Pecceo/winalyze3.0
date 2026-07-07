// File: src/modules/match/upcoming/analysis/__tests__/services.queries.test.ts
// Descrizione: Test per useAnalysisMatchesQuery.
// Responsabilita: Verificare wiring di useQuery, key e enabled.

import { renderHook } from '@testing-library/react-native';

import { useAnalysisMatchesQuery } from '../services/queries';
import { analysisFixturesKey } from '../services/queryKeys';

const mockUseQuery = jest.fn();

jest.mock('@tanstack/react-query', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

jest.mock('../services/getAnalysisMatches', () => ({
  getAnalysisMatches: jest.fn(async () => ({ homeMatches: [], awayMatches: [] })),
}));

describe('useAnalysisMatchesQuery', () => {
  beforeEach(() => {
    mockUseQuery.mockReset();
    mockUseQuery.mockReturnValue({ data: null });
  });

  it('calls useQuery with correct key and enabled true', () => {
    renderHook(() =>
      useAnalysisMatchesQuery({ leagueId: '99', homeTeamId: '10', awayTeamId: '20' }),
    );

    const expectedKey = analysisFixturesKey('99', '10', '20', 1);

    expect(mockUseQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: expectedKey,
        enabled: true,
      }),
    );
  });

  it('uses provided page in key', () => {
    renderHook(() =>
      useAnalysisMatchesQuery({ leagueId: '99', homeTeamId: '10', awayTeamId: '20', page: 3 }),
    );

    const expectedKey = analysisFixturesKey('99', '10', '20', 3);

    expect(mockUseQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: expectedKey,
      }),
    );
  });

  it('uses team-specific league ids in key', () => {
    renderHook(() =>
      useAnalysisMatchesQuery({
        leagueId: '99',
        homeLeagueId: '99',
        awayLeagueId: '101',
        homeTeamId: '10',
        awayTeamId: '20',
      }),
    );

    const expectedKey = analysisFixturesKey('99', '10', '20', 1, {
      awayLeagueId: '101',
      homeLeagueId: '99',
    });

    expect(mockUseQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: expectedKey,
        enabled: true,
      }),
    );
  });

  it('includes season id in the query key', () => {
    renderHook(() =>
      useAnalysisMatchesQuery({
        leagueId: '99',
        seasonId: 2026,
        homeTeamId: '10',
        awayTeamId: '20',
      }),
    );

    const expectedKey = analysisFixturesKey('99', '10', '20', 1, {
      awayLeagueId: '99',
      homeLeagueId: '99',
      seasonId: 2026,
    });

    expect(mockUseQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: expectedKey,
      }),
    );
  });

  it('disables query when required ids are missing', () => {
    renderHook(() => useAnalysisMatchesQuery({ leagueId: '99', homeTeamId: '', awayTeamId: '20' }));

    expect(mockUseQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: false,
      }),
    );
  });

  it('disables query when league id is missing', () => {
    renderHook(() => useAnalysisMatchesQuery({ leagueId: '', homeTeamId: '10', awayTeamId: '20' }));

    expect(mockUseQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: false,
      }),
    );
  });
});
