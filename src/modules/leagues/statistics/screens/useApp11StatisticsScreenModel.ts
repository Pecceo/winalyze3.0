import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import type { LeagueContextValue } from '@/app-lib/league/LeagueContext';
import { track } from '@/core/analytics';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';

import type {
  App11MetricDetail,
  App11MetricDetailMatch,
} from '../components/App11MetricDetailSheet';
import { ls, registerLeagueStatisticsI18n } from '../i18n/register';
import {
  APP11_METRIC_DEFINITIONS,
  applyApp11Availability,
  getApp11Catalog,
  type App11CatalogMetric,
} from '../services/app11Catalog';
import type { App11LeaderboardRow } from '../services/app11Leaderboard';
import {
  app11SessionReducer,
  getApp11MetricPreferences,
  getApp11RequestContextKey,
  getApp11SnapshotContextKey,
  initialApp11SessionState,
  type App11SessionScope,
  type App11SessionState,
  type App11SnapshotView,
} from '../services/app11Session';
import { fetchApp11SnapshotLocator } from '../services/app11SnapshotLocatorAdapter';
import {
  resolveApp11SnapshotLocator,
  type App11SnapshotDescriptor,
} from '../services/app11SnapshotResolver';
import { fetchApp11TeamGoalMatches } from '../services/app11TeamGoalMatchesAdapter';
import type { App11TeamGoalMatch } from '../services/app11TeamGoalMatchesAdapter';
import { fetchApp11TeamGoals } from '../services/app11TeamGoalsAdapter';

type CatalogState = {
  status: 'loading' | 'ready' | 'error';
  snapshot: App11SnapshotDescriptor | null;
  error: string | null;
};

type DetailQuery = {
  snapshot: App11SnapshotDescriptor;
  metricId: 'team_goals_for' | 'team_goals_against';
  venue: 'all' | 'home' | 'away';
  teamId: string;
};

type DetailPage = {
  hasMore: boolean;
  nextOffset: number | null;
};

function scopeFromInputs(leagueId: string, seasonId: string | number | null): App11SessionScope {
  const season = seasonId === null || seasonId === undefined ? null : String(seasonId).trim();
  return { leagueId: leagueId.trim(), seasonId: season || null };
}

function parseDatabaseId(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function createSnapshotView(
  descriptor: App11SnapshotDescriptor,
  session: App11SessionState,
  result: Extract<Awaited<ReturnType<typeof fetchApp11TeamGoals>>, { status: 'available' }>,
): App11SnapshotView | null {
  const contextKey = getApp11SnapshotContextKey(session);
  if (!contextKey) return null;

  return {
    ...descriptor,
    contextKey,
    capturedAt: null,
    availability: result.availability,
    comparable: result.comparable,
    availabilityReason: result.availabilityReason,
    coverageLabel: ls(
      'app11.leaderboard.coverage',
      'Partite verificate: {{completed}} di {{scheduled}}',
      {
        completed: result.schedule.completedEligibleFixtures,
        scheduled: result.schedule.scheduledEligibleFixtures,
      },
    ),
    populationSummary: ls(
      'app11.leaderboard.populationSummary',
      '{{classified}} su {{population}} squadre classificate · {{insufficient}} sotto soglia · {{unavailable}} senza dati',
      {
        classified: result.counts.classified,
        population: result.counts.population,
        insufficient: result.counts.insufficientSample,
        unavailable: result.counts.unavailable,
      },
    ),
    allValuesZero: result.rows.length > 0 && result.rows.every((row) => row.value === 0),
    rows: result.rows,
    podium: result.podium,
    nextCursor: null,
    consumedCursors: [],
  };
}

function formatValue(value: number, measure: 'total' | 'per_match'): string {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: measure === 'total' ? 0 : 2,
    minimumFractionDigits: measure === 'total' ? 0 : 2,
  }).format(value);
}

