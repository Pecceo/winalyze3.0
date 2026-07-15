// File: src/modules/leagues/performance/components/ComparisonStrip.tsx
// Descrizione: Strip di confronto tra le (max 2) squadre selezionate sulla metrica attiva.
// Responsabilità: Presentazionale; mostra hint con 0/1 selezioni e il confronto con 2.
// Utilizzo: Sopra la classifica in PerformanceScreen.

import { X } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';
import { getMetricValues, type MetricDef } from '../utils/metrics';

function teamLabel(name: string | null | undefined): string {
  const trimmed = name?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : lp('unknown', 'Sconosciuto');
}

export const ComparisonStrip = memo(function ComparisonStrip({
  teams,
  metric,
  onReset,
}: {
  teams: TeamStats[];
  metric: MetricDef;
  onReset: () => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      hint: TextStyle;
      metricLabel: TextStyle;
      resetButton: ViewStyle;
      side: ViewStyle;
      sideName: TextStyle;
      sideValue: TextStyle;
      sideValueMuted: TextStyle;
      topRow: ViewStyle;
      valuesRow: ViewStyle;
      vs: TextStyle;
    } = {
      card: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.accent,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: theme.spacing.md,
        padding: theme.spacing.md,
      },
      hint: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        marginBottom: theme.spacing.sm,
        textAlign: 'center',
      },
      metricLabel: {
        color: theme.colors.textMuted,
        fontSize: theme.fontSizes.xs,
      },
      resetButton: {
        alignItems: 'center',
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        height: 26,
        justifyContent: 'center',
        width: 26,
      },
      side: { alignItems: 'center', flex: 1 },
      sideName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      sideValue: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
        marginTop: 2,
      },
      sideValueMuted: {
        color: theme.colors.textSecondary,
      },
      topRow: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.xs,
      },
      valuesRow: {
        alignItems: 'center',
        flexDirection: 'row',
      },
      vs: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        marginHorizontal: theme.spacing.sm,
      },
    };
    return next;
  }, [theme]);

  if (teams.length === 0) return null;

  const [teamA, teamB] = teams;
  if (!teamA) return null;

  if (!teamB) {
    return (
      <View style={styles.card} testID="performance-compare-hint">
        <Text style={styles.hint}>
          {lp('compare.selectSecond', 'Seleziona una seconda squadra per il confronto')}
        </Text>
        <View style={styles.valuesRow}>
          <View style={styles.side}>
            <Text style={styles.sideName} numberOfLines={1}>
              {teamLabel(teamA.team?.name)}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={lp('compare.reset', 'Azzera selezione')}
            onPress={onReset}
            style={styles.resetButton}
            testID="performance-compare-reset"
          >
            <X size={14} color={theme.colors.textSecondary} />
          </Pressable>
        </View>
      </View>
    );
  }

  const valuesA = getMetricValues(teamA, metric);
  const valuesB = getMetricValues(teamB, metric);
  const useTotal = metric.againstKey !== null;
  const valueA = useTotal ? valuesA.total : valuesA.forValue;
  const valueB = useTotal ? valuesB.total : valuesB.forValue;
  const aLeads = valueA >= valueB;

  return (
    <View style={styles.card} testID="performance-compare-strip">
      <View style={styles.topRow}>
        <Text style={styles.metricLabel} numberOfLines={1}>
          {metric.title}
          {useTotal ? ` · ${lp('compare.totalPerMatch', 'totale/partita')}` : ''}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={lp('compare.reset', 'Azzera selezione')}
          onPress={onReset}
          style={styles.resetButton}
          testID="performance-compare-reset"
        >
          <X size={14} color={theme.colors.textSecondary} />
        </Pressable>
      </View>
      <View style={styles.valuesRow}>
        <View style={styles.side}>
          <Text style={styles.sideName} numberOfLines={1}>
            {teamLabel(teamA.team?.name)}
          </Text>
          <Text style={[styles.sideValue, aLeads ? null : styles.sideValueMuted]}>
            {metric.format(valueA)}
          </Text>
        </View>
        <Text style={styles.vs}>{lp('compare.vs', 'vs')}</Text>
        <View style={styles.side}>
          <Text style={styles.sideName} numberOfLines={1}>
            {teamLabel(teamB.team?.name)}
          </Text>
          <Text style={[styles.sideValue, aLeads ? styles.sideValueMuted : null]}>
            {metric.format(valueB)}
          </Text>
        </View>
      </View>
    </View>
  );
});

ComparisonStrip.displayName = 'ComparisonStrip';
