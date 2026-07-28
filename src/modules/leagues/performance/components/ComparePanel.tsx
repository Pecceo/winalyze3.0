// File: src/modules/leagues/performance/components/ComparePanel.tsx
// Descrizione: Pannello di confronto 1-vs-1 tra le (max 2) squadre selezionate, sulle colonne
//   della categoria attiva: per ogni voce evidenzia il valore migliore (secondo la direzione).
// Responsabilità: Presentazionale; hint con 0/1 selezioni, confronto per riga con 2.
// Utilizzo: Sopra la griglia in PerformanceScreen.

import { X } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';
import type { PerfCategory } from '../utils/grid';

function teamLabel(name: string | null | undefined): string {
  const trimmed = name?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : lp('unknown', 'Sconosciuto');
}

export const ComparePanel = memo(function ComparePanel({
  teams,
  category,
  onReset,
}: {
  teams: TeamStats[];
  category: PerfCategory;
  onReset: () => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      topRow: ViewStyle;
      teamName: TextStyle;
      teamNameRight: TextStyle;
      resetButton: ViewStyle;
      hint: TextStyle;
      colRow: ViewStyle;
      colLabel: TextStyle;
      side: ViewStyle;
      sideRight: ViewStyle;
      valueBase: TextStyle;
      valueWin: TextStyle;
      valueLose: TextStyle;
      valueTie: TextStyle;
    } = {
      card: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.accent,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: theme.spacing.md,
        padding: theme.spacing.md,
      },
      topRow: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
      },
      teamName: {
        color: theme.colors.textPrimary,
        flex: 1,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      },
      teamNameRight: { textAlign: 'right' },
      resetButton: {
        alignItems: 'center',
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        height: 26,
        justifyContent: 'center',
        marginHorizontal: theme.spacing.sm,
        width: 26,
      },
      hint: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      colRow: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: theme.spacing.xs,
      },
      colLabel: {
        color: theme.colors.textMuted,
        flex: 1,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      side: { flex: 1 },
      sideRight: { alignItems: 'flex-end' },
      valueBase: {
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      valueWin: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
      valueLose: { color: theme.colors.textSecondary },
      valueTie: { color: theme.colors.textPrimary },
    };
    return next;
  }, [theme]);

  if (teams.length === 0) return null;

  const [teamA, teamB] = teams;
  if (!teamA) return null;

  if (!teamB) {
    return (
      <View style={styles.card} testID="performance-compare-hint">
        <View style={styles.topRow}>
          <Text style={styles.teamName} numberOfLines={1}>
            {teamLabel(teamA.team?.name)}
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
        <Text style={styles.hint}>
          {lp('compare.selectSecond', 'Seleziona una seconda squadra per il confronto')}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card} testID="performance-compare-panel">
      <View style={styles.topRow}>
        <Text style={styles.teamName} numberOfLines={1}>
          {teamLabel(teamA.team?.name)}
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
        <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>
          {teamLabel(teamB.team?.name)}
        </Text>
      </View>

      {category.columns.map((col) => {
        const valueA = col.getValue(teamA);
        const valueB = col.getValue(teamB);
        const bothAvailable = valueA !== null && valueB !== null;
        const tie = valueA === valueB;
        const aWins =
          valueA !== null &&
          (valueB === null ||
            (bothAvailable && !tie && (col.higherIsBetter ? valueA > valueB : valueA < valueB)));
        const bWins =
          valueB !== null &&
          (valueA === null ||
            (bothAvailable && !tie && (col.higherIsBetter ? valueB > valueA : valueB < valueA)));
        const styleA = tie ? styles.valueTie : aWins ? styles.valueWin : styles.valueLose;
        const styleB = tie ? styles.valueTie : bWins ? styles.valueWin : styles.valueLose;
        return (
          <View key={col.key} style={styles.colRow}>
            <View style={styles.side}>
              <Text style={[styles.valueBase, styleA]}>{col.format(valueA)}</Text>
            </View>
            <Text style={styles.colLabel} numberOfLines={1}>
              {col.shortTitle}
            </Text>
            <View style={[styles.side, styles.sideRight]}>
              <Text style={[styles.valueBase, styleB]}>{col.format(valueB)}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
});

ComparePanel.displayName = 'ComparePanel';
