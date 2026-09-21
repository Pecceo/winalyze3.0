// File: src/modules/match/completed/statistics/components/StatsRow.tsx
// Descrizione: Riga statistica con label, valori home/away e barra comparativa.
// Responsabilità: Presentazione pura; evidenzia il lato migliore (accent) e la traccia neutra.
// Utilizzo: <StatsRow item={...} />

// Import librerie di base
import React, { memo, useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { STAT_LABEL_FALLBACKS } from '../constants/statDefinitions';
import { ms } from '../i18n/register';
import type { StatItem } from '../types';
import { formatPercent, withAlpha } from '../utils/format';

type AppThemeShape = ReturnType<typeof useAppTheme>;

type StatsRowProps = {
  item: StatItem;
};

const HIGHER_IS_BETTER = new Set<StatItem['key']>([
  'possession',
  'shots',
  'shots_on_target',
  'shots_inside',
  'shots_outside',
  'shots_blocked',
  'shots_off',
  'corners',
  'interceptions',
  'throwins',
]);

const LOWER_IS_BETTER = new Set<StatItem['key']>([
  'fouls',
  'tackles',
  'offsides',
  'yellow_cards',
  'red_cards',
  'saves',
]);

function resolveWinner(item: StatItem): 'home' | 'away' | 'tie' {
  if (item.home === item.away) return 'tie';
  if (HIGHER_IS_BETTER.has(item.key)) return item.home > item.away ? 'home' : 'away';
  if (LOWER_IS_BETTER.has(item.key)) return item.home < item.away ? 'home' : 'away';
  return 'tie';
}

// Nome e ruolo: StatsRow — componente presentazionale per singola statistica.
function StatsRowComponent({ item }: StatsRowProps) {
  const theme = useAppTheme();

  const { labelText, leftValue, rightValue, leftFlex, rightFlex, accessibilityLabel } =
    useMemo(() => {
      const total = item.home + item.away;
      const ratio = total > 0 ? item.home / total : 0.5;
      const normalizedLeftFlex = Math.max(1, Math.round(ratio * 100));
      const normalizedRightFlex = Math.max(1, 100 - normalizedLeftFlex);

      const fallbackLabel = STAT_LABEL_FALLBACKS[item.key] ?? item.key;
      const computedLabelText = ms(item.i18nKey, fallbackLabel);
      const computedLeftValue =
        item.kind === 'percent' ? formatPercent(item.home) : String(item.home);
      const computedRightValue =
        item.kind === 'percent' ? formatPercent(item.away) : String(item.away);

      return {
        labelText: computedLabelText,
        leftValue: computedLeftValue,
        rightValue: computedRightValue,
        leftFlex: normalizedLeftFlex,
        rightFlex: normalizedRightFlex,
        accessibilityLabel: `${computedLabelText}: ${computedLeftValue} - ${computedRightValue}`,
      };
    }, [item.away, item.home, item.i18nKey, item.key, item.kind]);

  const winner = resolveWinner(item);
  const neutral = withAlpha(theme.colors.textPrimary, 0.14);
  const homeIsWin = winner === 'home';
  const awayIsWin = winner === 'away';
  const homeBarColor = homeIsWin ? theme.colors.accent : neutral;
  const awayBarColor = awayIsWin ? theme.colors.accent : neutral;

  const cardColor =
    item.key === 'yellow_cards'
      ? theme.colors.warning
      : item.key === 'red_cards'
        ? theme.colors.danger
        : null;

  const styles = useMemo(() => buildStyles(theme), [theme]);

  const renderValue = (value: string, isWin: boolean, side: 'left' | 'right') => (
    <Text
      style={[
        styles.value,
        side === 'left' ? styles.valueLeft : styles.valueRight,
        isWin ? styles.valueWin : winner === 'tie' ? styles.valueTie : styles.valueMuted,
      ]}
      numberOfLines={1}
    >
      {value}
    </Text>
  );

  const cardChip = cardColor ? (
    <View style={[styles.cardChip, { backgroundColor: cardColor }]} />
  ) : null;

  // Render JSX
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="summary"
      style={styles.container}
      testID={`match-statistics-row-${item.key}`}
    >
      <View style={styles.headerRow}>
        <View style={[styles.valueCell, styles.valueCellLeft]}>
          {renderValue(leftValue, homeIsWin, 'left')}
          {cardChip}
        </View>
        <Text style={styles.label} numberOfLines={1} ellipsizeMode="tail">
          {labelText}
        </Text>
        <View style={[styles.valueCell, styles.valueCellRight]}>
          {cardChip}
          {renderValue(rightValue, awayIsWin, 'right')}
        </View>
      </View>
      <View style={styles.barRow}>
        <View style={[styles.barSeg, { flex: leftFlex, backgroundColor: homeBarColor }]} />
        <View style={styles.barGap} />
        <View style={[styles.barSeg, { flex: rightFlex, backgroundColor: awayBarColor }]} />
      </View>
    </View>
  );
}

function buildStyles(theme: AppThemeShape) {
  return {
    barGap: { width: 3 },
    barRow: { alignSelf: 'center', flexDirection: 'row', height: 7, width: '84%' },
    barSeg: { borderRadius: 4 },
    cardChip: { borderRadius: 2, height: 15, width: 11 },
    container: { marginBottom: theme.spacing.md },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    label: {
      color: theme.colors.textMuted,
      flex: 1,
      fontFamily: theme.textVariants.body.fontFamily,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    value: { fontSize: theme.fontSizes.sm },
    valueCell: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      minWidth: theme.spacing['5xl'],
    },
    valueCellLeft: { justifyContent: 'flex-start' },
    valueCellRight: { justifyContent: 'flex-end' },
    valueLeft: { textAlign: 'left' },
    valueMuted: {
      color: theme.colors.textSecondary,
      fontFamily: theme.textVariants.label.fontFamily,
    },
    valueRight: { textAlign: 'right' },
    valueTie: { color: theme.colors.textPrimary, fontFamily: theme.textVariants.label.fontFamily },
    valueWin: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
  } as const;
}

export const StatsRow = memo(StatsRowComponent);
StatsRow.displayName = 'StatsRow';
