// File: src/modules/leagues/research/screens/ResearchScreen.tsx
// Descrizione: Schermata ricerca giocatori "in ritardo": pannello filtri (categoria, posizione,
//   slider) e risultati come card verticali con ritardo, volume medio, pressione e partite.
// Utilizzo: <ResearchScreen leagueId={...} seasonId={...} />

import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { track } from '@/core/analytics';
import { Text, useAppTheme } from '@/core/theme';
import {
  buildPlayerCompetitionScopeCacheKey,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';
import { matchDetailHref } from '@/shared/navigation/detailRoutes';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { FilterSlider } from '../components/FilterSlider';
import { LastMatchActionsModal } from '../components/LastMatchActionsModal';
import { ResearchPlayerMatchStatsModal } from '../components/ResearchPlayerMatchStatsModal';
import { ResearchResultCard } from '../components/ResearchResultCard';
import { ResearchSeasonStatsModal } from '../components/ResearchSeasonStatsModal';
import { useResearchPlayers } from '../hooks/useResearchPlayers';
import { lr, registerResearchI18n } from '../i18n/register';
import type { ResearchFilters, ResearchMatch, ResearchPlayer } from '../types';
import { getCategoryMeta } from '../utils/categoryMeta';
import { maxPressureScore, pressureScore, pressureTier } from '../utils/pressure';

const CATEGORIES = [
  { id: 'inceppato', labelKey: 'categories.inceppato', fallback: 'Inceppato' },
  { id: 'graziato', labelKey: 'categories.graziato', fallback: 'Graziato' },
  { id: 'spento', labelKey: 'categories.spento', fallback: 'Spento' },
  { id: 'impreciso', labelKey: 'categories.impreciso', fallback: 'Impreciso' },
  { id: 'morbido', labelKey: 'categories.morbido', fallback: 'Morbido' },
] as const;

type CategoryId = (typeof CATEGORIES)[number]['id'];

const POSITION_OPTIONS = [
  { id: 'defender', labelKey: 'position.defender', fallback: 'D' },
  { id: 'midfielder', labelKey: 'position.midfielder', fallback: 'C' },
  { id: 'attacker', labelKey: 'position.attacker', fallback: 'A' },
] as const;

type PositionId = (typeof POSITION_OPTIONS)[number]['id'];

type FilterDef = {
  key: string;
  labelKey: string;
  fallback: string;
  options: number[];
  unitKey?: string;
  unitFallback?: string;
};

const POSITION_TYPE_ID: Record<PositionId, number> = {
  defender: 25,
  midfielder: 26,
  attacker: 27,
};

const MATCHES_RANGE = Array.from({ length: 10 }, (_, i) => i + 1);
const MATCHES_PLAYED_OPTIONS = MATCHES_RANGE;
const MATCHES_SINCE_OPTIONS = MATCHES_RANGE;
const AVG_OPTIONS = [1, 2, 3];

const FILTERS_BY_CATEGORY: Record<CategoryId, FilterDef[]> = {
  inceppato: [
    {
      key: 'minMatches',
      labelKey: 'filters.minMatches',
      fallback: 'Minimo partite giocate',
      options: MATCHES_PLAYED_OPTIONS,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceGoal',
      labelKey: 'filters.matchesSinceGoal',
      fallback: 'Partite senza Gol',
      options: MATCHES_SINCE_OPTIONS,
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
      options: MATCHES_PLAYED_OPTIONS,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceCard',
      labelKey: 'filters.matchesSinceCard',
      fallback: 'Partite senza Cartellino',
      options: MATCHES_SINCE_OPTIONS,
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
      options: MATCHES_PLAYED_OPTIONS,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceShot',
      labelKey: 'filters.matchesSinceShot',
      fallback: 'Partite senza Tiro',
      options: MATCHES_SINCE_OPTIONS,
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
      options: MATCHES_PLAYED_OPTIONS,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceShotOnTarget',
      labelKey: 'filters.matchesSinceShotOnTarget',
      fallback: 'Partite senza Tiro in porta',
      options: MATCHES_SINCE_OPTIONS,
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
      options: MATCHES_PLAYED_OPTIONS,
      unitKey: 'units.matches',
      unitFallback: 'partite',
    },
    {
      key: 'matchesSinceTackle',
      labelKey: 'filters.matchesSinceTackle',
      fallback: 'Partite senza Tackle',
      options: MATCHES_SINCE_OPTIONS,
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

export type ResearchScreenProps = {
  leagueId: string;
  seasonId?: number | null;
};

export function ResearchScreen({ leagueId, seasonId }: ResearchScreenProps) {
  registerResearchI18n();
  const theme = useAppTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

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
  const previousScopeRef = useRef({ leagueId, seasonId });
  const searchQuery = useResearchPlayers(searchSnapshot);

  useEffect(() => {
    track('Leagues.Research.Opened', { leagueId, seasonId: seasonId ?? null });
  }, [leagueId, seasonId]);

  useEffect(() => {
    const previousScope = previousScopeRef.current;
    if (previousScope.leagueId !== leagueId || previousScope.seasonId !== seasonId) {
      setSearchSnapshot(null);
      setLastMatchActions(null);
      setMatchStatsRequest(null);
      setSeasonStatsPlayer(null);
    }
    previousScopeRef.current = { leagueId, seasonId };
  }, [leagueId, seasonId]);

  const clearSearch = useCallback(() => setSearchSnapshot(null), []);

  const activeFilters = filtersByCategory[categoryId];
  const activeLiveValues = liveValuesByCategory[categoryId];

  const onSelectPosition = (nextId: PositionId) => {
    setPositionId(nextId);
    clearSearch();
  };

  const onChangeFilter = (key: string, value: number) => {
    setFiltersByCategory((prev) => ({
      ...prev,
      [categoryId]: { ...prev[categoryId], [key]: value },
    }));
    setLiveValuesByCategory((prev) => ({
      ...prev,
      [categoryId]: { ...prev[categoryId], [key]: value },
    }));
    clearSearch();
  };

  const onLiveValueChange = useCallback(
    (key: string, value: number) => {
      setLiveValuesByCategory((prev) => ({
        ...prev,
        [categoryId]: { ...prev[categoryId], [key]: value },
      }));
    },
    [categoryId],
  );

  const onSelectCategory = (nextId: CategoryId) => {
    if (nextId === categoryId) return;
    setCategoryId(nextId);
    clearSearch();
  };

  const onSearch = () => {
    if (!positionId) return;
    const minMatches = activeFilters.minMatches ?? 1;
    const noEventKey = NO_EVENT_FILTER_KEY[categoryId];
    const minNoEventMatches = activeFilters[noEventKey] ?? 1;
    const avgThreshold = activeFilters.avgCategory ?? 1;
    setSearchSnapshot({
      leagueId,
      seasonId: seasonId ?? null,
      category: categoryId,
      positionTypeId: POSITION_TYPE_ID[positionId],
      minMatches,
      minNoEventMatches,
      avgThreshold,
    });
  };

  const results = searchQuery.data ?? [];
  const scopedLeagueId = Number(leagueId);
  const scopedSeasonId = Number(seasonId ?? NaN);
  const playerCompetitionScope: PlayerCompetitionScope | undefined = Number.isFinite(scopedLeagueId)
    ? {
        mode: 'single',
        pairs: [
          {
            leagueId: scopedLeagueId,
            ...(Number.isFinite(scopedSeasonId) ? { seasonId: scopedSeasonId } : {}),
          },
        ],
        cacheKey: buildPlayerCompetitionScopeCacheKey('single', [
          {
            leagueId: scopedLeagueId,
            ...(Number.isFinite(scopedSeasonId) ? { seasonId: scopedSeasonId } : {}),
          },
        ]),
      }
    : undefined;

  const hasSearched = !!searchSnapshot;
  const isLoading = hasSearched && searchQuery.isLoading;
  const isError = hasSearched && !!searchQuery.error;
  const canSearch = !!positionId;
  const descriptionText = lr(
    DESCRIPTION_BY_CATEGORY[categoryId].key,
    DESCRIPTION_BY_CATEGORY[categoryId].fallback,
  );

  const meta = getCategoryMeta(categoryId);
  const eventLabel = lr(meta.eventKey, meta.eventFallback);
  const volumeLabel = lr(meta.volumeKey, meta.volumeFallback);
  const minutesLabel = lr('units.minutes', 'min');
  const matchesLabel = lr('units.matches', 'partite');
  const maxScore = useMemo(() => maxPressureScore(results), [results]);

  const navigateToMatch = useCallback((match: ResearchMatch, source: 'last' | 'next') => {
    track('Leagues.Research.Navigate.Match', { fixtureId: match.id, source });
    router.push(matchDetailHref(match.id, { status: source === 'last' ? 'FT' : 'NS' }));
  }, []);

  const openLastMatchPage = () => {
    if (!lastMatchActions) return;
    const { match } = lastMatchActions;
    setLastMatchActions(null);
    navigateToMatch(match, 'last');
  };

  const openLastMatchStats = () => {
    if (!lastMatchActions) return;
    setMatchStatsRequest(lastMatchActions);
    setLastMatchActions(null);
    track('Leagues.Research.Open.MatchStats', {
      fixtureId: lastMatchActions.match.id,
      playerId: lastMatchActions.player.id,
    });
  };

  const onOpenSeasonStats = useCallback((player: ResearchPlayer) => {
    setSeasonStatsPlayer(player);
    track('Leagues.Research.Open.SeasonStats', { playerId: player.id });
  }, []);

  const renderCard = useCallback(
    ({ item }: { item: (typeof results)[number] }) => {
      const tier = pressureTier(pressureScore(item.delayMatches, item.categoryAverage), maxScore);
      return (
        <ResearchResultCard
          result={item}
          eventLabel={eventLabel}
          volumeLabel={volumeLabel}
          minutesLabel={minutesLabel}
          matchesLabel={matchesLabel}
          tier={tier}
          onOpenLastMatch={(player, match) => setLastMatchActions({ player, match })}
          onOpenNextMatch={(match) => navigateToMatch(match, 'next')}
          onOpenSeasonStats={onOpenSeasonStats}
        />
      );
    },
    [
      eventLabel,
      matchesLabel,
      maxScore,
      minutesLabel,
      navigateToMatch,
      onOpenSeasonStats,
      volumeLabel,
    ],
  );

  const header = (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.categoryContent}
      >
        {CATEGORIES.map((cat) => {
          const selected = cat.id === categoryId;
          const label = lr(cat.labelKey, cat.fallback);
          return (
            <Pressable
              key={cat.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={label}
              onPress={() => onSelectCategory(cat.id)}
              style={[styles.categoryTab, selected ? styles.categoryTabActive : null]}
              testID={`league.research.category.${cat.id}`}
            >
              <Text
                style={[styles.categoryLabel, selected ? styles.categoryLabelActive : null]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={styles.description}>{descriptionText}</Text>

      <View style={styles.card} testID="league.research.filters">
        <Text style={styles.filterLabel}>{lr('position.label', 'Posizione')}</Text>
        <View style={styles.positionRow}>
          {POSITION_OPTIONS.map((pos) => {
            const selected = pos.id === positionId;
            return (
              <Pressable
                key={pos.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onSelectPosition(pos.id)}
                style={[styles.positionBtn, selected ? styles.positionBtnActive : null]}
                testID={`league.research.position.${pos.id}`}
              >
                <Text style={[styles.positionText, selected ? styles.positionTextActive : null]}>
                  {lr(pos.labelKey, pos.fallback)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {FILTERS_BY_CATEGORY[categoryId].map((filter) => {
          const value = activeFilters[filter.key] ?? filter.options[0] ?? 0;
          const liveValue = activeLiveValues?.[filter.key] ?? value;
          const min = filter.options[0] ?? 0;
          const max = filter.options[filter.options.length - 1] ?? min;
          const unit = filter.unitKey ? lr(filter.unitKey, filter.unitFallback) : undefined;
          const valueLabel = unit ? `${liveValue} ${unit}` : `${liveValue}`;
          return (
            <View key={filter.key} style={styles.filterBlock}>
              <View style={styles.filterHeader}>
                <Text style={styles.filterLabel}>{lr(filter.labelKey, filter.fallback)}</Text>
                <Text style={styles.filterValue}>{valueLabel}</Text>
              </View>
              <FilterSlider
                min={min}
                max={max}
                value={value}
                onChange={(nextVal) => onChangeFilter(filter.key, nextVal)}
                onLiveValueChange={(nextVal) => onLiveValueChange(filter.key, nextVal)}
                onDragStateChange={setIsDraggingSlider}
                colors={{ accent: theme.colors.accent, border: theme.colors.border }}
                style={styles.slider}
              />
            </View>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={!canSearch}
        onPress={onSearch}
        style={[styles.searchBtn, !canSearch ? styles.searchBtnDisabled : null]}
        testID="league.research.search"
      >
        {searchQuery.isFetching ? (
          <ActivityIndicator size="small" color={theme.colors.accent} />
        ) : null}
        <Text style={[styles.searchText, !canSearch ? styles.searchTextDisabled : null]}>
          {lr('searchButton', 'Ricerca')}
        </Text>
      </Pressable>

      {hasSearched && !isLoading && !isError && results.length ? (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsTitle}>{lr('resultsTitle', 'Risultati')}</Text>
          <Text style={styles.resultsCount}>
            {lr('resultsCount', '{{count}} giocatori', { count: results.length })}
          </Text>
        </View>
      ) : null}
    </View>
  );

  const emptyBlock = hasSearched ? (
    isLoading ? (
      <AppEmptyState
        title={lr('loadingTitle', 'Ricerca in corso')}
        testID="screen.league.research.loading"
      />
    ) : isError ? (
      <AppErrorState
        title={lr('errorTitle', 'Errore')}
        subtitle={searchQuery.error?.message ?? lr('errorSubtitle', 'Si e verificato un errore.')}
        onRetry={() => searchQuery.refetch()}
        retryLabel={lr('retryLabel', 'Riprova')}
        retryTestID="league.research.error.retry"
        testID="screen.league.research.error"
      />
    ) : (
      <AppEmptyState
        title={lr('emptyTitle', 'Nessun risultato')}
        subtitle={lr('emptySubtitle', 'Regola i filtri e riprova.')}
        testID="screen.league.research.empty"
      />
    )
  ) : null;

  return (
    <View style={styles.container} testID="screen.league.research">
      <FlatList
        data={results}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={renderCard}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyBlock}
        contentContainerStyle={styles.content}
        scrollEnabled={!isDraggingSlider}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        testID="league.research.scroll"
      />
      <LastMatchActionsModal
        visible={Boolean(lastMatchActions)}
        onClose={() => setLastMatchActions(null)}
        onOpenMatch={openLastMatchPage}
        onOpenStats={openLastMatchStats}
      />
      {matchStatsRequest ? (
        <ResearchPlayerMatchStatsModal
          fixtureId={matchStatsRequest.match.id}
          playerId={matchStatsRequest.player.id}
          playerName={matchStatsRequest.player.name}
          playerImage={matchStatsRequest.player.photoUrl}
          onClose={() => setMatchStatsRequest(null)}
        />
      ) : null}
      {seasonStatsPlayer ? (
        <ResearchSeasonStatsModal
          playerId={seasonStatsPlayer.id}
          playerName={seasonStatsPlayer.name}
          {...(playerCompetitionScope ? { competitionScope: playerCompetitionScope } : {})}
          onClose={() => setSeasonStatsPlayer(null)}
        />
      ) : null}
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useAppTheme>) {
  const s: {
    card: ViewStyle;
    categoryContent: ViewStyle;
    categoryLabel: TextStyle;
    categoryLabelActive: TextStyle;
    categoryScroll: ViewStyle;
    categoryTab: ViewStyle;
    categoryTabActive: ViewStyle;
    container: ViewStyle;
    content: ViewStyle;
    description: TextStyle;
    filterBlock: ViewStyle;
    filterHeader: ViewStyle;
    filterLabel: TextStyle;
    filterValue: TextStyle;
    positionBtn: ViewStyle;
    positionBtnActive: ViewStyle;
    positionRow: ViewStyle;
    positionText: TextStyle;
    positionTextActive: TextStyle;
    resultsCount: TextStyle;
    resultsHeader: ViewStyle;
    resultsTitle: TextStyle;
    searchBtn: ViewStyle;
    searchBtnDisabled: ViewStyle;
    searchText: TextStyle;
    searchTextDisabled: TextStyle;
    slider: ViewStyle;
  } = {
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      borderWidth: 0,
      marginBottom: theme.spacing.md,
      padding: theme.spacing.md,
    },
    categoryContent: { gap: theme.spacing.sm, paddingHorizontal: theme.spacing.lg },
    categoryLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
    },
    categoryLabelActive: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
    categoryScroll: { marginBottom: theme.spacing.md, marginHorizontal: -theme.spacing.lg },
    categoryTab: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    categoryTabActive: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.accent,
    },
    container: { backgroundColor: theme.colors.transparent, flex: 1 },
    content: {
      paddingBottom: theme.spacing['5xl'],
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    description: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.regular,
      fontSize: theme.fontSizes.xs,
      marginBottom: theme.spacing.md,
      textAlign: 'center',
    },
    filterBlock: { marginTop: theme.spacing.md },
    filterHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xs,
    },
    filterLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    filterValue: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.regular,
      fontSize: theme.fontSizes.sm,
    },
    positionBtn: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      flex: 1,
      paddingVertical: theme.spacing.sm,
    },
    positionBtnActive: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.accent,
    },
    positionRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
    positionText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
    },
    positionTextActive: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
    resultsCount: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.regular,
      fontSize: theme.fontSizes.xs,
    },
    resultsHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    resultsTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    searchBtn: {
      alignItems: 'center',
      borderColor: theme.colors.accent,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'center',
      paddingVertical: theme.spacing.md,
    },
    searchBtnDisabled: { borderColor: theme.colors.border },
    searchText: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      letterSpacing: 0.3,
    },
    searchTextDisabled: { color: theme.colors.textMuted },
    slider: { height: theme.spacing.xl },
  };
  return s;
}
