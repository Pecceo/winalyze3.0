import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { track } from '@/src/core/analytics';

import {
  deriveContextFixtureStats,
  fetchStageFixtures,
  type ContextFixtureStats,
  type TeamFixtureStats,
} from '../services/fetchSeasonFixtureStats';
import { standingsKeys } from '../services/queryKeys';
import {
  InsufficientStandingsDataError,
  type Standing,
  type StandingContext,
} from '../services/schemas';
import {
  buildStandingContexts,
  getGroupsForStage,
  getStageContexts,
  validateProviderContext,
} from '../utils/contexts';
import { getFormSummary, type FormResult } from '../utils/formDots';

import { useStandings } from './useStandings';

export type StandingsView = 'general' | 'home' | 'away' | 'form';
export type FormScope = 'general' | 'home' | 'away';

export type ViewSortColumn =
  | 'position'
  | 'played'
  | 'won'
  | 'draw'
  | 'lost'
  | 'goalsFor'
  | 'goalsAgainst'
  | 'goalDifference'
  | 'points'
  | 'formPoints';
export type ViewSortMode = 'default' | 'column';

export type StandingsViewState = 'loading' | 'available' | 'empty' | 'error' | 'insufficient';

export type StandingsViewRow = {
  rowKey: string;
  contextKey: string;
  teamId: string;
  name: string;
  logo: string | null;
  position: number | null;
  providerPosition: number | null;
  rankKind: 'provider' | 'statistical' | 'unavailable';
  standingRuleId: string | null;
  ruleTypeId: number | null;
  form: string | null;
  formResults: FormResult[];
  formSample: number;
  formPoints: number | null;
  played: number | null;
  won: number | null;
  draw: number | null;
  lost: number | null;
  goalsFor: number | null;
  goalsAgainst: number | null;
  goalDifference: number | null;
  points: number | null;
  formFixtures: TeamFixtureStats['recentForm'];
};

const SCOPE = 'leagues.standings';

export function useStageFixtureStats(
  leagueId: string,
  seasonId: string | number | null | undefined,
  stageId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: standingsKeys.fixtureStats(leagueId, seasonId, stageId),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchStageFixtures(leagueId, seasonId, stageId, signal),
    enabled: Boolean(leagueId) && seasonId !== null && seasonId !== undefined && enabled,
    staleTime: 20 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
}

function baseRow(standing: Standing, context: StandingContext): StandingsViewRow {
  const formSummary = getFormSummary(standing.form ?? null);
  return {
    rowKey: `${context.key}:${standing.team_id}`,
    contextKey: context.key,
    teamId: standing.team_id,
    name: standing.team?.name ?? '',
    logo: standing.team?.logo ?? null,
    position: standing.position,
    providerPosition: standing.position,
    rankKind: standing.position === null ? 'unavailable' : 'provider',
    standingRuleId: standing.standing_rule_id,
    ruleTypeId: standing.standing_rule_type_id,
    form: standing.form,
    formResults: formSummary.results,
    formSample: 0,
    formPoints: null,
    played: standing.played,
    won: standing.won,
    draw: standing.draw,
    lost: standing.lost,
    goalsFor: standing.goals_for,
    goalsAgainst: standing.goals_against,
    goalDifference: standing.goalDifference,
    points: standing.points,
    formFixtures: [],
  };
}

function rankRows(
  rows: StandingsViewRow[],
  getValues: (row: StandingsViewRow) => number[],
): StandingsViewRow[] {
  const sorted = [...rows].sort((a, b) => {
    const left = getValues(a);
    const right = getValues(b);
    for (let index = 0; index < left.length; index += 1) {
      const difference = (right[index] ?? 0) - (left[index] ?? 0);
      if (difference !== 0) return difference;
    }
    return (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER);
  });

  let priorValues: number[] | null = null;
  let priorRank = 0;
  return sorted.map((row, index) => {
    const values = getValues(row);
    const isTie =
      priorValues !== null &&
      values.every((value, valueIndex) => value === priorValues?.[valueIndex]);
    const position = isTie ? priorRank : index + 1;
    priorValues = values;
    priorRank = position;
    return { ...row, position, rankKind: 'statistical' as const };
  });
}

