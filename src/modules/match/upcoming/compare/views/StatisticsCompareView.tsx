import { ChevronsLeft, ChevronsRight } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import {
  COMPARE_BALL_POSSESSION_ICON,
  COMPARE_CORNERS_ICON,
  COMPARE_FOULS_ICON,
  COMPARE_OFFSIDES_ICON,
  COMPARE_RED_CARDS_ICON,
  COMPARE_SAVES_ICON,
  COMPARE_SHOTS_ON_TARGET_ICON,
  COMPARE_TACKLES_ICON,
  COMPARE_TOTAL_SHOTS_ICON,
  COMPARE_YELLOW_CARDS_ICON,
} from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { ExpectedRing } from '../components/ExpectedRing';
import { LoadingState } from '../components/LoadingState';
import { usePreMatchCompare } from '../hooks/usePreMatchCompare';
import { mc } from '../i18n/register';
import type { StatMarketsData } from '../services/getStatMarketsData';
import { useCompareStatMarketsQuery, useCompareStatsQuery } from '../services/queries';
import type { FilterMode } from '../types/filters';
import type { TeamStats } from '../types/teamStats';
import { expected } from '../utils/expected';
import { toFixed1 } from '../utils/format';
import {
  compareToLeague,
  overUnderForTotal,
  venueExpected,
  type LeagueComparison,
  type OverUnder,
} from '../utils/statMarkets';

const FILTER_MODE_FIXED: FilterMode = 'tutte';

const CATEGORY_IMAGES = {
  shotsTotal: COMPARE_TOTAL_SHOTS_ICON,
  shotsOnTarget: COMPARE_SHOTS_ON_TARGET_ICON,
  fouls: COMPARE_FOULS_ICON,
  tackles: COMPARE_TACKLES_ICON,
  offsides: COMPARE_OFFSIDES_ICON,
  corners: COMPARE_CORNERS_ICON,
  yellowCards: COMPARE_YELLOW_CARDS_ICON,
  redCards: COMPARE_RED_CARDS_ICON,
  saves: COMPARE_SAVES_ICON,
  possession: COMPARE_BALL_POSSESSION_ICON,
} as const;

const hasCategoryImage = (id: string): id is keyof typeof CATEGORY_IMAGES =>
  Object.prototype.hasOwnProperty.call(CATEGORY_IMAGES, id);

// Mappa categoria -> campo TeamStats base, chiave media-lega e se è un conteggio (per O/U).
type StatMeta = { base?: string; leagueKey?: string; count: boolean };
export const STAT_MARKET_META: Record<keyof typeof CATEGORY_IMAGES, StatMeta> = {
  shotsTotal: { base: 'avg_shots', leagueKey: 'shots', count: true },
  shotsOnTarget: { base: 'avg_shots_on_target', leagueKey: 'shots_on_target', count: true },
  fouls: { base: 'avg_fouls', leagueKey: 'fouls', count: true },
  tackles: { base: 'avg_tackles', leagueKey: 'tackles', count: true },
  offsides: { base: 'avg_offsides', leagueKey: 'offsides', count: true },
  corners: { base: 'avg_corners', leagueKey: 'corners', count: true },
  yellowCards: { base: 'avg_yellow_cards', leagueKey: 'cards', count: true },
  redCards: { base: 'avg_red_cards', count: true },
  saves: { base: 'avg_saves', count: true },
  possession: { count: false },
};

const readStat = (stats: TeamStats | null, field: string): number | null => {
  if (!stats) return null;
  const value = (stats as unknown as Record<string, unknown>)[field];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

// Venue utilizzabile solo se ha almeno una partita, altrimenti si ripiega sul generale.
const usableVenue = (stats: TeamStats | null | undefined): TeamStats | null =>
  stats && typeof stats.matches_played === 'number' && stats.matches_played > 0 ? stats : null;

type CategoryExpected = {
  home: number;
  away: number;
  match: number;
  formatValue?: (value: number) => string;
};

type CompareCategory = {
  id: keyof typeof CATEGORY_IMAGES;
  title: string;
  image: number;
  expected: CategoryExpected | null;
  ou?: OverUnder | null;
  league?: LeagueComparison | null;
};

type TeamInfo = { name: string; logo: string };

export type StatisticsCompareViewProps = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  seasonId?: string | number | null;
  fixtureId?: string | number | null;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  showClassicFallbackNotice?: boolean;
};

