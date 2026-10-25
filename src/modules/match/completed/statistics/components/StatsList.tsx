// File: src/modules/match/completed/statistics/components/StatsList.tsx
// Descrizione: Lista virtualizzata delle statistiche: hero possesso + sezioni per categoria.
// Responsabilità: Comporre hero/category-header/row in un'unica lista, mantenendo accessibilità e fallback.
// Utilizzo: Usata da MatchStatisticsTabScreen per visualizzare i dati.

// Import librerie di base
import React, { useCallback, useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';
import { VirtualList } from '@/shared/list/VirtualList';

// Import componenti/moduli interni
import {
  MATCH_STATISTICS_LIST_TEST_ID,
  MATCH_STATISTICS_TITLE_FALLBACK,
  MATCH_STATISTICS_TITLE_I18N_KEY,
} from '../constants/statDefinitions';
import { ms } from '../i18n/register';
import type { StatItem, StatKey } from '../types';
import { formatPercent, withAlpha } from '../utils/format';

import { StatsRow } from './StatsRow';

type AppThemeShape = ReturnType<typeof useAppTheme>;

const CATEGORY_BY_KEY: Record<StatKey, StatCategory> = {
  possession: 'attack',
  shots: 'attack',
  shots_on_target: 'attack',
  shots_inside: 'attack',
  shots_outside: 'attack',
  shots_blocked: 'attack',
  shots_off: 'attack',
  corners: 'attack',
  interceptions: 'build',
  throwins: 'build',
  fouls: 'discipline',
  tackles: 'discipline',
  offsides: 'discipline',
  yellow_cards: 'discipline',
  red_cards: 'discipline',
  saves: 'discipline',
};

type StatCategory = 'attack' | 'build' | 'discipline';
const CATEGORY_ORDER: StatCategory[] = ['attack', 'build', 'discipline'];
const CATEGORY_FALLBACK: Record<StatCategory, string> = {
  attack: 'Attacco',
  build: 'Costruzione',
  discipline: 'Difesa e disciplina',
};

type ListItem =
  | { type: 'hero'; item: StatItem; key: string }
  | { type: 'category'; category: StatCategory; key: string }
  | { type: 'row'; item: StatItem; key: string };

function PossessionHero({
  item,
  styles,
  theme,
}: {
  item: StatItem;
  styles: ReturnType<typeof buildStyles>;
  theme: AppThemeShape;
}) {
  const total = item.home + item.away;
  const ratio = total > 0 ? item.home / total : 0.5;
  const leftFlex = Math.max(1, Math.round(ratio * 100));
  const rightFlex = Math.max(1, 100 - leftFlex);
  const winner = item.home === item.away ? 'tie' : item.home > item.away ? 'home' : 'away';
  const neutral = withAlpha(theme.colors.textPrimary, 0.14);
  const homeColor =
    winner === 'home'
      ? theme.colors.accent
      : winner === 'tie'
        ? theme.colors.textPrimary
        : theme.colors.textSecondary;
  const awayColor =
    winner === 'away'
      ? theme.colors.accent
      : winner === 'tie'
        ? theme.colors.textPrimary
        : theme.colors.textSecondary;

  return (
    <View style={styles.hero}>
      <Text style={styles.heroLabel}>{ms('fields.possession', 'Possesso')}</Text>
      <View style={styles.heroRow}>
        <Text style={[styles.heroBig, { color: homeColor }]}>{formatPercent(item.home)}</Text>
        <Text style={[styles.heroBig, { color: awayColor }]}>{formatPercent(item.away)}</Text>
      </View>
      <View style={styles.heroBar}>
        <View
          style={[
            styles.heroSeg,
            { flex: leftFlex, backgroundColor: winner === 'away' ? neutral : theme.colors.accent },
          ]}
        />
        <View style={styles.barGap} />
        <View
          style={[
            styles.heroSeg,
            { flex: rightFlex, backgroundColor: winner === 'home' ? neutral : theme.colors.accent },
          ]}
        />
      </View>
    </View>
  );
}

export function StatsList({ data }: { data: StatItem[] }) {
  const matchScroll = useMatchTabScroll('statistics');
  const theme = useAppTheme();
  const accessibilityLabel = ms(MATCH_STATISTICS_TITLE_I18N_KEY, MATCH_STATISTICS_TITLE_FALLBACK);
  const styles = useMemo(() => buildStyles(theme), [theme]);

  const listData = useMemo<ListItem[]>(() => {
    const items: ListItem[] = [];
    const possession = data.find((item) => item.key === 'possession');
    if (possession) {
      items.push({ type: 'hero', item: possession, key: 'hero-possession' });
    }
    const rest = data.filter((item) => item.key !== 'possession');
    for (const category of CATEGORY_ORDER) {
      const categoryItems = rest.filter((item) => CATEGORY_BY_KEY[item.key] === category);
      if (categoryItems.length === 0) continue;
      items.push({ type: 'category', category, key: `category-${category}` });
      for (const item of categoryItems) {
        items.push({ type: 'row', item, key: `row-${item.key}` });
      }
    }
    return items;
  }, [data]);

  const renderItem = useCallback(
    ({ item }: { item: ListItem; index: number }) => {
      if (item.type === 'hero') {
        return <PossessionHero item={item.item} styles={styles} theme={theme} />;
      }
      if (item.type === 'category') {
        return (
          <Text style={styles.categoryHeader}>
            {ms(`categories.${item.category}`, CATEGORY_FALLBACK[item.category])}
          </Text>
        );
      }
      return <StatsRow item={item.item} />;
    },
    [styles, theme],
  );

  const keyExtractor = useCallback((item: ListItem) => item.key, []);
  const estimatedItemSize = useMemo(() => Math.round(theme.spacing['5xl']), [theme.spacing]);

  // Render JSX
  return (
    <VirtualList<ListItem>
      {...matchScroll}
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="list"
      contentContainerStyle={styles.content}
      data={listData}
      estimatedItemSize={estimatedItemSize}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      testID={MATCH_STATISTICS_LIST_TEST_ID}
    />
  );
}

function buildStyles(theme: AppThemeShape) {
  return {
    barGap: { width: 3 },
    categoryHeader: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.md,
      textTransform: 'uppercase',
    },
    content: {
      backgroundColor: theme.colors.transparent,
      paddingBottom: theme.spacing.xl,
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.xs,
    },
    hero: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    heroBar: { flexDirection: 'row', height: 9 },
    heroBig: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes['2xl'] },
    heroLabel: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    heroRow: {
      alignItems: 'baseline',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    heroSeg: { borderRadius: 5 },
  } as const;
}