function buildDerivedRows(
  context: StandingContext,
  derived: ContextFixtureStats,
  view: StandingsView,
): StandingsViewRow[] {
  const base = context.rows.map((standing) => {
    const row = baseRow(standing, context);
    const stats = derived.byTeam[standing.team_id];
    if (!stats) return row;
    if (view === 'home' || view === 'away') {
      const split = stats[view];
      return {
        ...row,
        played: split.played,
        won: split.won,
        draw: split.draw,
        lost: split.lost,
        goalsFor: split.goalsFor,
        goalsAgainst: split.goalsAgainst,
        goalDifference: split.goalsFor - split.goalsAgainst,
        points: split.points,
      };
    }

    const recent = stats.recentForm.slice(0, 5);
    const results = recent.map((fixture) => fixture.result);
    const summary = getFormSummary(results.join(''));
    return {
      ...row,
      form: results.join(''),
      formResults: results,
      formSample: results.length,
      formPoints: summary.points,
      formFixtures: stats.recentForm,
      played: results.length,
      won: results.filter((result) => result === 'W').length,
      draw: results.filter((result) => result === 'D').length,
      lost: results.filter((result) => result === 'L').length,
      goalsFor: recent.reduce((total, fixture) => total + fixture.goalsFor, 0),
      goalsAgainst: recent.reduce((total, fixture) => total + fixture.goalsAgainst, 0),
      goalDifference: recent.reduce(
        (total, fixture) => total + fixture.goalsFor - fixture.goalsAgainst,
        0,
      ),
      points: summary.points,
    };
  });

  if (view === 'home' || view === 'away') {
    return rankRows(base, (row) => [row.points ?? 0, row.goalDifference ?? 0, row.goalsFor ?? 0]);
  }

  if (derived.comparableFormSample) {
    return rankRows(base, (row) => [
      row.formPoints ?? 0,
      row.goalDifference ?? 0,
      row.goalsFor ?? 0,
    ]);
  }
  return base.map((row) => ({ ...row, position: null, rankKind: 'unavailable' }));
}

export function buildFormScopeRows(rows: StandingsViewRow[], scope: FormScope): StandingsViewRow[] {
  const scopedRows = rows.map((row) => {
    const fixtures = row.formFixtures
      .filter((fixture) => scope === 'general' || fixture.venue === scope)
      .slice(0, 5);
    const results = fixtures.map((fixture) => fixture.result);
    const summary = getFormSummary(results.join(''));
    return {
      ...row,
      position: null,
      rankKind: 'unavailable' as const,
      form: results.join(''),
      formResults: results,
      formSample: results.length,
      formPoints: summary.points,
      formFixtures: fixtures,
      played: results.length,
      won: results.filter((result) => result === 'W').length,
      draw: results.filter((result) => result === 'D').length,
      lost: results.filter((result) => result === 'L').length,
      goalsFor: fixtures.reduce((total, fixture) => total + fixture.goalsFor, 0),
      goalsAgainst: fixtures.reduce((total, fixture) => total + fixture.goalsAgainst, 0),
      goalDifference: fixtures.reduce(
        (total, fixture) => total + fixture.goalsFor - fixture.goalsAgainst,
        0,
      ),
      points: summary.points,
    };
  });

  const comparable = scopedRows.length > 0 && scopedRows.every((row) => row.formSample === 5);
  if (comparable) {
    return rankRows(scopedRows, (row) => [
      row.formPoints ?? 0,
      row.goalDifference ?? 0,
      row.goalsFor ?? 0,
    ]);
  }
  return scopedRows.sort(
    (left, right) =>
      (left.providerPosition ?? Number.MAX_SAFE_INTEGER) -
      (right.providerPosition ?? Number.MAX_SAFE_INTEGER),
  );
}

function sortValue(row: StandingsViewRow, column: ViewSortColumn): number | null {
  switch (column) {
    case 'position':
      return row.position;
    case 'played':
      return row.played;
    case 'won':
      return row.won;
    case 'draw':
      return row.draw;
    case 'lost':
      return row.lost;
    case 'goalsFor':
      return row.goalsFor;
    case 'goalsAgainst':
      return row.goalsAgainst;
    case 'goalDifference':
      return row.goalDifference;
    case 'points':
      return row.points;
    case 'formPoints':
      return row.formPoints;
  }
}

function sortViewRows(
  rows: StandingsViewRow[],
  column: ViewSortColumn,
  direction: 'asc' | 'desc',
): StandingsViewRow[] {
  return [...rows].sort((a, b) => {
    const left = sortValue(a, column);
    const right = sortValue(b, column);
    if (left === null && right !== null) return 1;
    if (left !== null && right === null) return -1;
    if (left === null || right === null || left === right) {
      return (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER);
    }
    return direction === 'asc' ? left - right : right - left;
  });
}

function queryErrorState(error: Error | null): StandingsViewState {
  return error instanceof InsufficientStandingsDataError ? 'insufficient' : 'error';
}

