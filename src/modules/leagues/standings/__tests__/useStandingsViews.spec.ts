import { act, renderHook } from '@testing-library/react-native';

import { buildFormScopeRows, useStandingsViews } from '../hooks/useStandingsViews';
import type { Standing } from '../services/schemas';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/analytics/context', () => ({ getCommonAnalyticsContext: () => ({}) }));

const mockUseStandings = jest.fn();
jest.mock('../hooks/useStandings', () => ({
  useStandings: (...args: unknown[]) => mockUseStandings(...args),
}));

const mockFixtureQuery = jest.fn();
jest.mock('@tanstack/react-query', () => ({ useQuery: (opts: unknown) => mockFixtureQuery(opts) }));

function buildDataset() {
  const ids = ['1', '2', '3', '4', '5', '6'];
  const fixtureRows: Array<Record<string, unknown>> = [];
  let fixtureId = 1;
  for (let home = 0; home < ids.length; home += 1) {
    for (let away = home + 1; away < ids.length; away += 1) {
      fixtureRows.push({
        id: String(fixtureId),
        stage_id: '10',
        date: `2026-01-${String(fixtureId).padStart(2, '0')}T12:00:00.000Z`,
        status: 'FT',
        home_team_id: ids[home],
        away_team_id: ids[away],
        score_home: (home + away) % 4,
        score_away: (home * away) % 3,
        home_team: { id: ids[home], name: `Team ${ids[home]}` },
        away_team: { id: ids[away], name: `Team ${ids[away]}` },
      });
      fixtureId += 1;
    }
  }
  const totals = new Map(
    ids.map((id) => [
      id,
      {
        played: 0,
        won: 0,
        draw: 0,
        lost: 0,
        goals_for: 0,
        goals_against: 0,
        points: 0,
        homePlayed: 0,
        homePoints: 0,
        awayPoints: 0,
      },
    ]),
  );
  const recent = new Map(ids.map((id) => [id, [] as Array<{ date: string; result: string }>]));
  for (const item of fixtureRows) {
    const homeId = item.home_team_id as string;
    const awayId = item.away_team_id as string;
    const homeGoals = item.score_home as number;
    const awayGoals = item.score_away as number;
    for (const [id, goalsFor, goalsAgainst, isHome] of [
      [homeId, homeGoals, awayGoals, true],
      [awayId, awayGoals, homeGoals, false],
    ] as const) {
      const stats = totals.get(id)!;
      stats.played += 1;
      stats.goals_for += goalsFor;
      stats.goals_against += goalsAgainst;
      if (goalsFor > goalsAgainst) {
        stats.won += 1;
        stats.points += 3;
        if (isHome) stats.homePoints += 3;
        else stats.awayPoints += 3;
      } else if (goalsFor === goalsAgainst) {
        stats.draw += 1;
        stats.points += 1;
        if (isHome) stats.homePoints += 1;
        else stats.awayPoints += 1;
      } else stats.lost += 1;
      if (isHome) stats.homePlayed += 1;
      recent.get(id)!.push({
        date: item.date as string,
        result: goalsFor > goalsAgainst ? 'W' : goalsFor === goalsAgainst ? 'D' : 'L',
      });
    }
  }
  const ranked = [...ids].sort((a, b) => {
    const aa = totals.get(a)!;
    const bb = totals.get(b)!;
    return (
      bb.points - aa.points ||
      bb.goals_for - bb.goals_against - (aa.goals_for - aa.goals_against) ||
      bb.goals_for - aa.goals_for ||
      a.localeCompare(b)
    );
  });
  const standings: Standing[] = ranked.map((id, index) => {
    const stats = totals.get(id)!;
    const form = recent
      .get(id)!
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((result) => result.result)
      .join('');
    return {
      id: index + 1,
      team_id: id,
      league_id: '444',
      season_id: '26781',
      stage_id: '10',
      stage_name: 'Regular season',
      group_id: '20',
      group_name: 'Group A',
      provider_standing_id: `provider-${id}`,
      standing_rule_id: null,
      last_updated: '2026-01-20T00:00:00.000Z',
      standing_rule_type_id: null,
      points: stats.points,
      played: stats.played,
      won: stats.won,
      draw: stats.draw,
      lost: stats.lost,
      goals_for: stats.goals_for,
      goals_against: stats.goals_against,
      position: index + 1,
      form,
      team: { id, name: `Team ${id}`, logo: null },
      goalDifference: stats.goals_for - stats.goals_against,
    };
  });
  return { standings, fixtures: fixtureRows, totals };
}

const data = buildDataset();

