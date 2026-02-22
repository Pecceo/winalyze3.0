// File: src/modules/match/upcoming/compare/__tests__/usePreMatchCompare.test.tsx
// Descrizione: Test hook usePreMatchCompare.
// Responsabilità: Verificare fetch iniziale, stato e refetch su cambio filtro.
// Utilizzo: Protegge la logica orchestratrice del modulo compare.

// Import librerie di base
import { renderHook, act } from '@testing-library/react-native';

// Import componenti/moduli interni
import { usePreMatchCompare } from '../hooks/usePreMatchCompare';

// Import helper/utilità (mock)
const mockTrack = jest.fn();
jest.mock('@/core/analytics', () => ({ track: (...args: unknown[]) => mockTrack(...args) }));
const mockLogger = { warn: jest.fn(), error: jest.fn() };
jest.mock('@/core/logger/logger', () => ({ logger: mockLogger }));

const baseParams = {
  homeTeamId: 'h1',
  awayTeamId: 'a1',
  leagueId: 'l1',
  homeTeam: { name: 'Home', logo: 'http://h' },
  awayTeam: { name: 'Away', logo: 'http://a' },
};

const makeStats = (over: Partial<import('../types/teamStats').TeamStats> = {}) => ({
  avg_shots_for: 10,
  avg_shots_against: 8,
  avg_shots_on_target_for: 5,
  avg_shots_on_target_against: 4,
  avg_fouls_for: 12,
  avg_fouls_against: 14,
  avg_goals_for: 1.4,
  avg_goals_against: 1.1,
  avg_tackles_for: 16,
  avg_tackles_against: 10,
  avg_offsides_for: 2,
  avg_offsides_against: 3,
  avg_corners_for: 6,
  avg_corners_against: 5,
  avg_yellow_cards_for: 2,
  avg_yellow_cards_against: 3,
  avg_red_cards_for: 0.2,
  avg_red_cards_against: 0.3,
  avg_saves_for: 3,
  avg_saves_against: 2.5,
  avg_possession: 55,
  matches_played: 30,
  ...over,
});

describe('usePreMatchCompare', () => {
  beforeEach(() => {
    mockTrack.mockClear();
    mockLogger.error.mockClear();
    mockLogger.warn.mockClear();
  });

  it('exposes cards + possession when stats are present', async () => {
    const { result } = renderHook(() =>
      usePreMatchCompare({
        ...baseParams,
        filterMode: 'tutte',
        setFilterMode: jest.fn(),
        stats: { homeStats: makeStats(), awayStats: makeStats({ avg_possession: 45 }) },
        isLoading: false,
        isFetching: false,
        error: null,
      }),
    );

    expect(result.current.errorMessage).toBeNull();
    expect(result.current.statCards.length).toBeGreaterThan(0);
    expect(result.current.possessionCard).toBeTruthy();
    expect(result.current.hasStats).toBe(true);
    expect(result.current.isEmpty).toBe(false);
  });

  it('refetches when filter changes', async () => {
    const setFilterMode = jest.fn();

    const { result } = renderHook(() =>
      usePreMatchCompare({
        ...baseParams,
        filterMode: 'tutte',
        setFilterMode,
        stats: { homeStats: makeStats(), awayStats: makeStats() },
        isLoading: false,
        isFetching: false,
        error: null,
      }),
    );

    await act(async () => {
      result.current.onChangeFilter('ultime5');
    });

    expect(setFilterMode).toHaveBeenCalledWith('ultime5');
    expect(mockTrack).toHaveBeenCalledWith('Match.PreMatch.Compare.Filter.Changed', {
      mode: 'ultime5',
    });
  });

  it('marks as empty when stats are missing', () => {
    const { result } = renderHook(() =>
      usePreMatchCompare({
        ...baseParams,
        filterMode: 'tutte',
        setFilterMode: jest.fn(),
        stats: undefined,
        isLoading: false,
        isFetching: false,
        error: null,
      }),
    );

    expect(result.current.statCards).toEqual([]);
    expect(result.current.hasStats).toBe(false);
    expect(result.current.isEmpty).toBe(true);
  });
});
