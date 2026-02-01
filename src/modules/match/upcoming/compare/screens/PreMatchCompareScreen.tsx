// File: src/modules/match/upcoming/compare/screens/PreMatchCompareScreen.tsx
// Descrizione: Schermata del confronto pre-partita (thin screen, orchestration only).
// Responsabilità: Collegare hook e componenti presentazionali, senza logica di dominio.
// Utilizzo: Invocata dalla route/tab per mostrare il confronto tra squadre.

// Import librerie di base
import { Image } from 'expo-image';
import { ChevronsLeft, ChevronsRight } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, type ImageSourcePropType, View } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isMatchPreMatchCompareEnabled } from '@/core/flags';
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { Text, useAppTheme } from '@/core/theme';
// Import componenti/moduli interni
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
import { useCompareFilters } from '../hooks/useCompareFilters';
import { usePreMatchCompare } from '../hooks/usePreMatchCompare';
import { mc, registerMatchCompareI18n } from '../i18n/register';
import { useCompareStatsQuery } from '../services/queries';
import type { FilterMode } from '../types/filters';
import { expected, toSafeNumber } from '../utils/expected';
import { toFixed1 } from '../utils/format';

const FILTER_MODE_OPTIONS: FilterMode[] = ['tutte', 'ultime5', 'ultime10'];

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

type CategoryBar = {
  label: string;
  homeValue: number;
  awayValue: number;
  formatValue?: (value: number) => string;
};

type CategoryExpected = {
  home: number;
  away: number;
  match: number;
  formatValue?: (value: number) => string;
};

type CompareCategory = {
  id: keyof typeof CATEGORY_IMAGES;
  title: string;
  image: ImageSourcePropType;
  bars: CategoryBar[];
  expected: CategoryExpected | null;
};

export type PreMatchCompareScreenProps = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  homeTeam: { name: string; logo: string };
  awayTeam: { name: string; logo: string };
};

const formatDefault = (value: number) => toFixed1(value);
const formatPercent = (value: number) => `${toFixed1(value)}%`;

