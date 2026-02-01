// File: src/modules/match/upcoming/compare/__tests__/useCompareStatsQuery.test.tsx
// Descrizione: Test hook useCompareStatsQuery.
// Responsabilità: Verificare wiring di useQuery e flag enabled.

import { renderHook } from '@testing-library/react-native';

import { useCompareStatsQuery } from '../services/queries';
import { compareStatsKey } from '../services/queryKeys';

const mockUseQuery = jest.fn();

jest.mock('@tanstack/react-query', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

jest.mock('../services/getCompareStats', () => ({
  getCompareStats: jest.fn(async () => ({ homeStats: null, awayStats: null })),
}));

describe('useCompareStatsQuery', () => {
  beforeEach(() => {
    mockUseQuery.mockReset();
    mockUseQuery.mockReturnValue({ data: null });
  });

  it('calls useQuery with correct key and enabled true', () => {
    renderHook(() =>
      useCompareStatsQuery({
        homeTeamId: '1',
        awayTeamId: '2',
        leagueId: '3',
        filterMode: 'tutte',
      }),
    );

    const expectedKey = compareStatsKey({
      homeTeamId: '1',
      awayTeamId: '2',
      leagueId: '3',
      filterMode: 'tutte',
    });

    expect(mockUseQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: expectedKey,
        enabled: true,
      }),
    );
  });

  it('disables query when required ids are missing', () => {
    renderHook(() =>
      useCompareStatsQuery({
        homeTeamId: '',
        awayTeamId: '2',
        leagueId: '3',
        filterMode: 'tutte',
      }),
    );

    expect(mockUseQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: false,
      }),
    );
  });

  it('respects explicit enabled=false', () => {
    renderHook(() =>
      useCompareStatsQuery({
        homeTeamId: '1',
        awayTeamId: '2',
        leagueId: '3',
        filterMode: 'tutte',
        enabled: false,
      }),
    );

    expect(mockUseQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: false,
      }),
    );
  });
});
