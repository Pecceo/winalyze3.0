// File: src/modules/leagues/research/screens/ResearchScreen.tsx
// Descrizione: Schermata ricerca giocatori con filtri a slider.
// Utilizzo: <ResearchScreen leagueId={...} seasonId={...} />

import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Button, Surface } from 'react-native-paper';

import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';
import type { AppTheme } from '@/core/theme/theme';
import {
  buildPlayerCompetitionScopeCacheKey,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { FilterSlider } from '../components/FilterSlider';
import { LastMatchActionsModal } from '../components/LastMatchActionsModal';
import { ResearchPlayerMatchStatsModal } from '../components/ResearchPlayerMatchStatsModal';
import { ResearchSeasonStatsModal } from '../components/ResearchSeasonStatsModal';
import { useResearchPlayers } from '../hooks/useResearchPlayers';
import { lr, registerResearchI18n } from '../i18n/register';
import type { ResearchFilters, ResearchMatch, ResearchPlayer, ResearchTeam } from '../types';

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

const TABLE_COLUMNS = [
  { key: 'player', labelKey: 'table.player', fallback: 'Giocatore' },
  { key: 'delay', labelKey: 'table.delay', fallback: 'Ritardo' },
  { key: 'last', labelKey: 'table.last', fallback: 'Ultima volta' },
  { key: 'next', labelKey: 'table.next', fallback: 'Prossima partita' },
  { key: 'seasonStats', labelKey: 'table.seasonStats', fallback: 'Stagionali' },
] as const;

type TableColumnKey = (typeof TABLE_COLUMNS)[number]['key'];

export function getResearchResultsTableLayout(theme: AppTheme, screenWidth: number) {
  const viewportWidth = Math.max(0, screenWidth - theme.spacing.lg * 2);
  const playerWidth = Math.max(
    Math.round(theme.fontSizes.md * 8.5),
    Math.round(viewportWidth * 0.52),
  );
  const delayWidth = Math.max(
    Math.round(theme.fontSizes.md * 4.5),
    Math.round(viewportWidth * 0.27),
  );
  const halfMatchViewport = Math.max(0, viewportWidth - playerWidth - delayWidth);
  const matchColumnWidth = Math.max(1, Math.round(halfMatchViewport * 2));
  const seasonStatsWidth = Math.max(
    Math.round(theme.fontSizes.md * 8),
    Math.round(matchColumnWidth * 0.72),
  );
  const columnWidths: Record<TableColumnKey, number> = {
    delay: delayWidth,
    last: matchColumnWidth,
    next: matchColumnWidth,
    player: playerWidth,
    seasonStats: seasonStatsWidth,
  };
  const contentWidth = playerWidth + delayWidth + matchColumnWidth * 2 + seasonStatsWidth;

  return {
    columnWidths,
    contentWidth,
    viewportWidth,
  };
}

export type ResearchScreenProps = {
  leagueId: string;
  seasonId?: number | null;
};

export function ResearchScreen({ leagueId, seasonId }: ResearchScreenProps) {
  registerResearchI18n();
  const theme = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();
  const tableLayout = getResearchResultsTableLayout(theme, screenWidth);
  const labelVariant = theme.textVariants?.label ?? {
    fontFamily: theme.fonts.semibold,
    fontSize: theme.fontSizes.sm,
  };
  const bodyVariant = theme.textVariants?.body ?? {
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.sm,
  };
  const captionVariant = theme.textVariants?.caption ?? {
    fontFamily: theme.fonts.regular,
    fontSize: theme.fontSizes.xs,
  };
  const playerAvatarSize = 40;
  const playerAvatarRingPadding = Math.max(2, Math.round(theme.spacing.xs / 2));
  const playerAvatarInnerSize = playerAvatarSize - playerAvatarRingPadding * 2;
  const styles = StyleSheet.create({
    buttonLabel: {
      color: theme.colors.white,
      fontFamily: labelVariant.fontFamily,
      fontSize: theme.fontSizes.lg,
      letterSpacing: 0.4,
    },
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      marginBottom: theme.spacing.md,
      padding: theme.spacing.md,
    },
    categoryLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      letterSpacing: 0.2,
    },
    categoryLabelActive: { color: theme.colors.textPrimary },
    categoryTab: {
      alignItems: 'center',
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      flexShrink: 0,
      minHeight: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    categoryTabActive: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.textPrimary,
    },
    categoryTabsContent: {
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
    },
    categoryTabsScroll: {
      marginBottom: theme.spacing.lg,
      marginHorizontal: -theme.spacing.lg,
    },
    container: { backgroundColor: theme.colors.transparent, flex: 1 },
    content: {
      paddingBottom: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    delayAverageText: {
      color: theme.colors.textMuted,
      fontFamily: captionVariant.fontFamily,
      fontSize: captionVariant.fontSize,
      marginTop: theme.spacing.xs,
    },
    delayText: {
      color: theme.colors.accent,
      fontFamily: labelVariant.fontFamily,
      fontSize: labelVariant.fontSize,
    },
    filterBlock: { marginBottom: theme.spacing.md },
    filterHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    filterLabel: {
      color: theme.colors.textPrimary,
      fontFamily: labelVariant.fontFamily,
      fontSize: labelVariant.fontSize,
    },
    filterValue: {
      color: theme.colors.textSecondary,
      fontFamily: bodyVariant.fontFamily,
      fontSize: bodyVariant.fontSize,
    },
    filtersDescription: {
      color: theme.colors.textMuted,
      fontFamily: captionVariant.fontFamily,
      fontSize: captionVariant.fontSize,
      marginBottom: theme.spacing.md,
      textAlign: 'center',
    },
    matchCellButton: {
      borderRadius: theme.radius.sm,
      minHeight: theme.spacing.xxl,
    },
    matchDate: {
      color: theme.colors.textMuted,
      fontFamily: captionVariant.fontFamily,
      fontSize: captionVariant.fontSize,
      marginTop: theme.spacing.xs,
    },
    matchRow: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.xs,
    },
    matchText: {
      color: theme.colors.textPrimary,
      fontFamily: bodyVariant.fontFamily,
      fontSize: bodyVariant.fontSize,
    },
    playerAvatar: {
      borderRadius: playerAvatarInnerSize / 2,
      height: playerAvatarInnerSize,
      width: playerAvatarInnerSize,
    },
    playerAvatarWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.white,
      borderRadius: playerAvatarSize / 2,
      height: playerAvatarSize,
      justifyContent: 'center',
      overflow: 'hidden',
      padding: playerAvatarRingPadding,
      width: playerAvatarSize,
    },
    playerCell: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    playerMeta: { flex: 1, gap: theme.spacing.xs },
    playerName: {
      color: theme.colors.textPrimary,
      fontFamily: labelVariant.fontFamily,
      fontSize: labelVariant.fontSize,
    },
    positionButton: {
      borderColor: theme.colors.white,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      flex: 1,
    },
    positionButtonLabel: {
      color: theme.colors.white,
      fontFamily: labelVariant.fontFamily,
      fontSize: theme.fontSizes.lg,
    },
    positionButtonSelected: {
      borderColor: theme.colors.accent,
    },
    positionRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
    },
    resultsCount: {
      color: theme.colors.textSecondary,
      fontFamily: captionVariant.fontFamily,
      fontSize: captionVariant.fontSize,
    },
    resultsHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.lg,
    },
    resultsTitle: {
      color: theme.colors.textPrimary,
      fontFamily: labelVariant.fontFamily,
      fontSize: labelVariant.fontSize,
    },
    scroll: { flex: 1 },
    searchButton: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.accent,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
    },
    searchButtonContent: { paddingVertical: theme.spacing.sm },
    searchButtonDisabled: {
      borderColor: theme.colors.border,
    },
    seasonStatsButton: {
      alignSelf: 'flex-start',
      borderColor: theme.colors.accent,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      minWidth: Math.round(theme.fontSizes.md * 4.8),
    },
    seasonStatsButtonContent: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: Math.max(2, Math.round(theme.spacing.xs / 2)),
    },
    seasonStatsButtonLabel: {
      color: theme.colors.accent,
      fontFamily: labelVariant.fontFamily,
      fontSize: theme.fontSizes.xs,
      marginHorizontal: 0,
    },
    slider: {
      height: theme.spacing.xl,
    },
    table: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      overflow: 'hidden',
    },
    tableCell: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    tableContent: {
      flexShrink: 0,
    },
    tableHeaderCell: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    tableHeaderRow: {
      backgroundColor: theme.colors.surfaceAlt,
      borderBottomColor: theme.colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
    },
    tableHeaderText: {
      color: theme.colors.textSecondary,
      fontFamily: captionVariant.fontFamily,
      fontSize: captionVariant.fontSize,
      textTransform: 'uppercase',
    },
    tableRow: {
      borderBottomColor: theme.colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
    },
    tableScrollViewport: {
      width: '100%',
    },
    teamLogo: {
      borderRadius: 8,
      height: 16,
      width: 16,
    },
    teamRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
    },
    teamText: {
      color: theme.colors.textSecondary,
      fontFamily: captionVariant.fontFamily,
      fontSize: captionVariant.fontSize,
    },
  });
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
  const searchQuery = useResearchPlayers(searchSnapshot);

  useEffect(() => {
    track('Leagues.Research.Opened', { leagueId, seasonId: seasonId ?? null });
  }, [leagueId, seasonId]);

  const clearSearch = useCallback(() => {
    setSearchSnapshot(null);
  }, []);

  const activeFilters = filtersByCategory[categoryId];
  const activeLiveValues = liveValuesByCategory[categoryId];
  const onSelectPosition = (nextId: PositionId) => {
    setPositionId(nextId);
    clearSearch();
  };

  const onChangeFilter = (key: string, value: number) => {
    setFiltersByCategory((prev) => ({
      ...prev,
      [categoryId]: {
        ...prev[categoryId],
        [key]: value,
      },
    }));
    setLiveValuesByCategory((prev) => ({
      ...prev,
      [categoryId]: {
        ...prev[categoryId],
        [key]: value,
      },
    }));
    clearSearch();
  };

  const onLiveValueChange = useCallback(
    (key: string, value: number) => {
      setLiveValuesByCategory((prev) => ({
        ...prev,
        [categoryId]: {
          ...prev[categoryId],
          [key]: value,
        },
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
  const minutesLabel = lr('units.minutes', 'min');
  const descriptionText = lr(
    DESCRIPTION_BY_CATEGORY[categoryId].key,
    DESCRIPTION_BY_CATEGORY[categoryId].fallback,
  );

  const isNavigableMatch = (match: ResearchMatch | null): match is ResearchMatch =>
    Boolean(match && Number.isFinite(Number(match.id)) && Number(match.id) > 0);

  const navigateToMatch = (match: ResearchMatch, source: 'last' | 'next') => {
    track('Leagues.Research.Navigate.Match', { fixtureId: match.id, source });
    router.push(`/match/${match.id}`);
  };

  const renderMatchContent = (match: ResearchMatch | null, playerTeam: ResearchTeam | null) => {
    if (!match) {
      return <Text style={styles.matchText}>-</Text>;
    }

    const home = match.home;
    const away = match.away;
    const playerTeamId = playerTeam?.id ?? null;
    const opponent =
      playerTeamId !== null && home?.id === playerTeamId
        ? away
        : playerTeamId !== null && away?.id === playerTeamId
          ? home
          : null;
    const hasTeams = !!home || !!away;

    return (
      <>
        {opponent ? (
          <View style={styles.matchRow}>
            <Text style={styles.matchText}>vs</Text>
            {opponent.logoUrl ? (
              <Image source={{ uri: opponent.logoUrl }} style={styles.teamLogo} />
            ) : null}
            <Text style={styles.matchText}>{opponent.name}</Text>
          </View>
        ) : hasTeams ? (
          <View style={styles.matchRow}>
            {home?.logoUrl ? (
              <Image source={{ uri: home.logoUrl }} style={styles.teamLogo} />
            ) : null}
            {home?.name ? <Text style={styles.matchText}>{home.name}</Text> : null}
            {home && away ? <Text style={styles.matchText}>vs</Text> : null}
            {away?.logoUrl ? (
              <Image source={{ uri: away.logoUrl }} style={styles.teamLogo} />
            ) : null}
            {away?.name ? <Text style={styles.matchText}>{away.name}</Text> : null}
          </View>
        ) : (
          <Text style={styles.matchText}>-</Text>
        )}
        {match.date ? <Text style={styles.matchDate}>{match.date}</Text> : null}
      </>
    );
  };

  const renderLastMatchCell = (player: ResearchPlayer, match: ResearchMatch | null) => {
    if (!isNavigableMatch(match)) {
      return renderMatchContent(match, player.team);
    }

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={lr('actions.lastMatchCell', 'Apri azioni ultima partita')}
        onPress={() => setLastMatchActions({ player, match })}
        style={styles.matchCellButton}
        testID={`league.research.match.last.${player.id}`}
      >
        {renderMatchContent(match, player.team)}
      </Pressable>
    );
  };

  const renderNextMatchCell = (player: ResearchPlayer, match: ResearchMatch | null) => {
    if (!isNavigableMatch(match)) {
      return renderMatchContent(match, player.team);
    }

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={lr('actions.openNextMatch', 'Apri prossima partita')}
        onPress={() => navigateToMatch(match, 'next')}
        style={styles.matchCellButton}
        testID={`league.research.match.next.${player.id}`}
      >
        {renderMatchContent(match, player.team)}
      </Pressable>
    );
  };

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

  return (
    <View style={styles.container} testID="screen.league.research">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        scrollEnabled={hasSearched && !isDraggingSlider}
        testID="league.research.scroll"
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryTabsScroll}
          contentContainerStyle={styles.categoryTabsContent}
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
                  ellipsizeMode="clip"
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.filtersDescription}>{descriptionText}</Text>

        <Surface style={styles.card} elevation={0}>
          <View style={styles.filterBlock}>
            <View style={styles.filterHeader}>
              <Text style={styles.filterLabel}>{lr('position.label', 'Posizione')}</Text>
            </View>
            <View style={styles.positionRow}>
              {POSITION_OPTIONS.map((pos) => {
                const selected = pos.id === positionId;
                return (
                  <Button
                    key={pos.id}
                    mode="outlined"
                    onPress={() => onSelectPosition(pos.id)}
                    style={[styles.positionButton, selected ? styles.positionButtonSelected : null]}
                    labelStyle={styles.positionButtonLabel}
                    textColor={theme.colors.white}
                    testID={`league.research.position.${pos.id}`}
                  >
                    {lr(pos.labelKey, pos.fallback)}
                  </Button>
                );
              })}
            </View>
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
                  onChange={(next) => onChangeFilter(filter.key, next)}
                  onLiveValueChange={(next) => onLiveValueChange(filter.key, next)}
                  onDragStateChange={setIsDraggingSlider}
                  colors={{ accent: theme.colors.accent, border: theme.colors.border }}
                  style={styles.slider}
                />
              </View>
            );
          })}
        </Surface>

        <Button
          mode="outlined"
          onPress={onSearch}
          disabled={!canSearch}
          loading={searchQuery.isFetching}
          style={[styles.searchButton, !canSearch ? styles.searchButtonDisabled : null]}
          contentStyle={styles.searchButtonContent}
          labelStyle={styles.buttonLabel}
          textColor={theme.colors.white}
          testID="league.research.search"
        >
          {lr('searchButton', 'Ricerca')}
        </Button>

        {hasSearched ? (
          isLoading ? (
            <AppEmptyState
              title={lr('loadingTitle', 'Ricerca in corso')}
              testID="screen.league.research.loading"
            />
          ) : isError ? (
            <AppErrorState
              title={lr('errorTitle', 'Errore')}
              subtitle={
                searchQuery.error?.message ?? lr('errorSubtitle', 'Si e verificato un errore.')
              }
              onRetry={() => searchQuery.refetch()}
              retryLabel={lr('retryLabel', 'Riprova')}
              retryTestID="league.research.error.retry"
              testID="screen.league.research.error"
            />
          ) : results.length ? (
            <>
              <View style={styles.resultsHeader}>
                <Text style={styles.resultsTitle}>{lr('resultsTitle', 'Risultati')}</Text>
                <Text style={styles.resultsCount}>
                  {lr('resultsCount', '{{count}} giocatori', { count: results.length })}
                </Text>
              </View>
              <Surface style={styles.table} elevation={0}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.tableScrollViewport}
                  testID="league.research.results.viewport"
                >
                  <View
                    style={[styles.tableContent, { width: tableLayout.contentWidth }]}
                    testID="league.research.results.content"
                  >
                    <View style={styles.tableHeaderRow}>
                      {TABLE_COLUMNS.map((col) => (
                        <View
                          key={col.key}
                          style={[
                            styles.tableHeaderCell,
                            { width: tableLayout.columnWidths[col.key] },
                          ]}
                          testID={`league.research.header.${col.key}`}
                        >
                          <Text style={styles.tableHeaderText}>
                            {lr(col.labelKey, col.fallback)}
                          </Text>
                        </View>
                      ))}
                    </View>
                    {results.map((row, rowIndex) => (
                      <View
                        key={`${row.id}-${rowIndex}`}
                        style={styles.tableRow}
                        testID={`league.research.player.${row.player.id}`}
                      >
                        <View
                          style={[styles.tableCell, { width: tableLayout.columnWidths.player }]}
                        >
                          <View style={styles.playerCell}>
                            <View style={styles.playerAvatarWrap}>
                              <Image
                                source={{ uri: row.player.photoUrl }}
                                style={styles.playerAvatar}
                              />
                            </View>
                            <View style={styles.playerMeta}>
                              <Text style={styles.playerName}>{row.player.name}</Text>
                              {row.player.team ? (
                                <View style={styles.teamRow}>
                                  {row.player.team.logoUrl ? (
                                    <Image
                                      source={{ uri: row.player.team.logoUrl }}
                                      style={styles.teamLogo}
                                    />
                                  ) : null}
                                  <Text style={styles.teamText}>{row.player.team.name}</Text>
                                </View>
                              ) : (
                                <Text style={styles.teamText}>-</Text>
                              )}
                            </View>
                          </View>
                        </View>
                        <View style={[styles.tableCell, { width: tableLayout.columnWidths.delay }]}>
                          <Text style={styles.delayText}>
                            {`${row.delayMinutes} ${minutesLabel}`}
                          </Text>
                          {typeof row.categoryAverage === 'number' &&
                          Number.isFinite(row.categoryAverage) ? (
                            <Text style={styles.delayAverageText}>
                              {lr('resultsAverage', 'Media {{value}}', {
                                value: row.categoryAverage.toFixed(1),
                              })}
                            </Text>
                          ) : null}
                        </View>
                        <View style={[styles.tableCell, { width: tableLayout.columnWidths.last }]}>
                          {renderLastMatchCell(row.player, row.lastMatch)}
                        </View>
                        <View style={[styles.tableCell, { width: tableLayout.columnWidths.next }]}>
                          {renderNextMatchCell(row.player, row.nextMatch)}
                        </View>
                        <View
                          style={[
                            styles.tableCell,
                            { width: tableLayout.columnWidths.seasonStats },
                          ]}
                        >
                          <Button
                            mode="outlined"
                            onPress={() => {
                              setSeasonStatsPlayer(row.player);
                              track('Leagues.Research.Open.SeasonStats', {
                                playerId: row.player.id,
                              });
                            }}
                            style={styles.seasonStatsButton}
                            contentStyle={styles.seasonStatsButtonContent}
                            labelStyle={styles.seasonStatsButtonLabel}
                            textColor={theme.colors.accent}
                            testID={`league.research.seasonStats.${row.player.id}`}
                          >
                            {lr('actions.openSeasonStats', 'Stats')}
                          </Button>
                        </View>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </Surface>
            </>
          ) : (
            <AppEmptyState
              title={lr('emptyTitle', 'Nessun risultato')}
              subtitle={lr('emptySubtitle', 'Regola i filtri e riprova.')}
              testID="screen.league.research.empty"
            />
          )
        ) : null}
      </ScrollView>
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