// Nome e ruolo: PreMatchCompareScreen — orchestratore (thin) della UI di confronto pre-partita.
// Quando viene usato: route/tab pre-match nella sezione match upcoming.
// Note tecniche: delega logica ai hook, usa token per UI e i18n per copy.
export function PreMatchCompareScreen(props: PreMatchCompareScreenProps) {
  registerMatchCompareI18n();
  const theme = useAppTheme();
  const storySize = Math.round(theme.spacing['6xl']);
  const storyImageSize = Math.round(storySize * 0.9);
  const ringSpacing = Math.round(theme.spacing.sm);
  const styles = StyleSheet.create({
    barBlock: { marginBottom: theme.spacing.lg },
    barFill: { height: '100%' },
    barHeaderRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xs,
    },
    barLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
    },
    barTrack: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      height: Math.max(8, Math.round(theme.spacing.xs)),
      overflow: 'hidden',
    },
    barValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    barsBlock: { marginTop: theme.spacing.md },
    categoryHeaderRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.sm,
    },
    categoryTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
      letterSpacing: 1.4,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    categoryTitleWrap: { alignItems: 'center', flex: 1, gap: theme.spacing.xs },
    categoryUnderline: {
      backgroundColor: theme.colors.accent,
      borderRadius: 999,
      height: 2,
      width: '35%',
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
    expectedTitle: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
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
  const featureEnabled = isMatchPreMatchCompareEnabled();

  const { filters, setFilterMode } = useCompareFilters({
    filterMode: { defaultValue: 'tutte', options: FILTER_MODE_OPTIONS },
  });
  const filterMode = filters.filterMode;

  const statsQuery = useCompareStatsQuery({
    ...props,
    filterMode,
    enabled: featureEnabled,
  });

  const { loading, errorMessage, statCards, possessionCard, isEmpty } = usePreMatchCompare({
    ...props,
    filterMode,
    setFilterMode,
    stats: statsQuery.data,
    isLoading: statsQuery.isLoading,
    isFetching: statsQuery.isFetching,
    error: statsQuery.error ?? null,
    enabled: featureEnabled,
  });

  const categories = useMemo<CompareCategory[]>(() => {
    const base: CompareCategory[] = [];
    if (possessionCard) {
      const homeFor = toSafeNumber(possessionCard.homeValue);
      const awayFor = toSafeNumber(possessionCard.awayValue);
      const homeAgainst = Math.max(0, 100 - homeFor);
      const awayAgainst = Math.max(0, 100 - awayFor);
      const homeExpected = expected(homeFor, awayAgainst);
      const awayExpected = expected(awayFor, homeAgainst);
      const matchExpected = homeExpected + awayExpected;
      base.push({
        id: 'possession',
        title: possessionCard.title,
        image: CATEGORY_IMAGES.possession,
        bars: [
          {
            label: mc('labels.possession', 'Possesso'),
            homeValue: homeFor,
            awayValue: awayFor,
            formatValue: formatPercent,
          },
        ],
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
          const homeExpected = expected(card.homeFor, card.awayAgainst);
          const awayExpected = expected(card.awayFor, card.homeAgainst);
          const matchExpected = homeExpected + awayExpected;
          return {
            id: key,
            title: card.title,
            image: CATEGORY_IMAGES[key],
            bars: [
              {
                label: card.forLabel,
                homeValue: card.homeFor,
                awayValue: card.awayFor,
                formatValue: formatDefault,
              },
              {
                label: card.againstLabel,
                homeValue: card.homeAgainst,
                awayValue: card.awayAgainst,
                formatValue: formatDefault,
              },
            ],
            expected: {
              home: homeExpected,
              away: awayExpected,
              match: matchExpected,
              formatValue: formatDefault,
            },
          };
        })
        .filter((card): card is CompareCategory => card !== null),
    );

    return base;
  }, [possessionCard, statCards]);

  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (selectedIndex >= categories.length) {
      setSelectedIndex(0);
    }
  }, [categories.length, selectedIndex]);

  const handleSelectCategory = useCallback((index: number) => {
    setSelectedIndex(index);
  }, []);

  const handlePrevCategory = useCallback(() => {
    if (!categories.length) return;
    setSelectedIndex((prev) => (prev - 1 + categories.length) % categories.length);
  }, [categories.length]);

  const handleNextCategory = useCallback(() => {
    if (!categories.length) return;
    setSelectedIndex((prev) => (prev + 1) % categories.length);
  }, [categories.length]);

  const selectedCategory = categories[selectedIndex];

  useEffect(() => {
    if (!featureEnabled) {
      logger.info('Match.PreMatch.Compare.Disabled', {
        leagueId: props.leagueId,
        homeTeamId: props.homeTeamId,
        awayTeamId: props.awayTeamId,
      });
      track('Match.PreMatch.Compare.Disabled', {
        leagueId: props.leagueId,
        homeTeamId: props.homeTeamId,
        awayTeamId: props.awayTeamId,
      });
    }
  }, [featureEnabled, props.awayTeamId, props.homeTeamId, props.leagueId]);

  if (!featureEnabled) {
    return (
      <View style={styles.centered}>
        <AppEmptyState title={mc('disabled', 'Confronto temporaneamente disabilitato')} />
      </View>
    );
  }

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
              'Prova a cambiare filtro o ricarica per vedere se arrivano nuovi dati.',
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
                  onPress={() => handleSelectCategory(index)}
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

              <View style={styles.categoryTitleWrap}>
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

            <View style={styles.barsBlock}>
              {selectedCategory.bars.map((bar) => {
                const homeValue = toSafeNumber(bar.homeValue);
                const awayValue = toSafeNumber(bar.awayValue);
                const total = homeValue + awayValue;
                const homeFlex = total > 0 ? homeValue / total : 0.5;
                const awayFlex = total > 0 ? awayValue / total : 0.5;
                const formatValue = bar.formatValue ?? formatDefault;
                return (
                  <View key={bar.label} style={styles.barBlock}>
                    <View style={styles.barHeaderRow}>
                      <Text style={styles.barValue}>{formatValue(homeValue)}</Text>
                      <Text style={styles.barLabel}>{bar.label}</Text>
                      <Text style={styles.barValue}>{formatValue(awayValue)}</Text>
                    </View>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { flex: homeFlex, backgroundColor: theme.colors.accent },
                        ]}
                      />
                      <View
                        style={[
                          styles.barFill,
                          { flex: awayFlex, backgroundColor: theme.colors.danger },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>

            {selectedCategory.expected ? (
              <View style={styles.expectedSection}>
                <Text style={styles.expectedTitle}>
                  {mc('labels.expectedValues', 'Valori Attesi')}
                </Text>
                <View style={styles.expectedRow}>
                  <ExpectedRing
                    color={theme.colors.accent}
                    label={mc('expected.team', '{{stat}} attesi {{team}}', {
                      stat: selectedCategory.title,
                      team: props.homeTeam.name,
                    })}
                    maxValue={Math.max(selectedCategory.expected.match, 1)}
                    trackColor={theme.colors.surfaceAlt}
                    value={selectedCategory.expected.home}
                    {...(selectedCategory.expected.formatValue
                      ? { valueFormatter: selectedCategory.expected.formatValue }
                      : {})}
                  />
                  <ExpectedRing
                    color={theme.colors.danger}
                    label={mc('expected.team', '{{stat}} attesi {{team}}', {
                      stat: selectedCategory.title,
                      team: props.awayTeam.name,
                    })}
                    maxValue={Math.max(selectedCategory.expected.match, 1)}
                    trackColor={theme.colors.surfaceAlt}
                    value={selectedCategory.expected.away}
                    {...(selectedCategory.expected.formatValue
                      ? { valueFormatter: selectedCategory.expected.formatValue }
                      : {})}
                  />
                </View>
                <View style={styles.expectedRowSingle}>
                  <ExpectedRing
                    color={theme.colors.accent}
                    label={mc('expected.match', "{{stat}} attesi nell'incontro", {
                      stat: selectedCategory.title,
                    })}
                    maxValue={Math.max(selectedCategory.expected.match, 1)}
                    trackColor={theme.colors.surfaceAlt}
                    value={selectedCategory.expected.match}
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
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </QueryState>
  );
}
