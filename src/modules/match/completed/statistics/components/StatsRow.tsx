// File: src/modules/match/completed/statistics/components/StatsRow.tsx
// Descrizione: Riga statistica con label, valori home/away e barra comparativa.
// Responsabilità: Presentazione pura; nessuna logica di fetch.
// Utilizzo: <StatsRow item={...} />

// Import librerie di base
import React, { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import stili o tema
import { matchStatisticsTokens } from '@/core/theme/tokens';

import { STAT_LABEL_FALLBACKS } from '../constants/statDefinitions';
import { ms } from '../i18n/register';
import type { StatItem } from '../types';
import { formatPercent } from '../utils/format';

// Nome e ruolo: StatsRow — componente presentazionale per singola statistica.
// Quando viene usata: per ogni StatItem della lista.
// Note tecniche: calcola ratio per barra e formatta percentuali.
function StatsRowComponent({ item }: { item: StatItem }) {
  // Stato e variabili locali
  const { labelText, leftValue, rightValue, leftFlex, rightFlex, accessibilityLabel } = useMemo(() => {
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

const styles = StyleSheet.create({
  awayValue: {
    color: matchStatisticsTokens.colors.away,
    fontSize: matchStatisticsTokens.typography.valueSize,
    fontWeight: matchStatisticsTokens.typography.valueWeight,
  },
  barRow: { flexDirection: 'row', height: matchStatisticsTokens.bars.height },
  container: { marginBottom: matchStatisticsTokens.spacing.md },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: matchStatisticsTokens.spacing.xs,
  },
  homeValue: {
    color: matchStatisticsTokens.colors.home,
    fontSize: matchStatisticsTokens.typography.valueSize,
    fontWeight: matchStatisticsTokens.typography.valueWeight,
  },
  label: {
    color: matchStatisticsTokens.colors.text,
    fontSize: matchStatisticsTokens.typography.labelSize,
    fontWeight: matchStatisticsTokens.typography.labelWeight,
  },
  leftBar: {
    backgroundColor: matchStatisticsTokens.colors.home,
    borderBottomLeftRadius: matchStatisticsTokens.radius.sm,
    borderTopLeftRadius: matchStatisticsTokens.radius.sm,
  },
  rightBar: {
    backgroundColor: matchStatisticsTokens.colors.away,
    borderBottomRightRadius: matchStatisticsTokens.radius.sm,
    borderTopRightRadius: matchStatisticsTokens.radius.sm,
  },
});
