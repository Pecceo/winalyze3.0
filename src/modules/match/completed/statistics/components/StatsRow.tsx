// File: src/modules/match/completed/statistics/components/StatsRow.tsx
// Descrizione: Riga statistica con label, valori home/away e barra comparativa.
// Responsabilità: Presentazione pura; nessuna logica di fetch.
// Utilizzo: <StatsRow item={...} />

// Import librerie di base
import React, { memo, useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { STAT_LABEL_FALLBACKS } from '../constants/statDefinitions';
import { ms } from '../i18n/register';
import type { StatItem } from '../types';
import { formatPercent } from '../utils/format';

type StatsRowProps = {
  item: StatItem;
  isCategoryStart?: boolean;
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

// Nome e ruolo: StatsRow — componente presentazionale per singola statistica.
// Quando viene usata: per ogni StatItem della lista.
// Note tecniche: calcola ratio per barra e formatta percentuali.
function StatsRowComponent({ item, isCategoryStart = false }: StatsRowProps) {
  const theme = useAppTheme();
  // Stato e variabili locali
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

  const styles = useMemo(
    () =>
      ({
        awayValue: {
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.sm,
          minWidth: theme.spacing['5xl'],
          textAlign: 'right',
        },
        barRow: {
          alignSelf: 'center',
          flexDirection: 'row',
          height: theme.spacing.xs,
          width: '77%',
        },
        categorySpacer: { marginTop: theme.spacing.sm },
        container: { marginBottom: theme.spacing.xs },
        headerRow: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.sm,
        },
        homeValue: {
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.sm,
          minWidth: theme.spacing['5xl'],
          textAlign: 'left',
        },
        label: {
          color: theme.colors.textSecondary,
          flex: 1,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: theme.fontSizes.xs,
          textAlign: 'center',
        },
        leftBar: {
          borderBottomLeftRadius: theme.radius.sm,
          borderTopLeftRadius: theme.radius.sm,
        },
        rightBar: {
          borderBottomRightRadius: theme.radius.sm,
          borderTopRightRadius: theme.radius.sm,
        },
      }) as const,
    [theme],
  );

  const { homeColor, awayColor, homeBarColor, awayBarColor } = useMemo(() => {
    const base = theme.colors.danger;
    if (item.home === item.away) {
      return {
        homeColor: theme.colors.white,
        awayColor: theme.colors.white,
        homeBarColor: theme.colors.textMuted,
        awayBarColor: theme.colors.textMuted,
      };
    }
    if (HIGHER_IS_BETTER.has(item.key)) {
      const homeWins = item.home > item.away;
      return {
        homeColor: theme.colors.white,
        awayColor: theme.colors.white,
        homeBarColor: homeWins ? theme.colors.success : base,
        awayBarColor: homeWins ? base : theme.colors.success,
      };
    }
    if (LOWER_IS_BETTER.has(item.key)) {
      const homeWins = item.home < item.away;
      return {
        homeColor: theme.colors.white,
        awayColor: theme.colors.white,
        homeBarColor: homeWins ? theme.colors.success : base,
        awayBarColor: homeWins ? base : theme.colors.success,
      };
    }
    return {
      homeColor: theme.colors.white,
      awayColor: theme.colors.white,
      homeBarColor: base,
      awayBarColor: base,
    };
  }, [
    item.away,
    item.home,
    item.key,
    theme.colors.success,
    theme.colors.danger,
    theme.colors.white,
    theme.colors.textMuted,
  ]);

  // Render JSX
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="summary"
      style={[styles.container, isCategoryStart ? styles.categorySpacer : null]}
      testID={`match-statistics-row-${item.key}`}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.homeValue, { color: homeColor }]}>{leftValue}</Text>
        <Text style={styles.label} numberOfLines={1} ellipsizeMode="tail">
          {labelText}
        </Text>
        <Text style={[styles.awayValue, { color: awayColor }]}>{rightValue}</Text>
      </View>
      <View style={styles.barRow}>
        <View style={[styles.leftBar, { flex: leftFlex, backgroundColor: homeBarColor }]} />
        <View style={[styles.rightBar, { flex: rightFlex, backgroundColor: awayBarColor }]} />
      </View>
    </View>
  );
}

export const StatsRow = memo(StatsRowComponent);
StatsRow.displayName = 'StatsRow';
