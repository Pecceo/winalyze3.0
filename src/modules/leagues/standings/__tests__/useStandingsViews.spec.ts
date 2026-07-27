// File: src/modules/leagues/standings/__tests__/useStandingsViews.spec.ts
// Descrizione: Test dell'hook viste classifica (general/home/away/goals + sort).

import { act, renderHook } from '@testing-library/react-native';

import { useStandingsViews } from '../hooks/useStandingsViews';
import type { Standing } from '../services/schemas';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/analytics/context', () => ({ getCommonAnalyticsContext: () => ({}) }));

const mockUseStandings = jest.fn();
jest.mock('../hooks/useStandings', () => ({
  useStandings: (...args: unknown[]) => mockUseStandings(...args),
}));

const mockSplitsQuery = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQuery: (opts: unknown) => mockSplitsQuery(opts),
}));

const standing = (teamId: string, position: number, points: number): Standing => ({
  team_id: teamId,
  league_id: '444',
  season_id: '26781',
  points,
  played: 10,
  won: Math.floor(points / 3),
  draw: points % 3,
  lost: 10 - Math.floor(points / 3) - (points % 3),
  goals_for: 15,
  goals_against: 10,
  position,
  form: 'WWDLW',
  standing_rule_type_id: position === 1 ? 180 : null,
  team: { id: teamId, name: `Team ${teamId}`, logo: null },
  goalDifference: 5,
});

const splits = {
  '1': {
    home: { played: 5, won: 5, draw: 0, lost: 0, goalsFor: 12, goalsAgainst: 2, points: 15 },
    away: { played: 5, won: 1, draw: 1, lost: 3, goalsFor: 3, goalsAgainst: 8, points: 4 },
    goals: { played: 10, avgTotalGoals: 3.1, over25Pct: 70, bttsPct: 60 },
  },
  '2': {
    home: { played: 5, won: 2, draw: 1, lost: 2, goalsFor: 6, goalsAgainst: 6, points: 7 },
    away: { played: 5, won: 4, draw: 1, lost: 0, goalsFor: 10, goalsAgainst: 3, points: 13 },
    goals: { played: 10, avgTotalGoals: 2.2, over25Pct: 40, bttsPct: 30 },
  },
};

function setup({ withSplits = true } = {}) {
  mockUseStandings.mockReturnValue({
    data: [standing('1', 1, 27), standing('2', 2, 25)],
    isLoading: false,
    error: null,
    rawError: null,
    sortColumn: 'position',
    sortDirection: 'asc',
    setSort: jest.fn(),
    viewMode: 'compact',
    setViewMode: jest.fn(),
    refetch: jest.fn(),
  });
  mockSplitsQuery.mockReturnValue({ data: withSplits ? splits : undefined });
  return renderHook(() => useStandingsViews('444', 26781));
}

describe('useStandingsViews', () => {
  beforeEach(() => jest.clearAllMocks());

  it('general view keeps official order and rule ids', () => {
    const { result } = setup();
    expect(result.current.view).toBe('general');
    expect(result.current.rows.map((r) => r.teamId)).toEqual(['1', '2']);
    expect(result.current.rows[0]).toMatchObject({
      goalsAgainst: 10,
      goalsFor: 15,
      position: 1,
      ruleTypeId: 180,
    });
    expect(result.current.splitsReady).toBe(true);
    expect(result.current.hasRules).toBe(true);
  });

  it('away view re-ranks by venue points', () => {
    const { result } = setup();
    act(() => result.current.setView('away'));
    // team2 ha 13 punti in trasferta vs 4 di team1
    expect(result.current.rows.map((r) => r.teamId)).toEqual(['2', '1']);
    expect(result.current.rows[0]).toMatchObject({
      goalsAgainst: 3,
      goalsFor: 10,
      points: 13,
      position: 1,
    });
    expect(result.current.rows[1]).toMatchObject({ points: 4 });
  });

  it('home view uses home splits', () => {
    const { result } = setup();
    act(() => result.current.setView('home'));
    expect(result.current.rows[0]).toMatchObject({
      goalDifference: 10,
      goalsAgainst: 2,
      goalsFor: 12,
      points: 15,
      teamId: '1',
    });
  });

  it('goals view exposes averages and percentages, sortable by over25', () => {
    const { result } = setup();
    act(() => result.current.setView('goals'));
    expect(result.current.rows[0]).toMatchObject({ avgGoals: 3.1, over25Pct: 70 });

    act(() => result.current.setSort('over25'));
    expect(result.current.sortColumn).toBe('over25');
    expect(result.current.sortDirection).toBe('desc');
    expect(result.current.rows[0]).toMatchObject({ teamId: '1' });

    act(() => result.current.setSort('over25'));
    expect(result.current.sortDirection).toBe('asc');
    expect(result.current.rows[0]).toMatchObject({ teamId: '2' });
  });

  it('view change resets sort; splitsReady false without splits', () => {
    const { result } = setup({ withSplits: false });
    expect(result.current.splitsReady).toBe(false);
    act(() => result.current.setSort('points'));
    expect(result.current.sortColumn).toBe('points');
    act(() => result.current.setView('home'));
    expect(result.current.sortColumn).toBe('position');
    expect(result.current.sortDirection).toBe('asc');
  });
});
