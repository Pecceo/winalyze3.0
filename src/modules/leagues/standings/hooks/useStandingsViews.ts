// File: src/modules/leagues/standings/hooks/useStandingsViews.ts
// Descrizione: Hook viste classifica: Generale, Casa/Trasferta derivate dalle fixtures FT
//   e Forma derivata dal dato ufficiale, con ordinamento per colonna nella vista attiva.
// Responsabilità: Comporre useStandings + useSeasonFixtureStats in righe pronte per la tabella.
// Utilizzo: const v = useStandingsViews(leagueId, seasonId);

import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { track } from '@/src/core/analytics';

import { fetchSeasonFixtureStats, type SeasonSplitsMap } from '../services/fetchSeasonFixtureStats';
import { standingsKeys } from '../services/queryKeys';
import type { Standing } from '../services/schemas';
import { getFormSummary, type FormResult } from '../utils/formDots';
import { resolveStandingPosition } from '../utils/position';

import { useStandings } from './useStandings';

export type StandingsView = 'general' | 'home' | 'away' | 'form';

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
  | 'formPoints'
  | 'avgGoals'
  | 'over25'
  | 'btts';

export type StandingsViewRow = {
  teamId: string;
  name: string;
  logo: string | null;
  position: number;
  officialPosition: number;
  ruleTypeId: number | null;
  form: string | null;
  formResults: FormResult[];
  formPoints: number;
  played: number;
  won: number;
  draw: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  avgGoals: number;
  over25Pct: number;
  bttsPct: number;
};

const SCOPE = 'leagues.standings';

export function useSeasonFixtureStats(
  leagueId: string,
  seasonId?: string | number | null,
  enabled = true,
) {
  return useQuery<SeasonSplitsMap, Error>({
    queryKey: standingsKeys.fixtureStats(leagueId, seasonId),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchSeasonFixtureStats(leagueId, seasonId ?? null, signal),
    enabled: Boolean(leagueId) && seasonId !== null && seasonId !== undefined && enabled,
    staleTime: 20 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
}

function buildBaseRows(standings: Standing[], splits: SeasonSplitsMap): StandingsViewRow[] {
  return standings.map((item, index) => {
    const officialPosition = resolveStandingPosition(item, index);
    const split = splits[String(item.team_id)];
    const formSummary = getFormSummary(item.form ?? null);
    return {
      teamId: item.team_id,
      name: item.team?.name ?? '',
      logo: item.team?.logo ?? null,
      position: officialPosition,
      officialPosition,
      ruleTypeId: item.standing_rule_type_id ?? null,
      form: item.form ?? null,
      formResults: formSummary.results,
      formPoints: formSummary.points,
      played: item.played,
      won: item.won,
      draw: item.draw,
      lost: item.lost,
      goalsFor: item.goals_for,
      goalsAgainst: item.goals_against,
      goalDifference: item.goalDifference,
      points: item.points,
      avgGoals: split?.goals.avgTotalGoals ?? 0,
      over25Pct: split?.goals.over25Pct ?? 0,
      bttsPct: split?.goals.bttsPct ?? 0,
    };
  });
}

function buildVenueRows(
  base: StandingsViewRow[],
  splits: SeasonSplitsMap,
  venue: 'home' | 'away',
): StandingsViewRow[] {
  const rows = base.map((row) => {
    const split = splits[row.teamId]?.[venue];
    return {
      ...row,
      played: split?.played ?? 0,
      won: split?.won ?? 0,
      draw: split?.draw ?? 0,
      lost: split?.lost ?? 0,
      goalsFor: split?.goalsFor ?? 0,
      goalsAgainst: split?.goalsAgainst ?? 0,
      goalDifference: (split?.goalsFor ?? 0) - (split?.goalsAgainst ?? 0),
      points: split?.points ?? 0,
    };
  });
  rows.sort(
    (a, b) =>
      b.points - a.points ||
      b.goalDifference - a.goalDifference ||
      a.officialPosition - b.officialPosition,
  );
  return rows.map((row, index) => ({ ...row, position: index + 1 }));
}

function sortValue(row: StandingsViewRow, column: ViewSortColumn): number {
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
    case 'avgGoals':
      return row.avgGoals;
    case 'over25':
      return row.over25Pct;
    case 'btts':
      return row.bttsPct;
    default:
      return 0;
  }
}

export function useStandingsViews(leagueId: string, seasonId?: string | number | null) {
  const standings = useStandings(leagueId, seasonId);
  const splitsQ = useSeasonFixtureStats(leagueId, seasonId);
  const [view, setViewState] = useState<StandingsView>('general');
  const [sortColumn, setSortColumn] = useState<ViewSortColumn>('position');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const splits = useMemo(() => splitsQ.data ?? {}, [splitsQ.data]);

  const setView = useCallback((next: StandingsView) => {
    setViewState(next);
    setSortColumn(next === 'form' ? 'formPoints' : 'position');
    setSortDirection(next === 'form' ? 'desc' : 'asc');
    track('Leagues.Standings.View.Changed', { scope: SCOPE, view: next });
  }, []);

  const setSort = useCallback(
    (column: ViewSortColumn) => {
      if (sortColumn === column) {
        setSortDirection((dir) => (dir === 'asc' ? 'desc' : 'asc'));
        return;
      }
      setSortColumn(column);
      setSortDirection(column === 'position' ? 'asc' : 'desc');
    },
    [sortColumn],
  );

  const rows = useMemo<StandingsViewRow[]>(() => {
    const base = buildBaseRows(standings.data ?? [], splits);
    let viewRows: StandingsViewRow[];
    if (view === 'home' || view === 'away') {
      viewRows = buildVenueRows(base, splits, view);
    } else {
      viewRows = base;
    }

    const sorted = [...viewRows].sort((a, b) => {
      const av = sortValue(a, sortColumn);
      const bv = sortValue(b, sortColumn);
      if (av === bv) return a.officialPosition - b.officialPosition;
      return sortDirection === 'asc' ? av - bv : bv - av;
    });
    return sorted;
  }, [standings.data, splits, view, sortColumn, sortDirection]);

  // Le viste derivate hanno senso solo quando le splits sono arrivate.
  const splitsReady = Boolean(splitsQ.data && Object.keys(splitsQ.data).length > 0);

  return {
    rows,
    view,
    setView,
    sortColumn,
    sortDirection,
    setSort,
    splitsReady,
    isLoading: standings.isLoading,
    error: standings.error,
    refetch: standings.refetch,
    hasRules: rows.some((row) => row.ruleTypeId !== null),
  } as const;
}