function setup(
  overrides: {
    mismatchForm?: boolean;
    noFixtures?: boolean;
    noStandings?: boolean;
    tiedForm?: boolean;
    rulesForSort?: boolean;
  } = {},
) {
  const standings = data.standings.map((row) => ({ ...row }));
  if (overrides.rulesForSort) {
    standings[0]!.standing_rule_id = 'rule-180';
    standings[0]!.standing_rule_type_id = 180;
    standings[0]!.points = -1;
    standings[1]!.standing_rule_id = 'rule-182';
    standings[1]!.standing_rule_type_id = 182;
  }
  if (overrides.mismatchForm) {
    const form = standings[0]!.form ?? '';
    standings[0]!.form = form.startsWith('W') ? `L${form.slice(1)}` : `W${form.slice(1)}`;
  }
  if (overrides.tiedForm) {
    for (const row of standings) {
      row.played = 5;
      row.won = 0;
      row.draw = 5;
      row.lost = 0;
      row.goals_for = 5;
      row.goals_against = 5;
      row.points = 5;
      row.form = 'DDDDD';
    }
  }
  mockUseStandings.mockReturnValue({
    data: overrides.noStandings ? [] : standings,
    isLoading: false,
    error: null,
    rawError: null,
    refetch: jest.fn(),
  });
  mockFixtureQuery.mockReturnValue({
    data: overrides.noFixtures
      ? undefined
      : overrides.tiedForm
        ? data.fixtures.map((fixture) => ({ ...fixture, score_home: 1, score_away: 1 }))
        : data.fixtures,
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  });
  return renderHook(() => useStandingsViews('444', 26781));
}

