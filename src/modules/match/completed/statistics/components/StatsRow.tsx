// File: src/modules/match/completed/statistics/components/StatsRow.tsx
// Descrizione: Riga statistica con label, valori home/away e barra comparativa.
// Responsabilità: Presentazione pura; nessuna logica di fetch.
// Utilizzo: <StatsRow item={...} />

// Import librerie di base
import React, { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { STAT_LABEL_FALLBACKS } from '../constants/statDefinitions';
import { ms } from '../i18n/register';
import type { StatItem } from '../types';
import { formatPercent } from '../utils/format';

// Nome e ruolo: StatsRow — componente presentazionale per singola statistica.
// Quando viene usata: per ogni StatItem della lista.
// Note tecniche: calcola ratio per barra e formatta percentuali.
function StatsRowComponent({ item }: { item: StatItem }) {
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
      StyleSheet.create({
        awayValue: {
          color: theme.colors.danger,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.sm,
        },
        barRow: { flexDirection: 'row', height: 12 },
        container: { marginBottom: theme.spacing.md },
        headerRow: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.xs,
        },
        homeValue: {
          color: theme.colors.info,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.sm,
        },
        label: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: theme.fontSizes.sm,
        },
        leftBar: {
          backgroundColor: theme.colors.info,
          borderBottomLeftRadius: theme.radius.sm,
          borderTopLeftRadius: theme.radius.sm,
        },
        rightBar: {
          backgroundColor: theme.colors.danger,
          borderBottomRightRadius: theme.radius.sm,
          borderTopRightRadius: theme.radius.sm,
        },
      }),
    [theme],
  );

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
        <Text style={styles.homeValue}>{leftValue}</Text>
        <Text style={styles.label}>{labelText}</Text>
        <Text style={styles.awayValue}>{rightValue}</Text>
      </View>
      <View style={styles.barRow}>
        <View style={[styles.leftBar, { flex: leftFlex }]} />
        <View style={[styles.rightBar, { flex: rightFlex }]} />
      </View>
    </View>
  );
}

export const StatsRow = memo(StatsRowComponent);
StatsRow.displayName = 'StatsRow';
