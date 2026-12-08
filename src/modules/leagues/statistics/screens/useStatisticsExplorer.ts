import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  STATISTICS_CATALOG,
  metricMeasures,
  type StatisticsArea,
  type StatisticsMeasure,
} from '../services/statisticsCatalog';
import { fetchPlayerStatisticMatches } from '../services/statisticsContributions';
import {
  fetchStatisticsDataset,
  rankStatistics,
  type StatisticsDataset,
  type StatisticsRow,
} from '../services/statisticsDataset';

export function useStatisticsExplorer(leagueId: string, seasonId: string) {
  const [area, setArea] = useState<StatisticsArea>('teams');
  const [metricId, setMetricId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [measure, setMeasure] = useState<StatisticsMeasure>('total');
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  const [venue, setVenue] = useState('all');
  const [club, setClub] = useState('all');
  const [role, setRole] = useState('all');
  const [detail, setDetail] = useState<StatisticsRow | null>(null);
  const [visibleCount, setVisibleCount] = useState(30);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const scope = `${leagueId}:${seasonId}:${area}`;
  const [selectionScope, setSelectionScope] = useState(scope);
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const preferences = useRef<
    Record<
      string,
      {
        measure: StatisticsMeasure;
        direction: 'asc' | 'desc';
        venue: string;
        club: string;
        role: string;
      }
    >
  >({});
  const [applied, setApplied] = useState<{ scope: string; data: StatisticsDataset } | null>(null);
  const [pending, setPending] = useState<{ scope: string; data: StatisticsDataset } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(false);
  const [updatesCurrent, setUpdatesCurrent] = useState(false);
  const [teamOrigin, setTeamOrigin] = useState<{
    metricId: string;
    measure: StatisticsMeasure;
    direction: 'asc' | 'desc';
    detail: StatisticsRow;
  } | null>(null);
  const query = useQuery({
    queryKey: ['leagues', 'statistics-explorer', leagueId, seasonId, area],
    queryFn: ({ signal }) => fetchStatisticsDataset(area, leagueId, seasonId, signal),
    enabled: Boolean(leagueId && seasonId),
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  useEffect(() => {
    setUpdatesCurrent(false);
    setRefreshError(false);
  }, [scope]);
  useEffect(() => {
    setArea('teams');
    setMetricId(null);
    setDetail(null);
    setSearch('');
    setVenue('all');
    setClub('all');
    setRole('all');
    setTeamOrigin(null);
  }, [leagueId, seasonId]);
  const metric = STATISTICS_CATALOG.find((m) => m.id === metricId) ?? null;
  useEffect(() => {
    if (metric && selectionScope === scope)
      preferences.current[`${scope}:${metric.id}`] = { measure, direction, venue, club, role };
  }, [scope, selectionScope, metric, measure, direction, venue, club, role]);
  const dataset = applied?.scope === scope ? applied.data : query.data;
  const facts = dataset?.facts;
  const populationRows = useMemo(
    () =>
      metric
        ? rankStatistics(
            facts ?? [],
            metric,
            measure,
            direction,
            {
              venue: area === 'teams' ? venue : 'all',
              club,
              role,
            },
            dataset?.schedule,
            true,
            dataset?.matchFacts,
          )
        : [],
    [
      facts,
      metric,
      measure,
      direction,
      venue,
      club,
      role,
      area,
      dataset?.schedule,
      dataset?.matchFacts,
    ],
  );
  const rows = useMemo(
    () =>
      metric
        ? rankStatistics(
            facts ?? [],
            metric,
            measure,
            direction,
            { venue: area === 'teams' ? venue : 'all', club, role },
            dataset?.schedule,
            false,
            dataset?.matchFacts,
          )
        : [],
    [
      facts,
      metric,
      measure,
      direction,
      venue,
      club,
      role,
      area,
      dataset?.schedule,
      dataset?.matchFacts,
    ],
  );
  const missingMatches = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term || area !== 'players' || !metric) return [];
    const candidates = new Map(
      (facts ?? [])
        .filter(
          (f) =>
            (club === 'all' || f.clubId === club) && (role === 'all' || String(f.role) === role),
        )
        .map((f) => [f.id, f]),
    );
    return [...candidates.values()]
      .filter((f) => f.name.toLocaleLowerCase().includes(term) && !rows.some((r) => r.id === f.id))
      .map((f) => ({
        id: f.id,
        name: f.name,
        reason:
          metric.id === 'player_saves' && f.role !== 24
            ? 'role'
            : populationRows.some((r) => r.id === f.id && r.value === 0)
              ? 'zero'
              : 'missing',
      }));
  }, [search, area, metric, facts, club, role, rows, populationRows]);
  const detailQuery = useQuery({
    queryKey: [
      'leagues',
      'statistics-contributions',
      leagueId,
      seasonId,
      area,
      detail?.id ?? null,
      detail?.facts
        .map((f) => f.clubId)
        .sort()
        .join(','),
      dataset?.loadedAt,
    ],
    queryFn: ({ signal }) => {
      if (!detail) throw new Error('Dettaglio non disponibile');
      return fetchPlayerStatisticMatches(leagueId, seasonId, detail, signal);
    },
    enabled: area === 'players' && Boolean(detail),
    staleTime: Infinity,
    retry: false,
  });
  const matchingRows = useMemo(
    () =>
      rows.filter((row) =>
        row.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
      ),
    [rows, search],
  );
  const clubs = useMemo(
    () =>
      [...new Map((facts ?? []).map((f) => [f.clubId, f.clubName])).entries()]
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [facts],
  );
  const selectMetric = (id: string) => {
    const next = STATISTICS_CATALOG.find((m) => m.id === id);
    if (!next) return;
    setMetricId(id);
    const targetScope = `${leagueId}:${seasonId}:${next.area}`;
    setSelectionScope(targetScope);
    const saved = preferences.current[`${targetScope}:${next.id}`];
    setMeasure(saved?.measure ?? metricMeasures(next)[0] ?? 'total');
    setDirection(saved?.direction ?? next.direction);
    setVenue(saved?.venue ?? 'all');
    setClub(saved?.club ?? 'all');
    setRole(saved?.role ?? 'all');
    setSearch('');
    setVisibleCount(30);
    setDetail(null);
    setFiltersVisible(false);
  };
  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshError(false);
    const expectedScope = scope;
    try {
      const data = await fetchStatisticsDataset(area, leagueId, seasonId);
      if (scopeRef.current !== expectedScope) return;
      if (!dataset) setApplied({ scope, data });
      else if (
        JSON.stringify({
          facts: dataset.facts,
          matchFacts: dataset.matchFacts,
          schedule: dataset.schedule,
        }) ===
        JSON.stringify({ facts: data.facts, matchFacts: data.matchFacts, schedule: data.schedule })
      ) {
        setPending(null);
        setUpdatesCurrent(true);
      } else {
        setPending({ scope, data });
        setUpdatesCurrent(false);
      }
    } catch {
      if (scopeRef.current === expectedScope) setRefreshError(true);
    } finally {
      setRefreshing(false);
    }
  };
  return {
    area,
    setArea: (next: StatisticsArea) => {
      setArea(next);
      setMetricId(null);
      setSearch('');
      setClub('all');
      setRole('all');
      setVenue('all');
      setDetail(null);
      setTeamOrigin(null);
    },
    metric,
    selectMetric,
    back: () => {
      setMetricId(null);
      setDetail(null);
    },
    search,
    setSearch: (value: string) => {
      setSearch(value);
      setVisibleCount(30);
    },
    measure,
    setMeasure,
    direction,
    setDirection,
    venue,
    setVenue,
    club,
    setClub,
    role,
    setRole,
    detail,
    setDetail,
    filtersVisible,
    setFiltersVisible,
    clubs,
    rows,
    populationRows,
    missingMatches,
    detailFacts: area === 'teams' ? (detail?.facts ?? []) : (detailQuery.data ?? []),
    detailLoading: area === 'players' && Boolean(detail) && detailQuery.isPending,
    detailError: area === 'players' && Boolean(detail) && detailQuery.isError,
    retryDetail: detailQuery.refetch,
    matchingRows,
    visibleCount,
    loadMore: () => setVisibleCount((n) => n + 30),
    loading: query.isPending,
    refreshing,
    error: !dataset && query.isError,
    refreshError,
    updatesCurrent,
    teamOrigin,
    returnToTeam: () => {
      if (!teamOrigin) return;
      setArea('teams');
      setSelectionScope(`${leagueId}:${seasonId}:teams`);
      setMetricId(teamOrigin.metricId);
      setMeasure(teamOrigin.measure);
      setDirection(teamOrigin.direction);
      setDetail(teamOrigin.detail);
      setClub('all');
      setRole('all');
      setVenue('all');
      setTeamOrigin(null);
    },
    explorePlayers: (row: StatisticsRow) => {
      const equivalents: Record<string, string> = {
        team_goals_for: 'player_goals',
        team_shots: 'player_shots',
        team_shots_on_target: 'player_sot',
        team_tackles: 'player_tackles',
        team_interceptions: 'player_interceptions',
        team_saves: 'player_saves',
        team_fouls: 'player_fouls',
        team_fouls_drawn: 'player_fouls_drawn',
        team_yellows: 'player_yellows',
        team_reds: 'player_reds',
        team_passes: 'player_passes',
        team_accurate_passes: 'player_accurate_passes',
        team_xg: 'player_xg',
      };
      if (!metric || venue !== 'all' || !equivalents[metric.id]) return;
      setTeamOrigin({ metricId: metric.id, measure, direction, detail: row });
      setArea('players');
      selectMetric(equivalents[metric.id]!);
      setClub(row.id);
      setRole('all');
      setDetail(null);
    },
    canExplorePlayers:
      area === 'teams' &&
      venue === 'all' &&
      metric &&
      [
        'team_goals_for',
        'team_shots',
        'team_shots_on_target',
        'team_tackles',
        'team_interceptions',
        'team_saves',
        'team_fouls',
        'team_fouls_drawn',
        'team_yellows',
        'team_reds',
        'team_passes',
        'team_accurate_passes',
        'team_xg',
      ].includes(metric.id),
    updateAvailable: pending?.scope === scope,
    applyUpdate: () => {
      if (pending?.scope !== scope) return;
      setApplied(pending);
      setPending(null);
      setDetail(null);
    },
    refresh,
    loadedAt: dataset?.loadedAt ?? null,
  };
}