describe('useStandingsViews', () => {
  beforeEach(() => jest.clearAllMocks());

  it('keeps provider order for General and identifies context labels', () => {
    const { result } = setup();
    expect(result.current.state).toBe('available');
    expect(result.current.rows.map((row) => row.position)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(result.current.selectedContext).toMatchObject({
      stageName: 'Regular season',
      groupName: 'Group A',
    });
  });

  it('reconciles and ranks independent Home and Away views', () => {
    const { result } = setup();
    act(() => result.current.setView('home'));
    expect(result.current.state).toBe('available');
    expect(result.current.rows.every((row) => row.played !== null && row.points !== null)).toBe(
      true,
    );
    expect(result.current.rows[0]?.rankKind).toBe('statistical');
    act(() => result.current.setView('away'));
    expect(result.current.state).toBe('available');
    expect(result.current.rows[0]?.rankKind).toBe('statistical');
  });

  it('derives newest-first Form from five identified fixtures and supports menu sorting', () => {
    const { result } = setup();
    expect(result.current.sortMode).toBe('default');
    act(() => result.current.setView('form'));
    expect(result.current.state).toBe('available');
    expect(result.current.sortMode).toBe('default');
    expect(result.current.comparableFormSample).toBe(true);
    expect(result.current.rows[0]?.formFixtures).toHaveLength(5);
    expect(result.current.rows[0]?.formSample).toBe(5);
    act(() => result.current.setSort('goalsFor'));
    expect(result.current.sortColumn).toBe('goalsFor');
    expect(result.current.sortMode).toBe('column');
    act(() => result.current.resetSort());
    expect(result.current.sortColumn).toBe('formPoints');
    expect(result.current.sortDirection).toBe('desc');
    expect(result.current.sortMode).toBe('default');
  });

  it('keeps an explicit Position sort distinct from default even when both are ascending', () => {
    const { result } = setup();

    act(() => result.current.setSort('points'));
    act(() => result.current.setSort('position'));

    expect(result.current.sortColumn).toBe('position');
    expect(result.current.sortDirection).toBe('asc');
    expect(result.current.sortMode).toBe('column');

    act(() => result.current.setView('away'));
    expect(result.current.sortColumn).toBe('position');
    expect(result.current.sortDirection).toBe('asc');
    expect(result.current.sortMode).toBe('default');
  });

  it('builds home and away form from each venue’s own latest five fixtures', () => {
    const { result } = setup();
    act(() => result.current.setView('form'));
    const source = result.current.rows[0]!;
    const fixtures = Array.from({ length: 10 }, (_, index) => ({
      fixtureId: `venue-${index}`,
      date: `2026-02-${String(index + 1).padStart(2, '0')}T12:00:00.000Z`,
      result: 'W' as const,
      opponentId: `opponent-${index}`,
      opponentName: `Opponent ${index}`,
      opponentLogo: null,
      score: '1-0',
      venue: index % 2 === 0 ? ('home' as const) : ('away' as const),
      goalsFor: 1,
      goalsAgainst: 0,
    })).reverse();
    const rows = [{ ...source, formFixtures: fixtures }];

    const home = buildFormScopeRows(rows, 'home')[0]!;
    const away = buildFormScopeRows(rows, 'away')[0]!;

    expect(home.formFixtures.map((fixture) => fixture.fixtureId)).toEqual([
      'venue-8',
      'venue-6',
      'venue-4',
      'venue-2',
      'venue-0',
    ]);
    expect(away.formFixtures.map((fixture) => fixture.fixtureId)).toEqual([
      'venue-9',
      'venue-7',
      'venue-5',
      'venue-3',
      'venue-1',
    ]);
    expect(home.formResults).toEqual(['W', 'W', 'W', 'W', 'W']);
    expect(home.position).toBe(1);
    expect(home.rankKind).toBe('statistical');
  });

  it('does not show a synthetic position when a venue sample is shorter than five', () => {
    const { result } = setup();
    act(() => result.current.setView('form'));

    const home = buildFormScopeRows(result.current.rows, 'home');

    expect(home.some((row) => row.formFixtures.length === 5)).toBe(true);
    expect(home.some((row) => row.formFixtures.length < 5)).toBe(true);
    expect(home.every((row) => row.position === null && row.rankKind === 'unavailable')).toBe(true);
    expect(home.map((row) => row.teamId)).toEqual(
      [...home]
        .sort((left, right) => (left.providerPosition ?? 999) - (right.providerPosition ?? 999))
        .map((row) => row.teamId),
    );
  });

  it('assigns the same descriptive rank to teams tied on all Form criteria', () => {
    const { result } = setup({ tiedForm: true });
    act(() => result.current.setView('form'));

    expect(result.current.state).toBe('available');
    expect(result.current.rows.every((row) => row.rankKind === 'statistical')).toBe(true);
    expect(result.current.rows.map((row) => row.position)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it('makes only Form insufficient when its provider sequence mismatches', () => {
    const { result } = setup({ mismatchForm: true });
    expect(result.current.viewStates.general).toBe('available');
    expect(result.current.viewStates.home).toBe('available');
    expect(result.current.viewStates.away).toBe('available');
    expect(result.current.viewStates.form).toBe('insufficient');
    act(() => result.current.setView('form'));
    expect(result.current.rows).toEqual([]);
  });

  it('keeps each provider rule attached to its team when the user changes sort order', () => {
    const { result } = setup({ rulesForSort: true });
    const originalRuleByTeam = new Map(
      result.current.rows.map((row) => [row.teamId, row.standingRuleId]),
    );

    act(() => result.current.setSort('points'));

    expect(result.current.rows.at(-1)?.teamId).toBe('1');
    for (const row of result.current.rows) {
      expect(row.standingRuleId).toBe(originalRuleByTeam.get(row.teamId));
    }
  });

  it('shows an empty state when a stage has fixtures but no provider standings', () => {
    const { result } = setup({ noStandings: true });

    expect(result.current.state).toBe('empty');
    expect(result.current.rows).toEqual([]);
    expect(result.current.contexts).toEqual([]);
  });

  it('switches fixture scope with the selected stage instead of reusing prior stage data', () => {
    const secondStageStandings = data.standings.map((row) => ({
      ...row,
      stage_id: '11',
      stage_name: 'Second stage',
      group_id: '30',
      group_name: 'Group B',
    }));
    mockUseStandings.mockReturnValue({
      data: [...data.standings, ...secondStageStandings],
      isLoading: false,
      error: null,
      rawError: null,
      refetch: jest.fn(),
    });
    mockFixtureQuery.mockImplementation((options: { queryKey: unknown[] }) => {
      const stageId = options.queryKey[5];
      return {
        data:
          stageId === '11'
            ? data.fixtures.map((fixture) => ({ ...fixture, stage_id: '11' }))
            : data.fixtures,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      };
    });

    const { result } = renderHook(() => useStandingsViews('444', 26781));
    act(() => result.current.setStage('10'));
    act(() => result.current.setView('home'));
    expect(result.current.state).toBe('available');
    expect(result.current.selectedContext?.stageId).toBe('10');

    act(() => result.current.setStage('11'));
    expect(result.current.view).toBe('general');
    act(() => result.current.setView('home'));

    expect(result.current.state).toBe('available');
    expect(result.current.selectedContext?.stageId).toBe('11');
    expect(result.current.rows.every((row) => row.contextKey.includes('11'))).toBe(true);
    expect(mockFixtureQuery.mock.calls.at(-1)?.[0].queryKey).toEqual([
      'leagues',
      'standings',
      'fixtures',
      '444',
      '26781',
      '11',
    ]);
  });
});