function makeBaseDetail(
  row: App11LeaderboardRow,
  metricId: 'team_goals_for' | 'team_goals_against',
  measure: 'total' | 'per_match',
): App11MetricDetail {
  const goalLabel =
    metricId === 'team_goals_for'
      ? ls('app11.metrics.teamGoalsFor.title', 'Gol fatti')
      : ls('app11.metrics.teamGoalsAgainst.title', 'Gol subiti');
  const sampleCount = row.evidence?.sampleCount ?? 0;
  const expectedSampleCount = row.evidence?.expectedSampleCount ?? 0;
  const numerator = row.evidence?.numerator ?? 0;
  return {
    metricId,
    participantId: row.id,
    participantLabel: row.label,
    profileRouteAvailable: true,
    metricTitle: goalLabel,
    measureLabel:
      measure === 'total'
        ? ls('app11.measure.total', 'Totale')
        : ls('app11.measure.perMatch', 'Media per partita'),
    valueLabel: formatValue(row.value, measure),
    secondaryValueLabel:
      measure === 'total'
        ? ls('app11.detail.matchesObserved', '{{count}} partite osservate', { count: sampleCount })
        : ls('app11.detail.averageBreakdown', '{{goals}} gol in {{count}} partite', {
            goals: numerator,
            count: sampleCount,
          }),
    rank: row.rank,
    sampleClass: row.sampleClass,
    sampleLabel:
      row.sampleClass === 'classified'
        ? ls('app11.leaderboard.classified', 'Classificata')
        : (row.sampleLabel ?? null),
    coverageLabel: ls(
      'app11.detail.coverage',
      'Campione: {{observed}} su {{expected}} partite previste',
      {
        observed: sampleCount,
        expected: expectedSampleCount,
      },
    ),
    formulaLabel:
      measure === 'total'
        ? ls('app11.detail.totalFormula', 'Somma dei gol nelle partite concluse e verificate.')
        : ls(
            'app11.detail.averageFormula',
            'Gol nelle partite verificate divisi per le partite giocate. La media entra in classifica solo dopo aver raggiunto il campione minimo previsto.',
          ),
    benchmarkLabel: null,
    matches: [],
  };
}

function toDetailMatches(items: readonly App11TeamGoalMatch[]): App11MetricDetailMatch[] {
  return items.map((item) => ({
    id: item.fixtureId,
    fixtureId: item.fixtureId,
    navigationAllowed: true,
    matchLabel: item.matchAt
      ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(item.matchAt))
      : ls('app11.detail.unknownDate', 'Data non disponibile'),
    opponentLabel: item.opponentName,
    resultLabel: `${item.homeGoals}–${item.awayGoals}`,
    valueLabel: String(item.metricValue),
  }));
}

