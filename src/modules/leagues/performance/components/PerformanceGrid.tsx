// File: src/modules/leagues/performance/components/PerformanceGrid.tsx
// Descrizione: Griglia Rendimenti a "heatmap": righe = squadre, colonne = metriche della
//   categoria attiva; ogni cella è colorata in base al rank in campionato (verde→rosso).
//   Header di colonna ordinabili, badge "poche partite", selezione fino a 2 squadre.
// Responsabilità: Presentazionale su TeamStats + PerfCategory + stato ordinamento.
// Utilizzo: <PerformanceGrid rows category sortColumnKey bestFirst onSortChange isSelected onToggleTeam />

import React, { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';
import {
  computeColumnRanks,
  isLowSample,
  sortByColumn,
  type GridColumn,
  type HeatTier,
  type PerfCategory,
} from '../utils/grid';

const CELL_WIDTH = 50;

function withAlpha(color: string, alpha: number): string {
  if (color.startsWith('#') && color.length >= 7) {
    const red = parseInt(color.slice(1, 3), 16);
    const green = parseInt(color.slice(3, 5), 16);
    const blue = parseInt(color.slice(5, 7), 16);
    return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
  }
  return color;
}

function heatColors(
  tier: HeatTier,
  theme: ReturnType<typeof useAppTheme>,
): { bg: string; text: string } {
  switch (tier) {
    case 'top':
      return { bg: withAlpha(theme.colors.success, 0.22), text: theme.colors.success };
    case 'high':
      return { bg: withAlpha(theme.colors.success, 0.1), text: theme.colors.textPrimary };
    case 'low':
      return { bg: withAlpha(theme.colors.warning, 0.16), text: theme.colors.textPrimary };
    case 'bottom':
      return { bg: withAlpha(theme.colors.danger, 0.16), text: theme.colors.danger };
    case 'mid':
    default:
      return { bg: theme.colors.transparent, text: theme.colors.textSecondary };
  }
}

function teamName(name: string | null | undefined): string {
  const trimmed = name?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : lp('unknown', 'Sconosciuto');
}

export const PerformanceGrid = memo(function PerformanceGrid({
  rows,
  category,
  sortColumnKey,
  bestFirst,
  onSortChange,
  isSelected,
  onToggleTeam,
}: {
  rows: TeamStats[];
  category: PerfCategory;
  sortColumnKey: string;
  bestFirst: boolean;
  onSortChange: (columnKey: string) => void;
  isSelected: (teamId: string) => boolean;
  onToggleTeam: (teamId: string) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      headerRow: ViewStyle;
      teamHeaderCell: ViewStyle;
      teamHeaderText: TextStyle;
      colHeader: ViewStyle;
      colHeaderText: TextStyle;
      colHeaderTextActive: TextStyle;
      colArrow: TextStyle;
      row: ViewStyle;
      rowSelected: ViewStyle;
      rowContent: ViewStyle;
      teamCell: ViewStyle;
      logo: ImageStyle;
      logoPlaceholder: ViewStyle;
      logoPlaceholderText: TextStyle;
      nameWrap: ViewStyle;
      name: TextStyle;
      lowDot: ViewStyle;
      cell: ViewStyle;
      cellValue: TextStyle;
      hint: TextStyle;
    } = {
      headerRow: {
        alignItems: 'center',
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.sm,
        paddingBottom: theme.spacing.xs,
      },
      teamHeaderCell: { flex: 1 },
      teamHeaderText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
        letterSpacing: 0.3,
        textTransform: 'uppercase',
      },
      colHeader: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: 2,
        justifyContent: 'center',
        width: CELL_WIDTH,
      },
      colHeaderText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
        textAlign: 'center',
      },
      colHeaderTextActive: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
      colArrow: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
      },
      row: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: 5,
        overflow: 'hidden',
      },
      rowSelected: { borderColor: theme.colors.accent },
      rowContent: {
        alignItems: 'center',
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
      },
      teamCell: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        minWidth: 0,
      },
      logo: { height: 22, width: 22 },
      logoPlaceholder: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.borderRadii.sm,
        height: 22,
        justifyContent: 'center',
        width: 22,
      },
      logoPlaceholderText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
      },
      nameWrap: { flex: 1, minWidth: 0 },
      name: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      lowDot: {
        backgroundColor: theme.colors.warning,
        borderRadius: 3,
        height: 6,
        width: 6,
      },
      cell: {
        alignItems: 'center',
        borderRadius: theme.borderRadii.sm,
        justifyContent: 'center',
        paddingVertical: theme.spacing.xs,
        width: CELL_WIDTH,
      },
      cellValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      hint: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        marginTop: theme.spacing.sm,
        textAlign: 'center',
      },
    };
    return next;
  }, [theme]);

  const columns = category.columns;

  const activeColumn = useMemo<GridColumn>(
    () => columns.find((col) => col.key === sortColumnKey) ?? columns[0]!,
    [columns, sortColumnKey],
  );

  const sortedRows = useMemo(
    () => sortByColumn(rows, activeColumn, bestFirst),
    [rows, activeColumn, bestFirst],
  );

  // Rank/heat per ogni colonna (indipendente dall'ordinamento delle righe).
  const ranksByColumn = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeColumnRanks>>();
    columns.forEach((col) => map.set(col.key, computeColumnRanks(rows, col)));
    return map;
  }, [columns, rows]);

  return (
    <View testID="league.performance.grid">
      <View style={styles.headerRow}>
        <View style={styles.teamHeaderCell}>
          <Text style={styles.teamHeaderText}>{lp('grid.team', 'Squadra')}</Text>
        </View>
        {columns.map((col) => {
          const active = col.key === activeColumn.key;
          const descending = col.higherIsBetter ? bestFirst : !bestFirst;
          return (
            <Pressable
              key={col.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={col.title}
              onPress={() => onSortChange(col.key)}
              style={styles.colHeader}
              testID={`league.performance.col.${col.key}`}
            >
              <Text style={[styles.colHeaderText, active ? styles.colHeaderTextActive : null]}>
                {col.shortTitle}
              </Text>
              {active ? <Text style={styles.colArrow}>{descending ? '↓' : '↑'}</Text> : null}
            </Pressable>
          );
        })}
      </View>

      {sortedRows.map((row) => {
        const teamId = row.team_id;
        const selected = isSelected(teamId);
        const logo = row.team?.logo ?? null;
        const displayName = teamName(row.team?.name);
        const lowSample = isLowSample(row);
        return (
          <View key={teamId} style={[styles.row, selected ? styles.rowSelected : null]}>
            <TouchableRipple
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={displayName}
              onPress={() => onToggleTeam(teamId)}
              testID={`league.performance.row.${teamId}`}
            >
              <View style={styles.rowContent}>
                <View style={styles.teamCell}>
                  {logo ? (
                    <Image
                      source={{ uri: logo }}
                      style={styles.logo}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                    />
                  ) : (
                    <View style={styles.logoPlaceholder}>
                      <Text style={styles.logoPlaceholderText}>
                        {displayName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.nameWrap}>
                    <Text style={styles.name} numberOfLines={1}>
                      {displayName}
                    </Text>
                  </View>
                  {lowSample ? (
                    <View
                      style={styles.lowDot}
                      testID={`league.performance.lowsample.${teamId}`}
                      accessibilityLabel={lp('grid.lowSample', 'Poche partite giocate')}
                    />
                  ) : null}
                </View>
                {columns.map((col) => {
                  const rank = ranksByColumn.get(col.key)?.get(teamId);
                  const heat = heatColors(rank?.tier ?? 'mid', theme);
                  const cellBg: ViewStyle = { backgroundColor: heat.bg };
                  const valueColor: TextStyle = { color: heat.text };
                  return (
                    <View key={col.key} style={[styles.cell, cellBg]}>
                      <Text style={[styles.cellValue, valueColor]}>
                        {col.format(col.getValue(row))}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </TouchableRipple>
          </View>
        );
      })}

      <Text style={styles.hint}>
        {lp('grid.hint', 'Tocca una colonna per ordinare · tocca 2 squadre per confrontarle')}
      </Text>
    </View>
  );
});

PerformanceGrid.displayName = 'PerformanceGrid';