const formatDefault = (value: number) => toFixed1(value);
const formatPercent = (value: number) => `${toFixed1(value)}%`;

export function StatisticsCompareView(props: StatisticsCompareViewProps) {
  const theme = useAppTheme();
  const storySize = Math.round(theme.spacing['6xl']);
  const storyImageSize = Math.round(storySize * 0.9);
  const ringSpacing = Math.round(theme.spacing.sm);
  const styles = StyleSheet.create({
    banner: {
      backgroundColor: theme.colors.warning,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    bannerText: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    categoryHeaderRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: theme.spacing.sm,
    },
    categoryTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
      letterSpacing: 1.4,
      textAlign: 'center',
      textTransform: 'uppercase',
      width: 190,
    },
    categoryUnderline: {
      backgroundColor: theme.colors.accent,
      borderRadius: 999,
      height: 2,
      marginTop: theme.spacing.xs,
      width: '35%',
    },
    categoryWrap: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    centered: { alignItems: 'center', padding: theme.spacing.xl },
    content: {
      paddingBottom: theme.spacing.xxxl,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    expectedRow: {
      flexDirection: 'row',
      gap: ringSpacing,
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xl,
      marginTop: theme.spacing.sm,
    },
    expectedRowSingle: { alignItems: 'center' },
    expectedSection: { marginTop: theme.spacing.xl },
    expectedTeamLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
      width: '100%',
    },
    expectedTeamSlot: {
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
    },
    insightLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
    insightRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'center',
    },
    insightValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    insights: {
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      gap: theme.spacing.sm,
      marginTop: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    ouFill: { height: '100%' },
    ouLabelText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
    ouLabels: { flexDirection: 'row', justifyContent: 'space-between' },
    ouTrack: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      height: 8,
      overflow: 'hidden',
    },
    ouWrap: { gap: theme.spacing.xs, marginTop: theme.spacing.sm },
    ringTopLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
    },
    screen: { backgroundColor: theme.colors.transparent, flex: 1 },
    storiesContent: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    storiesRow: { marginBottom: theme.spacing.md },
    storyButton: {
      alignItems: 'center',
      borderColor: theme.colors.white,
      borderRadius: storySize / 2,
      borderWidth: 2,
      height: storySize,
      justifyContent: 'center',
      width: storySize,
    },
    storyButtonActive: { borderColor: theme.colors.accent },
    storyButtonPressed: { opacity: 0.8 },
    storyImage: { height: storyImageSize, width: storyImageSize },
    storyInner: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: (storySize - 8) / 2,
      height: storySize - 8,
      justifyContent: 'center',
      width: storySize - 8,
    },
    tag: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    tagText: { fontFamily: theme.fonts.semibold, fontSize: theme.fontSizes.xs },
  });

  const statsQuery = useCompareStatsQuery({
    ...props,
    filterMode: FILTER_MODE_FIXED,
    enabled: true,
  });

  const { loading, errorMessage, statCards, possessionCard, isEmpty } = usePreMatchCompare({
    ...props,
    filterMode: FILTER_MODE_FIXED,
    setFilterMode: () => {},
    stats: statsQuery.data,
    isLoading: statsQuery.isLoading,
    isFetching: statsQuery.isFetching,
    error: statsQuery.error ?? null,
    enabled: true,
  });

  // Dati venue-split + medie lega (non-bloccanti): rendono l'atteso venue-aware
  // e abilitano O/U e confronto con la media di lega.
  const statMarketsQuery = useCompareStatMarketsQuery({
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
    enabled: true,
  });
  const statMarkets: StatMarketsData | null = statMarketsQuery.data ?? null;
  const homeVenue = usableVenue(statMarkets?.homeVenueStats);
  const awayVenue = usableVenue(statMarkets?.awayVenueStats);
  const leagueAverages = statMarkets?.leagueAverages ?? {};

  const categories = useMemo<CompareCategory[]>(() => {
    const base: CompareCategory[] = [];

    if (possessionCard) {
      const homeFor = possessionCard.homeValue;
      const awayFor = possessionCard.awayValue;
      const homeAgainst =
        typeof homeFor === 'number' && Number.isFinite(homeFor) ? Math.max(0, 100 - homeFor) : null;
      const awayAgainst =
        typeof awayFor === 'number' && Number.isFinite(awayFor) ? Math.max(0, 100 - awayFor) : null;
      const homeExpected = expected(homeFor, awayAgainst);
      const awayExpected = expected(awayFor, homeAgainst);
      const matchExpected =
        homeExpected === null || awayExpected === null ? null : homeExpected + awayExpected;
      base.push({
        id: 'possession',
        title: possessionCard.title,
        image: CATEGORY_IMAGES.possession,
        expected:
          homeExpected === null || awayExpected === null || matchExpected === null
            ? null
            : {
                home: homeExpected,
                away: awayExpected,
                match: matchExpected,
                formatValue: formatPercent,
              },
      });
    }

    base.push(
      ...statCards
        .map<CompareCategory | null>((card) => {
          if (!hasCategoryImage(card.id)) return null;
          const key = card.id;
          const meta = STAT_MARKET_META[key];
          const forField = meta.base ? `${meta.base}_for` : null;
          const againstField = meta.base ? `${meta.base}_against` : null;

          // Atteso venue-aware: casa usa i suoi numeri in casa, ospite in trasferta.
          const homeExpected = venueExpected({
            teamVenueFor: forField ? readStat(homeVenue, forField) : null,
            oppVenueAgainst: againstField ? readStat(awayVenue, againstField) : null,
            teamVenueAvailable: Boolean(homeVenue),
            oppVenueAvailable: Boolean(awayVenue),
            teamGeneralFor: card.homeFor,
            oppGeneralAgainst: card.awayAgainst,
          });
          const awayExpected = venueExpected({
            teamVenueFor: forField ? readStat(awayVenue, forField) : null,
            oppVenueAgainst: againstField ? readStat(homeVenue, againstField) : null,
            teamVenueAvailable: Boolean(awayVenue),
            oppVenueAvailable: Boolean(homeVenue),
            teamGeneralFor: card.awayFor,
            oppGeneralAgainst: card.homeAgainst,
          });
          const matchExpected =
            homeExpected === null || awayExpected === null ? null : homeExpected + awayExpected;

          const ou = meta.count && matchExpected !== null ? overUnderForTotal(matchExpected) : null;
          const league =
            meta.leagueKey && matchExpected !== null
              ? compareToLeague(matchExpected, leagueAverages[meta.leagueKey]?.matchTotal ?? null)
              : null;

          return {
            id: key,
            title: card.title,
            image: CATEGORY_IMAGES[key],
            expected:
              homeExpected === null || awayExpected === null || matchExpected === null
                ? null
                : {
                    home: homeExpected,
                    away: awayExpected,
                    match: matchExpected,
                    formatValue: formatDefault,
                  },
            ou,
            league,
          };
        })
        .filter((card): card is CompareCategory => card !== null),
    );

    return base;
  }, [possessionCard, statCards, homeVenue, awayVenue, leagueAverages]);
  const hasAvailableExpected = categories.some((category) => category.expected !== null);
  const perfMetrics = useMemo(
    () => ({
      awayMatchesPlayed: statsQuery.data?.awayStats?.matches_played ?? null,
      categoriesCount: categories.length,
      hasPossession: Boolean(possessionCard),
      homeMatchesPlayed: statsQuery.data?.homeStats?.matches_played ?? null,
      marketFamily: 'statistics',
      statCardsCount: statCards.length,
    }),
    [
      categories.length,
      possessionCard,
      statCards.length,
      statsQuery.data?.awayStats?.matches_played,
      statsQuery.data?.homeStats?.matches_played,
    ],
  );
  const perfStatus: MatchPerfStatus = statsQuery.error
    ? 'error'
    : isEmpty || !hasAvailableExpected
      ? 'empty'
      : 'success';
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Compare.Perf.Open',
    loading,
    metrics: perfMetrics,
    resetKey: `${props.homeTeamId}:${props.awayTeamId}:${props.leagueId}:${props.seasonId ?? 'season:unknown'}:statistics`,
    scope: 'match.upcoming.compare',
    status: perfStatus,
  });

  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (selectedIndex >= categories.length) {
      setSelectedIndex(0);
    }
  }, [categories.length, selectedIndex]);

  const selectedCategory = categories[selectedIndex];

  const handlePrevCategory = () => {
    if (!categories.length) return;
    setSelectedIndex((prev) => (prev - 1 + categories.length) % categories.length);
  };

  const handleNextCategory = () => {
    if (!categories.length) return;
    setSelectedIndex((prev) => (prev + 1) % categories.length);
  };

  return (
    <QueryState
      isLoading={loading}
      error={statsQuery.error ?? null}
      isEmpty={isEmpty || !hasAvailableExpected}
      renderLoading={() => <LoadingState label={mc('loading', 'Caricamento confronto...')} />}
      renderError={(error) => (
        <View style={styles.centered}>
          <AppErrorState
            title={
              errorMessage ??
              mc(
                'error.generic',
                'Si è verificato un errore durante il caricamento delle statistiche',
              )
            }
            debugMessage={error instanceof Error ? error.message : undefined}
          />
        </View>
      )}
      renderEmpty={() => (
        <View style={styles.centered}>
          <AppEmptyState
            title={mc('empty.title', 'Statistiche non disponibili')}
            subtitle={mc(
              'empty.subtitle',
              'Nessuna statistica disponibile al momento per questa partita.',
            )}
            actionLabel={t('common.retry', 'Riprova')}
            onAction={() => statsQuery.refetch()}
          />
        </View>
      )}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {props.showClassicFallbackNotice ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              {t(
                'match.prematch.classic.fallback.description',
                'Mostriamo i mercati statistici per questa visualizzazione.',
              )}
            </Text>
          </View>
        ) : null}

        {selectedCategory ? (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.storiesContent}
              style={styles.storiesRow}
            >
              {categories.map((category, index) => (
                <Pressable
                  key={category.id}
                  onPress={() => setSelectedIndex(index)}
                  accessibilityRole="button"
                  accessibilityLabel={category.title}
                  accessibilityState={{ selected: index === selectedIndex }}
                  style={({ pressed }) => [
                    styles.storyButton,
                    index === selectedIndex && styles.storyButtonActive,
                    pressed && styles.storyButtonPressed,
                  ]}
                >
                  <View style={styles.storyInner}>
                    <Image
                      source={category.image}
                      style={styles.storyImage}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                      transition={0}
                    />
                  </View>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.categoryHeaderRow}>
              <Pressable
                onPress={handlePrevCategory}
                accessibilityRole="button"
                accessibilityLabel={mc('navigation.previous', 'Categoria precedente')}
                hitSlop={10}
              >
                <ChevronsLeft size={26} color={theme.colors.textSecondary} />
              </Pressable>

              <View style={styles.categoryWrap}>
                <Text style={styles.categoryTitle}>{selectedCategory.title}</Text>
                <View style={styles.categoryUnderline} />
              </View>

              <Pressable
                onPress={handleNextCategory}
                accessibilityRole="button"
                accessibilityLabel={mc('navigation.next', 'Categoria successiva')}
                hitSlop={10}
              >
                <ChevronsRight size={26} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

            {selectedCategory.expected ? (
              <View style={styles.expectedSection}>
                <View style={styles.expectedRow}>
                  <View style={styles.expectedTeamSlot} testID="match.compare.expected.homeSlot">
                    <Text
                      style={styles.expectedTeamLabel}
                      numberOfLines={2}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                    >
                      {props.homeTeam.name}
                    </Text>
                    <ExpectedRing
                      color={theme.colors.accent}
                      label={props.homeTeam.name}
                      maxValue={Math.max(selectedCategory.expected.match, 1)}
                      trackColor={theme.colors.surfaceAlt}
                      value={selectedCategory.expected.home}
                      showLabel={false}
                      {...(selectedCategory.expected.formatValue
                        ? { valueFormatter: selectedCategory.expected.formatValue }
                        : {})}
                    />
                  </View>
                  <View style={styles.expectedTeamSlot} testID="match.compare.expected.awaySlot">
                    <Text
                      style={styles.expectedTeamLabel}
                      numberOfLines={2}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                    >
                      {props.awayTeam.name}
                    </Text>
                    <ExpectedRing
                      color={theme.colors.danger}
                      label={props.awayTeam.name}
                      maxValue={Math.max(selectedCategory.expected.match, 1)}
                      trackColor={theme.colors.surfaceAlt}
                      value={selectedCategory.expected.away}
                      showLabel={false}
                      {...(selectedCategory.expected.formatValue
                        ? { valueFormatter: selectedCategory.expected.formatValue }
                        : {})}
                    />
                  </View>
                </View>
                <View style={styles.expectedRowSingle}>
                  <Text style={styles.ringTopLabel}>{mc('labels.match', 'Partita')}</Text>
                  <ExpectedRing
                    color={theme.colors.accent}
                    label={mc('expected.match', "{{stat}} attesi nell'incontro", {
                      stat: selectedCategory.title,
                    })}
                    maxValue={Math.max(selectedCategory.expected.match, 1)}
                    trackColor={theme.colors.surfaceAlt}
                    value={selectedCategory.expected.match}
                    showLabel={false}
                    {...(selectedCategory.expected.formatValue
                      ? { valueFormatter: selectedCategory.expected.formatValue }
                      : {})}
                    segments={[
                      {
                        value: selectedCategory.expected.away,
                        color: theme.colors.danger,
                      },
                      {
                        value: selectedCategory.expected.home,
                        color: theme.colors.accent,
                      },
                    ]}
                  />
                </View>

                {selectedCategory.league || selectedCategory.ou ? (
                  <View style={styles.insights}>
                    {selectedCategory.league ? (
                      <View style={styles.insightRow}>
                        <Text style={styles.insightLabel}>
                          {mc('stat.leagueAvg', 'Media lega')}
                        </Text>
                        <Text style={styles.insightValue}>
                          {toFixed1(selectedCategory.league.leagueTotal)}
                        </Text>
                        <View style={styles.tag}>
                          <Text
                            style={[
                              styles.tagText,
                              {
                                color:
                                  selectedCategory.league.direction === 'above'
                                    ? theme.colors.accent
                                    : selectedCategory.league.direction === 'below'
                                      ? theme.colors.info
                                      : theme.colors.textMuted,
                              },
                            ]}
                          >
                            {`${selectedCategory.league.deltaPct >= 0 ? '+' : ''}${Math.round(
                              selectedCategory.league.deltaPct,
                            )}%`}
                          </Text>
                        </View>
                      </View>
                    ) : null}

                    {selectedCategory.ou ? (
                      <View style={styles.ouWrap}>
                        <View style={styles.ouLabels}>
                          <Text style={styles.ouLabelText}>
                            {`${mc('stat.over', 'Over')} ${selectedCategory.ou.line} · ${Math.round(
                              selectedCategory.ou.over * 100,
                            )}%`}
                          </Text>
                          <Text style={styles.ouLabelText}>
                            {`${mc('stat.under', 'Under')} ${selectedCategory.ou.line} · ${
                              100 - Math.round(selectedCategory.ou.over * 100)
                            }%`}
                          </Text>
                        </View>
                        <View style={styles.ouTrack}>
                          <View
                            style={[
                              styles.ouFill,
                              {
                                backgroundColor: theme.colors.accent,
                                flex: Math.round(selectedCategory.ou.over * 100),
                              },
                            ]}
                          />
                          <View
                            style={[
                              styles.ouFill,
                              {
                                backgroundColor: theme.colors.danger,
                                flex: 100 - Math.round(selectedCategory.ou.over * 100),
                              },
                            ]}
                          />
                        </View>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.centered}>
                <Text style={styles.insightLabel}>
                  {mc('stat.insufficientData', 'Dati insufficienti per questa statistica.')}
                </Text>
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </QueryState>
  );
}