export function useApp11StatisticsScreenModel({
  league,
  leagueId,
  seasonId,
}: {
  league: LeagueContextValue | null;
  leagueId: string;
  seasonId: string | number | null;
}) {
  registerLeagueStatisticsI18n();
  const resolvedSeasonId = seasonId ?? league?.leagueData?.season ?? null;
  const scope = useMemo(
    () => scopeFromInputs(leagueId, resolvedSeasonId),
    [leagueId, resolvedSeasonId],
  );
  const [session, dispatch] = useReducer(
    app11SessionReducer,
    scope,
    (initialScope): App11SessionState => ({ ...initialApp11SessionState, scope: initialScope }),
  );
  const [catalog, setCatalog] = useState<CatalogState>({
    status: 'loading',
    snapshot: null,
    error: null,
  });
  const [catalogRetry, setCatalogRetry] = useState(0);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardSearch, setLeaderboardSearch] = useState('');
  const [updateCheckStatus, setUpdateCheckStatus] = useState<
    'idle' | 'checking' | 'updated' | 'current' | 'error'
  >('idle');
  const requestIdRef = useRef(0);
  const sessionRef = useRef(session);
  const scopeRef = useRef(scope);
  const initialRequestKeyRef = useRef<string | null>(null);
  const detailRequestTokenRef = useRef(0);
  const detailBusyRef = useRef(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [detail, setDetail] = useState<App11MetricDetail | null>(null);
  const [detailQuery, setDetailQuery] = useState<DetailQuery | null>(null);
  const [detailPage, setDetailPage] = useState<DetailPage | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(false);

  const dbLeagueId = parseDatabaseId(scope.leagueId);
  const dbSeasonId = parseDatabaseId(scope.seasonId);
  const hasDatabaseScope = dbLeagueId !== null && dbSeasonId !== null;
  const scopeMatchesSession =
    session.scope.leagueId === scope.leagueId && session.scope.seasonId === scope.seasonId;

  useEffect(() => {
    sessionRef.current = session;
    scopeRef.current = scope;
  }, [scope, session]);
  const seasonLabel =
    league?.seasonOptions?.find((option) => String(option.id) === scope.seasonId)?.name ??
    league?.leagueData?.currentSeasonName ??
    ls('app11.catalog.selectedSeason', 'Stagione selezionata');

  useEffect(() => {
    dispatch({ type: 'scopeChanged', scope });
    setUpdateCheckStatus('idle');
  }, [scope]);

  useEffect(() => {
    if (!hasDatabaseScope) {
      setCatalog({ status: 'error', snapshot: null, error: 'invalid_scope' });
      return;
    }
    let active = true;
    setCatalog({ status: 'loading', snapshot: null, error: null });
    void fetchApp11SnapshotLocator({
      leagueId: String(dbLeagueId),
      seasonId: String(dbSeasonId),
    })
      .then((response) => {
        if (!active) return;
        if (response.status === 'available') {
          setCatalog({ status: 'ready', snapshot: response.snapshot, error: null });
        } else if (response.status === 'not_found') {
          setCatalog({ status: 'ready', snapshot: null, error: null });
        } else {
          setCatalog({ status: 'error', snapshot: null, error: response.status });
        }
      })
      .catch(() => {
        if (active) setCatalog({ status: 'error', snapshot: null, error: 'locator_error' });
      });
    return () => {
      active = false;
    };
  }, [dbLeagueId, dbSeasonId, hasDatabaseScope, catalogRetry]);

  useEffect(() => {
    track('Leagues.Statistics.Opened', {
      leagueId,
      seasonId: scope.seasonId,
      mode: 'teams',
      contract: 'app11',
    });
  }, [leagueId, scope.seasonId]);

  const currentDescriptor = scopeMatchesSession ? (session.snapshot ?? catalog.snapshot) : null;
  const catalogMetrics = useMemo<App11CatalogMetric[]>(() => {
    if (!currentDescriptor) return getApp11Catalog(scopeMatchesSession ? session.area : 'teams');
    return applyApp11Availability(
      APP11_METRIC_DEFINITIONS,
      currentDescriptor.metricAvailability,
    ).filter((metric) => metric.area === (scopeMatchesSession ? session.area : 'teams'));
  }, [currentDescriptor, scopeMatchesSession, session.area]);
  const preferences = scopeMatchesSession ? getApp11MetricPreferences(session) : null;

  const closeDetail = useCallback(() => {
    detailRequestTokenRef.current += 1;
    detailBusyRef.current = false;
    setDetailVisible(false);
    setDetail(null);
    setDetailQuery(null);
    setDetailPage(null);
    setDetailLoading(false);
    setDetailError(false);
    dispatch({ type: 'detailClosed' });
  }, []);

  useEffect(() => {
    if (!scopeMatchesSession) closeDetail();
  }, [closeDetail, scopeMatchesSession]);

  const runRanking = useCallback(
    async (descriptor: App11SnapshotDescriptor, isSnapshotUpdate = false) => {
      const metricId = session.metricId;
      const currentPreferences = getApp11MetricPreferences(session);
      const requestContextKey = getApp11RequestContextKey(session);
      const snapshotContextKey = getApp11SnapshotContextKey(session);
      if (!metricId || !currentPreferences || !requestContextKey || !snapshotContextKey) return;
      const purpose = session.snapshot ? 'refresh' : 'initial';
      if (purpose === 'refresh' && !session.snapshot) return;
      const requestId = `app11-${++requestIdRef.current}`;
      const requestToken = session.nextRequestToken + 1;
      dispatch(
        purpose === 'initial'
          ? {
              type: 'requestStarted',
              id: requestId,
              contextKey: requestContextKey,
              purpose: 'initial',
            }
          : {
              type: 'requestStarted',
              id: requestId,
              contextKey: requestContextKey,
              purpose: 'refresh',
              snapshotId: session.snapshot!.id,
            },
      );

      if (metricId !== 'team_goals_for' && metricId !== 'team_goals_against') {
        dispatch({
          type: 'requestFailed',
          requestId,
          requestToken,
          contextKey: requestContextKey,
          error: 'metric_not_available_in_this_build',
        });
        return;
      }

      const measure = currentPreferences.measure === 'per_match' ? 'per_match' : 'total';
      const result = await fetchApp11TeamGoals(descriptor, {
        metricId,
        measure,
        direction: currentPreferences.direction,
        venue: currentPreferences.filters.venue,
      });
      if (result.status !== 'available') {
        dispatch({
          type: 'requestFailed',
          requestId,
          requestToken,
          contextKey: requestContextKey,
          error:
            result.status === 'error'
              ? result.code
              : result.status === 'unavailable'
                ? result.reason
                : 'backend_unavailable',
        });
        return;
      }
      const snapshotView = createSnapshotView(descriptor, session, result);
      if (!snapshotView) {
        dispatch({
          type: 'requestFailed',
          requestId,
          requestToken,
          contextKey: requestContextKey,
          error: 'invalid_snapshot_context',
        });
        return;
      }
      if (isSnapshotUpdate) {
        dispatch({
          type: 'snapshotUpdateApplied',
          requestId,
          requestToken,
          contextKey: requestContextKey,
          snapshot: snapshotView,
        });
        if (
          getApp11RequestContextKey(sessionRef.current) === requestContextKey &&
          sessionRef.current.updateAvailable?.id === descriptor.id
        ) {
          setCatalog({ status: 'ready', snapshot: descriptor, error: null });
        }
      } else {
        dispatch({
          type: 'snapshotApplied',
          requestId,
          requestToken,
          contextKey: requestContextKey,
          snapshot: snapshotView,
        });
      }
    },
    [session],
  );

  useEffect(() => {
    const contextKey = getApp11RequestContextKey(session);
    const requestKey = contextKey ? `${session.requestRevision}:${contextKey}` : null;
    if (
      !scopeMatchesSession ||
      !showLeaderboard ||
      !session.metricId ||
      !catalog.snapshot ||
      !requestKey ||
      session.snapshot ||
      session.pendingRequest ||
      session.requestStatus !== 'idle' ||
      initialRequestKeyRef.current === requestKey
    )
      return;
    initialRequestKeyRef.current = requestKey;
    void runRanking(catalog.snapshot);
  }, [catalog.snapshot, runRanking, scopeMatchesSession, session, showLeaderboard]);

  const onChangeArea = useCallback(
    (area: 'teams' | 'players') => {
      closeDetail();
      dispatch({ type: 'areaSelected', area });
      setShowLeaderboard(false);
      setLeaderboardSearch('');
      track('Leagues.Statistics.ViewMode.Changed', {
        leagueId,
        seasonId: scope.seasonId,
        mode: area,
      });
    },
    [closeDetail, leagueId, scope.seasonId],
  );

  const onSelectMetric = useCallback(
    (metric: App11CatalogMetric) => {
      if (metric.status !== 'ready' && metric.status !== 'partial') return;
      closeDetail();
      if (session.updateAvailable) {
        setCatalog({ status: 'ready', snapshot: session.updateAvailable, error: null });
      }
      dispatch({ type: 'metricSelected', metricId: metric.id });
      setLeaderboardSearch('');
      setShowLeaderboard(true);
      track('Leagues.Statistics.Category.Changed', {
        leagueId,
        seasonId: scope.seasonId,
        mode: metric.area,
        field: metric.id,
      });
    },
    [closeDetail, leagueId, scope.seasonId, session.updateAvailable],
  );

  const onBackToCatalog = useCallback(() => setShowLeaderboard(false), []);
  const onMeasureChange = useCallback(
    (measure: 'total' | 'per_match') => {
      closeDetail();
      dispatch({ type: 'preferencesChanged', changes: { measure } });
    },
    [closeDetail],
  );
  const onDirectionChange = useCallback(
    (direction: 'asc' | 'desc') => {
      closeDetail();
      dispatch({ type: 'preferencesChanged', changes: { direction } });
    },
    [closeDetail],
  );
  const onVenueChange = useCallback(
    (venue: 'all' | 'home' | 'away') => {
      closeDetail();
      dispatch({ type: 'filtersChanged', changes: { venue } });
    },
    [closeDetail],
  );
  const onFiltersExpandedChange = useCallback((expanded: boolean) => {
    dispatch({ type: 'filtersExpanded', expanded });
  }, []);
  const onRetryCatalog = useCallback(() => setCatalogRetry((value) => value + 1), []);

  const onCheckForUpdates = useCallback(async () => {
    if (!hasDatabaseScope) {
      setUpdateCheckStatus('error');
      return;
    }
    setUpdateCheckStatus('checking');
    const expectedScope = { leagueId: String(dbLeagueId), seasonId: String(dbSeasonId) };
    try {
      const response = await fetchApp11SnapshotLocator(expectedScope);
      if (
        scopeRef.current.leagueId !== expectedScope.leagueId ||
        scopeRef.current.seasonId !== expectedScope.seasonId
      )
        return;
      const activeDescriptor = session.snapshot ?? catalog.snapshot;
      const resolution = resolveApp11SnapshotLocator(
        response,
        expectedScope,
        activeDescriptor,
        session.updateAvailable,
      );
      if (resolution.kind === 'available') {
        setCatalog({ status: 'ready', snapshot: resolution.snapshot, error: null });
        setUpdateCheckStatus('updated');
        return;
      }
      if (resolution.kind === 'update_available') {
        if (session.snapshot) {
          dispatch({ type: 'snapshotUpdateAvailable', snapshot: resolution.next });
        } else {
          setCatalog({ status: 'ready', snapshot: resolution.next, error: null });
        }
        setUpdateCheckStatus('updated');
        return;
      }
      if (resolution.kind === 'unchanged') {
        dispatch({ type: 'snapshotUpdateAvailable', snapshot: null });
        setCatalog({ status: 'ready', snapshot: resolution.current, error: null });
        setUpdateCheckStatus('current');
        return;
      }
      if (resolution.kind === 'not_found') {
        setUpdateCheckStatus('current');
        return;
      }
      setUpdateCheckStatus('error');
    } catch {
      if (
        scopeRef.current.leagueId === expectedScope.leagueId &&
        scopeRef.current.seasonId === expectedScope.seasonId
      )
        setUpdateCheckStatus('error');
    }
  }, [
    catalog.snapshot,
    dbLeagueId,
    dbSeasonId,
    hasDatabaseScope,
    session.snapshot,
    session.updateAvailable,
  ]);

  const onApplyAvailableUpdate = useCallback(() => {
    if (!session.updateAvailable) return;
    if (!session.snapshot || !session.metricId) {
      setCatalog({ status: 'ready', snapshot: session.updateAvailable, error: null });
      dispatch({ type: 'snapshotUpdateAvailable', snapshot: null });
      return;
    }
    closeDetail();
    setUpdateCheckStatus('idle');
    void runRanking(session.updateAvailable, true);
  }, [closeDetail, runRanking, session.metricId, session.snapshot, session.updateAvailable]);

  const onRetryRanking = useCallback(() => {
    const descriptor = session.snapshot ?? catalog.snapshot;
    if (!descriptor) {
      setCatalogRetry((value) => value + 1);
      return;
    }
    initialRequestKeyRef.current = null;
    void runRanking(descriptor);
  }, [catalog.snapshot, runRanking, session.snapshot]);

  const loadDetailPage = useCallback(
    async (
      query: DetailQuery,
      baseDetail: App11MetricDetail,
      offset: number,
      append: boolean,
      requestToken: number,
    ) => {
      if (detailBusyRef.current && offset > 0) return;
      detailBusyRef.current = true;
      setDetailLoading(true);
      setDetailError(false);
      try {
        const result = await fetchApp11TeamGoalMatches(query.snapshot, {
          metricId: query.metricId,
          venue: query.venue,
          teamId: query.teamId,
          offset,
          pageSize: 10,
        });
        if (requestToken !== detailRequestTokenRef.current) return;
        if (result.status !== 'available') {
          setDetailError(true);
          return;
        }
        const newMatches = toDetailMatches(result.items);
        setDetail((current) => {
          const existing = append ? (current?.matches ?? []) : [];
          const seen = new Set(existing.map((match) => match.id));
          const matches = [...existing, ...newMatches.filter((match) => !seen.has(match.id))];
          return { ...(current ?? baseDetail), matches };
        });
        setDetailPage({ hasMore: result.hasMore, nextOffset: result.nextOffset });
      } catch {
        if (requestToken === detailRequestTokenRef.current) setDetailError(true);
      } finally {
        if (requestToken === detailRequestTokenRef.current) {
          setDetailLoading(false);
          detailBusyRef.current = false;
        }
      }
    },
    [],
  );

  const onOpenDetail = useCallback(
    (row: App11LeaderboardRow) => {
      if (
        !session.snapshot ||
        (session.metricId !== 'team_goals_for' && session.metricId !== 'team_goals_against') ||
        !preferences
      )
        return;
      const requestContextKey = getApp11RequestContextKey(session);
      if (!requestContextKey) return;
      const query: DetailQuery = {
        snapshot: session.snapshot,
        metricId: session.metricId,
        venue: preferences.filters.venue,
        teamId: row.id,
      };
      const measure = preferences.measure === 'per_match' ? 'per_match' : 'total';
      const nextDetail = makeBaseDetail(row, query.metricId, measure);
      detailRequestTokenRef.current += 1;
      dispatch({
        type: 'detailOpened',
        participantId: row.id,
        snapshotId: session.snapshot.id,
        contextKey: requestContextKey,
      });
      setDetailQuery(query);
      setDetailPage(null);
      setDetail(nextDetail);
      setDetailVisible(true);
      setDetailError(false);
      setDetailLoading(true);
      void loadDetailPage(query, nextDetail, 0, false, detailRequestTokenRef.current);
    },
    [loadDetailPage, preferences, session],
  );

  const onRetryDetail = useCallback(() => {
    if (!detailQuery || !detail) return;
    void loadDetailPage(detailQuery, detail, 0, false, detailRequestTokenRef.current);
  }, [detail, detailQuery, loadDetailPage]);
  const onLoadMoreDetail = useCallback(() => {
    if (!detailQuery || !detail || !detailPage?.hasMore || detailPage.nextOffset === null) return;
    void loadDetailPage(
      detailQuery,
      detail,
      detailPage.nextOffset,
      true,
      detailRequestTokenRef.current,
    );
  }, [detail, detailPage, detailQuery, loadDetailPage]);

  const onProfilePress = useCallback(
    (teamId: string) => {
      track('Leagues.Statistics.Navigate.Team', {
        id: teamId,
        leagueId,
        seasonId: scope.seasonId,
        mode: 'teams',
      });
      closeDetail();
      router.push(`/team/${teamId}`);
    },
    [closeDetail, leagueId, scope.seasonId],
  );
  const onMatchPress = useCallback((fixtureId: string) => {
    router.push(matchEntryHref(fixtureId, { status: 'FT' }));
  }, []);

  const onSearchChange = useCallback((value: string) => setLeaderboardSearch(value), []);
  const sourceRows = scopeMatchesSession ? (session.snapshot?.rows ?? []) : [];
  const filteredRows = useMemo(() => {
    const query = leaderboardSearch.trim().toLocaleLowerCase();
    return query
      ? sourceRows.filter((row) => row.label.toLocaleLowerCase().includes(query))
      : sourceRows;
  }, [leaderboardSearch, sourceRows]);
  const filteredPodium = useMemo(() => {
    const query = leaderboardSearch.trim().toLocaleLowerCase();
    const groups = scopeMatchesSession ? (session.snapshot?.podium ?? []) : [];
    return query
      ? groups
          .map((group) => ({
            ...group,
            participants: group.participants.filter((row) =>
              row.label.toLocaleLowerCase().includes(query),
            ),
          }))
          .filter((group) => group.participants.length > 0)
      : groups;
  }, [leaderboardSearch, scopeMatchesSession, session.snapshot?.podium]);
  const barScale = useMemo(() => {
    if (sourceRows.length === 0) return null;
    return {
      minimum: Math.min(...sourceRows.map((row) => row.value)),
      maximum: Math.max(...sourceRows.map((row) => row.value)),
      direction: preferences?.direction ?? 'desc',
    } as const;
  }, [preferences?.direction, sourceRows]);

  const detailExploreAvailability = scopeMatchesSession
    ? session.snapshot?.metricAvailability.player_goals
    : null;

  return {
    area: scopeMatchesSession ? session.area : 'teams',
    catalogLoadState: scopeMatchesSession ? catalog.status : 'loading',
    catalogMetrics,
    catalogRetry: onRetryCatalog,
    catalogSearch: session.catalogSearch,
    currentMetric:
      scopeMatchesSession && session.metricId
        ? (APP11_METRIC_DEFINITIONS.find((metric) => metric.id === session.metricId) ?? null)
        : null,
    detail: scopeMatchesSession ? detail : null,
    detailError: scopeMatchesSession && detailError,
    detailExploreAvailability: detailExploreAvailability ?? {
      status: 'uncertified' as const,
      certification: 'uncertified' as const,
      reason: null,
    },
    detailLoading: scopeMatchesSession && detailLoading,
    detailVisible: scopeMatchesSession && detailVisible,
    hasDetailMore: scopeMatchesSession && (detailPage?.hasMore ?? false),
    leaderboardAvailability: ((scopeMatchesSession ? session.snapshot?.availability : null) ??
      'unavailable') as 'ready' | 'partial' | 'unavailable',
    leaderboardAvailabilityReason: scopeMatchesSession
      ? (session.snapshot?.availabilityReason ?? null)
      : null,
    leaderboardComparable: scopeMatchesSession ? (session.snapshot?.comparable ?? false) : false,
    leaderboardLoading: !scopeMatchesSession || session.requestStatus === 'loading',
    leaderboardError: scopeMatchesSession && session.requestStatus === 'error',
    leaderboardRows: filteredRows,
    leaderboardPodium: filteredPodium,
    leaderboardSearch: scopeMatchesSession ? leaderboardSearch : '',
    barScale,
    allValuesZero: scopeMatchesSession ? (session.snapshot?.allValuesZero ?? false) : false,
    coverageLabel: scopeMatchesSession ? (session.snapshot?.coverageLabel ?? null) : null,
    populationSummary: scopeMatchesSession ? (session.snapshot?.populationSummary ?? null) : null,
    measure: preferences?.measure === 'per_match' ? 'per_match' : 'total',
    direction: preferences?.direction ?? 'desc',
    venue: preferences?.filters.venue ?? 'all',
    filtersExpanded: scopeMatchesSession && session.filtersExpanded,
    updateAvailable: scopeMatchesSession ? session.updateAvailable : null,
    updateCheckStatus,
    showLeaderboard: scopeMatchesSession && showLeaderboard,
    seasonLabel,
    onChangeArea,
    onSelectMetric,
    onBackToCatalog,
    onChangeCatalogSearch: (value: string) => dispatch({ type: 'catalogSearchChanged', value }),
    onMeasureChange,
    onDirectionChange,
    onVenueChange,
    onFiltersExpandedChange,
    onSearchChange,
    onCheckForUpdates,
    onApplyAvailableUpdate,
    onRetryRanking,
    onOpenDetail,
    onDismissDetail: closeDetail,
    onRetryDetail,
    onLoadMoreDetail,
    onProfilePress,
    onMatchPress,
  };
}
