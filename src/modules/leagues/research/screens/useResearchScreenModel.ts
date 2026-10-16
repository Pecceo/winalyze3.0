import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { track } from '@/core/analytics';
import {
  buildPlayerCompetitionScopeCacheKey,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';

import { useResearchPlayers } from '../hooks/useResearchPlayers';
import { lr, registerResearchI18n } from '../i18n/register';
import type { ResearchFilters, ResearchMatch, ResearchPlayer } from '../types';
import { getCategoryMeta } from '../utils/categoryMeta';
import { maxPressureScore } from '../utils/pressure';

import { useResearchScreenStyles } from './ResearchScreen.styles';

export const CATEGORIES = [
  { id: 'inceppato', labelKey: 'categories.inceppato', fallback: 'Inceppato' },
  { id: 'graziato', labelKey: 'categories.graziato', fallback: 'Graziato' },
  { id: 'spento', labelKey: 'categories.spento', fallback: 'Spento' },
  { id: 'impreciso', labelKey: 'categories.impreciso', fallback: 'Impreciso' },
  { id: 'morbido', labelKey: 'categories.morbido', fallback: 'Morbido' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];
export type CategoryOption = (typeof CATEGORIES)[number];

export const POSITION_OPTIONS = [
  { id: 'defender', labelKey: 'position.defender', fallback: 'D' },
  { id: 'midfielder', labelKey: 'position.midfielder', fallback: 'C' },
  { id: 'attacker', labelKey: 'position.attacker', fallback: 'A' },
] as const;

export type PositionId = (typeof POSITION_OPTIONS)[number]['id'];

type FilterDef = {
  key: string;
  labelKey: string;
  fallback: string;
  options: number[];
  unitKey?: string;
  unitFallback?: string;
};

const POSITION_TYPE_ID: Record<PositionId, number> = { defender: 25, midfielder: 26, attacker: 27 };
const MATCHES_RANGE = Array.from({ length: 10 }, (_, index) => index + 1);
const AVG_OPTIONS = [1, 2, 3];

export const FILTERS_BY_CATEGORY: Record<CategoryId, FilterDef[]> = {
  inceppato: [
    {
      key: 'minMatches',
      labelKey: 'filters.minMatches',
      fallback: 'Minimo partite giocate',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceGoal',
      labelKey: 'filters.matchesSinceGoal',
      fallback: 'Partite senza Gol',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'avgCategory',
      labelKey: 'filters.avgShotsOnTarget',
      fallback: 'Media tiri in porta',
      options: AVG_OPTIONS,
    },
  ],
  graziato: [
    {
      key: 'minMatches',
      labelKey: 'filters.minMatches',
      fallback: 'Minimo partite giocate',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceCard',
      labelKey: 'filters.matchesSinceCard',
      fallback: 'Partite senza Cartellino',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'avgCategory',
      labelKey: 'filters.avgFoulsCommitted',
      fallback: 'Media falli commessi',
      options: AVG_OPTIONS,
    },
  ],
  spento: [
    {
      key: 'minMatches',
      labelKey: 'filters.minMatches',
      fallback: 'Minimo partite giocate',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceShot',
      labelKey: 'filters.matchesSinceShot',
      fallback: 'Partite senza Tiro',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'avgCategory',
      labelKey: 'filters.avgShotsTotal',
      fallback: 'Media tiri',
      options: AVG_OPTIONS,
    },
  ],
  impreciso: [
    {
      key: 'minMatches',
      labelKey: 'filters.minMatches',
      fallback: 'Minimo partite giocate',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceShotOnTarget',
      labelKey: 'filters.matchesSinceShotOnTarget',
      fallback: 'Partite senza Tiro in porta',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'avgCategory',
      labelKey: 'filters.avgShotsOnTarget',
      fallback: 'Media tiri in porta',
      options: AVG_OPTIONS,
    },
  ],
  morbido: [
    {
      key: 'minMatches',
      labelKey: 'filters.minMatches',
      fallback: 'Minimo partite giocate',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceTackle',
      labelKey: 'filters.matchesSinceTackle',
      fallback: 'Partite senza Tackle',
      options: MATCHES_RANGE,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'avgCategory',
      labelKey: 'filters.avgTackles',
      fallback: 'Media tackle',
      options: AVG_OPTIONS,
    },
  ],
};

const INITIAL_FILTERS: Record<CategoryId, Record<string, number>> = {
  inceppato: { minMatches: 1, matchesSinceGoal: 1, avgCategory: 1 },
  graziato: { minMatches: 1, matchesSinceCard: 1, avgCategory: 1 },
  spento: { minMatches: 1, matchesSinceShot: 1, avgCategory: 1 },
  impreciso: { minMatches: 1, matchesSinceShotOnTarget: 1, avgCategory: 1 },
  morbido: { minMatches: 1, matchesSinceTackle: 1, avgCategory: 1 },
};

const NO_EVENT_FILTER_KEY: Record<CategoryId, string> = {
  inceppato: 'matchesSinceGoal',
  graziato: 'matchesSinceCard',
  spento: 'matchesSinceShot',
  impreciso: 'matchesSinceShotOnTarget',
  morbido: 'matchesSinceTackle',
};

const DESCRIPTION_BY_CATEGORY: Record<CategoryId, { key: string; fallback: string }> = {
  inceppato: {
    key: 'descriptionInceppato',
    fallback: 'Seleziona i filtri per trovare i giocatori che non segnano da molto tempo.',
  },
  graziato: {
    key: 'descriptionGraziato',
    fallback:
      'Seleziona i filtri per trovare i giocatori che non prendono un cartellino da molto tempo.',
  },
  spento: {
    key: 'descriptionSpento',
    fallback: 'Seleziona i filtri per trovare i giocatori che non tirano da molto tempo.',
  },
  impreciso: {
    key: 'descriptionImpreciso',
    fallback: 'Seleziona i filtri per trovare i giocatori che non tirano in porta da molto tempo.',
  },
  morbido: {
    key: 'descriptionMorbido',
    fallback: 'Seleziona i filtri per trovare i giocatori che non fanno tackle da molto tempo.',
  },
};

function buildCompetitionScope(
  leagueId: string,
  seasonId?: number | null,
): PlayerCompetitionScope | undefined {
  const numericLeagueId = Number(leagueId);
  const numericSeasonId = Number(seasonId ?? NaN);
  if (!Number.isFinite(numericLeagueId)) return undefined;
  const pair = {
    leagueId: numericLeagueId,
    ...(Number.isFinite(numericSeasonId) ? { seasonId: numericSeasonId } : {}),
  };
  return {
    mode: 'single',
    pairs: [pair],
    cacheKey: buildPlayerCompetitionScopeCacheKey('single', [pair]),
  };
}

export function useResearchScreenModel({
  leagueId,
  seasonId,
}: {
  leagueId: string;
  seasonId?: number | null;
}) {
  registerResearchI18n();
  const styles = useResearchScreenStyles();
  const [categoryId, setCategoryId] = useState<CategoryId>('inceppato');
  const [positionId, setPositionId] = useState<PositionId | null>(null);
  const [filtersByCategory, setFiltersByCategory] = useState(INITIAL_FILTERS);
  const [liveValuesByCategory, setLiveValuesByCategory] = useState(INITIAL_FILTERS);
  const [searchSnapshot, setSearchSnapshot] = useState<ResearchFilters | null>(null);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const [lastMatchActions, setLastMatchActions] = useState<{
    player: ResearchPlayer;
    match: ResearchMatch;
  } | null>(null);
  const [matchStatsRequest, setMatchStatsRequest] = useState<{
    player: ResearchPlayer;
    match: ResearchMatch;
  } | null>(null);
  const [seasonStatsPlayer, setSeasonStatsPlayer] = useState<ResearchPlayer | null>(null);
  const scopeKey = `${leagueId}:${seasonId ?? ''}`;
  const [stateScopeKey, setStateScopeKey] = useState(scopeKey);
  if (stateScopeKey !== scopeKey) {
    setStateScopeKey(scopeKey);
    setSearchSnapshot(null);
    setLastMatchActions(null);
    setMatchStatsRequest(null);
    setSeasonStatsPlayer(null);
  }
  const searchQuery = useResearchPlayers(searchSnapshot);
  const activeFilters = filtersByCategory[categoryId];
  const activeLiveValues = liveValuesByCategory[categoryId];
  const results = useMemo(() => searchQuery.data ?? [], [searchQuery.data]);

  useEffect(() => {
    track('Leagues.Research.Opened', { leagueId, seasonId: seasonId ?? null });
  }, [leagueId, seasonId]);

  const clearSearch = useCallback(() => setSearchSnapshot(null), []);
  const onSelectPosition = useCallback(
    (nextId: PositionId) => {
      setPositionId(nextId);
      clearSearch();
    },
    [clearSearch],
  );
  const onChangeFilter = useCallback(
    (key: string, value: number) => {
      setFiltersByCategory((previous) => ({
        ...previous,
        [categoryId]: { ...previous[categoryId], [key]: value },
      }));
      setLiveValuesByCategory((previous) => ({
        ...previous,
        [categoryId]: { ...previous[categoryId], [key]: value },
      }));
      clearSearch();
    },
    [categoryId, clearSearch],
  );
  const onLiveValueChange = useCallback(
    (key: string, value: number) => {
      setLiveValuesByCategory((previous) => ({
        ...previous,
        [categoryId]: { ...previous[categoryId], [key]: value },
      }));
    },
    [categoryId],
  );
  const onSelectCategory = useCallback(
    (nextId: CategoryId) => {
      if (nextId !== categoryId) {
        setCategoryId(nextId);
        clearSearch();
      }
    },
    [categoryId, clearSearch],
  );
  const onSearch = useCallback(() => {
    if (!positionId) return;
    const noEventKey = NO_EVENT_FILTER_KEY[categoryId];
    setSearchSnapshot({
      leagueId,
      seasonId: seasonId ?? null,
      category: categoryId,
      positionTypeId: POSITION_TYPE_ID[positionId],
      minMatches: activeFilters.minMatches ?? 1,
      minNoEventMatches: activeFilters[noEventKey] ?? 1,
      avgThreshold: activeFilters.avgCategory ?? 1,
    });
  }, [activeFilters, categoryId, leagueId, positionId, seasonId]);
  const navigateToMatch = useCallback((match: ResearchMatch, source: 'last' | 'next') => {
    track('Leagues.Research.Navigate.Match', { fixtureId: match.id, source });
    router.push(matchEntryHref(match.id, { status: source === 'last' ? 'FT' : 'NS' }));
  }, []);
  const openLastMatchPage = useCallback(() => {
    if (!lastMatchActions) return;
    setLastMatchActions(null);
    navigateToMatch(lastMatchActions.match, 'last');
  }, [lastMatchActions, navigateToMatch]);
  const openLastMatchStats = useCallback(() => {
    if (!lastMatchActions) return;
    setMatchStatsRequest(lastMatchActions);
    setLastMatchActions(null);
    track('Leagues.Research.Open.MatchStats', {
      fixtureId: lastMatchActions.match.id,
      playerId: lastMatchActions.player.id,
    });
  }, [lastMatchActions]);
  const onOpenSeasonStats = useCallback((player: ResearchPlayer) => {
    setSeasonStatsPlayer(player);
    track('Leagues.Research.Open.SeasonStats', { playerId: player.id });
  }, []);
  const meta = getCategoryMeta(categoryId);

  return {
    activeFilters,
    activeLiveValues,
    canSearch: Boolean(positionId),
    categoryId,
    descriptionText: lr(
      DESCRIPTION_BY_CATEGORY[categoryId].key,
      DESCRIPTION_BY_CATEGORY[categoryId].fallback,
    ),
    eventLabel: lr(meta.eventKey, meta.eventFallback),
    hasSearched: Boolean(searchSnapshot),
    isDraggingSlider,
    isError: Boolean(searchSnapshot && searchQuery.error),
    isLoading: Boolean(searchSnapshot && searchQuery.isLoading),
    lastMatchActions,
    matchesLabel: lr('units.matches', 'partite'),
    matchStatsRequest,
    maxScore: maxPressureScore(results),
    minutesLabel: lr('units.minutes', 'min'),
    onChangeFilter,
    onLiveValueChange,
    onOpenSeasonStats,
    onSearch,
    onSelectCategory,
    onSelectPosition,
    navigateToMatch,
    openLastMatchPage,
    openLastMatchStats,
    playerCompetitionScope: buildCompetitionScope(leagueId, seasonId),
    positionId,
    results,
    searchQuery,
    seasonStatsPlayer,
    setIsDraggingSlider,
    setLastMatchActions,
    setMatchStatsRequest,
    setSeasonStatsPlayer,
    styles,
    volumeLabel: lr(meta.volumeKey, meta.volumeFallback),
  };
}