export function useStandingsViews(leagueId: string, seasonId?: string | number | null) {
  const standings = useStandings(leagueId, seasonId);
  const contexts = useMemo(() => buildStandingContexts(standings.data), [standings.data]);
  const stageContexts = useMemo(() => getStageContexts(contexts), [contexts]);
  const [selectedContextKey, setSelectedContextKey] = useState<string | null>(null);
  const selectedContext =
    contexts.find((context) => context.key === selectedContextKey) ?? contexts[0] ?? null;
  const [view, setViewState] = useState<StandingsView>('general');
  const [sortColumn, setSortColumn] = useState<ViewSortColumn>('position');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [sortMode, setSortMode] = useState<ViewSortMode>('default');

  const fixtureQueryEnabled = Boolean(
    selectedContext && view !== 'general' && !standings.isLoading && !standings.rawError,
  );
  const fixtureQuery = useStageFixtureStats(
    leagueId,
    seasonId,
    selectedContext?.stageId ?? null,
    fixtureQueryEnabled,
  );
  const fixtureStats = useMemo(
    () =>
      selectedContext && fixtureQuery.data
        ? deriveContextFixtureStats(
            fixtureQuery.data,
            selectedContext.rows,
            selectedContext.stageId,
          )
        : null,
    [fixtureQuery.data, selectedContext],
  );

  const contextValidation = selectedContext ? validateProviderContext(selectedContext) : null;
  const generalState: StandingsViewState = standings.isLoading
    ? 'loading'
    : standings.rawError
      ? queryErrorState(standings.rawError)
      : !seasonId
        ? 'insufficient'
        : !selectedContext
          ? 'empty'
          : contextValidation
            ? contextValidation === 'empty'
              ? 'empty'
              : 'insufficient'
            : 'available';

  const stateFor = useCallback(
    (target: StandingsView): StandingsViewState => {
      if (target === 'general') return generalState;
      if (standings.isLoading) return 'loading';
      if (standings.rawError) return queryErrorState(standings.rawError);
      if (!seasonId) return 'insufficient';
      if (!selectedContext) return 'empty';
      if (contextValidation) return 'insufficient';
      if (fixtureQuery.isLoading) return 'loading';
      if (fixtureQuery.error) return queryErrorState(fixtureQuery.error as Error);
      if (!fixtureStats) return 'insufficient';
      if (target === 'home') return fixtureStats.homeStatus;
      if (target === 'away') return fixtureStats.awayStatus;
      return fixtureStats.formStatus;
    },
    [
      contextValidation,
      fixtureQuery.error,
      fixtureQuery.isLoading,
      fixtureStats,
      generalState,
      seasonId,
      selectedContext,
      standings.isLoading,
      standings.rawError,
    ],
  );

  const setView = useCallback((next: StandingsView) => {
    setViewState(next);
    setSortColumn(next === 'form' ? 'formPoints' : 'position');
    setSortDirection(next === 'form' ? 'desc' : 'asc');
    setSortMode('default');
    track('Leagues.Standings.View.Changed', { scope: SCOPE, view: next });
  }, []);

  const setContext = useCallback((nextContext: StandingContext) => {
    setSelectedContextKey(nextContext.key);
    setViewState('general');
    setSortColumn('position');
    setSortDirection('asc');
    setSortMode('default');
  }, []);

  const setStage = useCallback(
    (stageId: string | null) => {
      const next = getGroupsForStage(contexts, stageId)[0];
      if (next) setContext(next);
    },
    [contexts, setContext],
  );

  const setSort = useCallback(
    (column: ViewSortColumn) => {
      setSortMode('column');
      if (sortColumn === column) {
        setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
        return;
      }
      setSortColumn(column);
      setSortDirection(column === 'position' ? 'asc' : 'desc');
    },
    [sortColumn],
  );

  const resetSort = useCallback(() => {
    const defaultColumn: ViewSortColumn = view === 'form' ? 'formPoints' : 'position';
    setSortColumn(defaultColumn);
    setSortDirection(view === 'form' ? 'desc' : 'asc');
    setSortMode('default');
  }, [view]);

  const rows = useMemo<StandingsViewRow[]>(() => {
    if (!selectedContext) return [];
    let viewRows: StandingsViewRow[];
    if (view === 'general') {
      viewRows = selectedContext.rows.map((standing) => baseRow(standing, selectedContext));
    } else if (fixtureStats) {
      viewRows = buildDerivedRows(selectedContext, fixtureStats, view);
    } else {
      viewRows = [];
    }
    return sortViewRows(viewRows, sortColumn, sortDirection);
  }, [fixtureStats, selectedContext, sortColumn, sortDirection, view]);

  const selectedState = stateFor(view);
  return {
    contexts,
    stageContexts,
    selectedContext,
    setContext,
    setStage,
    view,
    setView,
    sortColumn,
    sortDirection,
    sortMode,
    setSort,
    resetSort,
    rows: selectedState === 'available' ? rows : [],
    state: selectedState,
    generalState,
    isLoading: selectedState === 'loading',
    error:
      selectedState === 'error'
        ? view === 'general'
          ? standings.error
          : ((fixtureQuery.error as Error | null)?.message ?? null)
        : null,
    insufficientReason:
      selectedState === 'insufficient'
        ? (fixtureStats?.reason ?? contextValidation ?? 'missing-context')
        : null,
    refetch: view === 'general' ? standings.refetch : fixtureQuery.refetch,
    fixtureStats,
    comparableFormSample: fixtureStats?.comparableFormSample ?? false,
    viewStates: {
      general: generalState,
      home: stateFor('home'),
      away: stateFor('away'),
      form: stateFor('form'),
    },
  } as const;
}
