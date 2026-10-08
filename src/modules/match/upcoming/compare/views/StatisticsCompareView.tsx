import { Image } from 'expo-image';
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
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { ExpectedRing } from '../components/ExpectedRing';
import { LoadingState } from '../components/LoadingState';
import { usePreMatchCompare } from '../hooks/usePreMatchCompare';
import { mc } from '../i18n/register';
import { useCompareStatsQuery, useCompareV2FoulsQuery } from '../services/queries';
import type { FilterMode } from '../types/filters';
import { expected } from '../utils/expected';
import { toFixed1 } from '../utils/format';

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
  certifiedFouls?: {
    line: number;
    overPercent: number;
    underPercent: number;
  };
};

type TeamInfo = { name: string; logo: string };

export type StatisticsCompareViewProps = {
  fixtureId?: string;
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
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
    certifiedDetail: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.md,
      marginTop: theme.spacing.lg,
      padding: theme.spacing.md,
    },
    certifiedDetailText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
    },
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
  });

  const statsQuery = useCompareStatsQuery({
    ...props,
    filterMode: FILTER_MODE_FIXED,
    enabled: true,
  });
  const foulsQuery = useCompareV2FoulsQuery(props.fixtureId);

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

  const categories = useMemo<CompareCategory[]>(() => {
    const base: CompareCategory[] = [];

    if (possessionCard) {
      const homeFor = possessionCard.homeValue;
      const awayFor = possessionCard.awayValue;
      const homeAgainst = Math.max(0, 100 - homeFor);
      const awayAgainst = Math.max(0, 100 - awayFor);
      const homeExpected = expected(homeFor, awayAgainst);
      const awayExpected = expected(awayFor, homeAgainst);
      const matchExpected = homeExpected + awayExpected;
      base.push({
        id: 'possession',
        title: possessionCard.title,
        image: CATEGORY_IMAGES.possession,
        expected: {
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
          const certifiedFouls = key === 'fouls' ? foulsQuery.data : null;
          const homeExpected = certifiedFouls
            ? certifiedFouls.expected_home
            : expected(card.homeFor, card.awayAgainst);
          const awayExpected = certifiedFouls
            ? certifiedFouls.expected_away
            : expected(card.awayFor, card.homeAgainst);
          const matchExpected = homeExpected + awayExpected;

          return {
            id: key,
            title: card.title,
            image: CATEGORY_IMAGES[key],
            expected: {
              home: homeExpected,
              away: awayExpected,
              match: matchExpected,
              formatValue: formatDefault,
            },
            ...(certifiedFouls
              ? {
                  certifiedFouls: {
                    line: certifiedFouls.line,
                    overPercent: certifiedFouls.over_percent,
                    underPercent: certifiedFouls.under_percent,
                  },
                }
              : {}),
          };
        })
        .filter((card): card is CompareCategory => card !== null),
    );

    return base;
  }, [foulsQuery.data, possessionCard, statCards]);
  const perfMetrics = useMemo(
    () => ({
      awayMatchesPlayed: statsQuery.data?.awayStats.matches_played ?? null,
      categoriesCount: categories.length,
      hasPossession: Boolean(possessionCard),
      homeMatchesPlayed: statsQuery.data?.homeStats.matches_played ?? null,
      marketFamily: 'statistics',
      statCardsCount: statCards.length,
    }),
    [
      categories.length,
      possessionCard,
      statCards.length,
      statsQuery.data?.awayStats.matches_played,
      statsQuery.data?.homeStats.matches_played,
    ],
  );
  const perfStatus: MatchPerfStatus = statsQuery.error ? 'error' : isEmpty ? 'empty' : 'success';
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Compare.Perf.Open',
    loading,
    metrics: perfMetrics,
    resetKey: `${props.homeTeamId}:${props.awayTeamId}:${props.leagueId}:statistics`,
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
      isEmpty={isEmpty}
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
                  <View>
                    <Text style={styles.ringTopLabel}>{props.homeTeam.name}</Text>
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
                  <View>
                    <Text style={styles.ringTopLabel}>{props.awayTeam.name}</Text>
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
                {selectedCategory.certifiedFouls ? (
                  <View style={styles.certifiedDetail} testID="compare.v2a.fouls.market">
                    <Text style={styles.certifiedDetailText}>
                      {mc('wave2a.fouls.line', 'U/O {{line}}', {
                        line: selectedCategory.certifiedFouls.line.toFixed(1),
                      })}
                    </Text>
                    <Text style={styles.certifiedDetailText}>
                      {mc('wave2a.fouls.probabilities', 'Over {{over}}% · Under {{under}}%', {
                        over: selectedCategory.certifiedFouls.overPercent.toFixed(1),
                        under: selectedCategory.certifiedFouls.underPercent.toFixed(1),
                      })}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </QueryState>
  );
}
