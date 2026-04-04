// File: src/modules/leagues/referee/components/RefereeTable.tsx
// Descrizione: Tabella ordinabile degli arbitri con righe opzionalmente navigabili.
// Responsabilità: Renderizzare header e righe, gestire sort UI e l'eventuale press su arbitro.
// Utilizzo: inclusa in RefereeScreen.

// Import librerie di base
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  useWindowDimensions,
  View,
} from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Import helper/utilità
import { Text, useAppTheme } from '@/core/theme';

import { rf } from '../i18n/register';
import type {
  LeagueAverages,
  Referee,
  RefereeResults,
  RefereeResultsMap,
  RefereeViewMode,
  SortColumn,
  SortDirection,
} from '../types';

type RefereeTableProps = {
  referees: Referee[];
  averages: LeagueAverages;
  resultsByReferee: RefereeResultsMap;
  resultsAverages: RefereeResults;
  leagueName?: string | null;
  viewMode: RefereeViewMode;
  sortColumn: SortColumn;
  sortDirection: SortDirection;
  onSort: (column: SortColumn) => void;
  onPressReferee?: (id: string) => void;
  refreshing?: boolean;
  onRefresh?: () => void;
};

const fallbackLabels: Record<SortColumn, string> = {
  matchesCount: 'Partite',
  avgFoulsPerMatch: 'Falli',
  avgYellowCardsPerMatch: 'Gialli',
  avgRedCardsPerMatch: 'Rossi',
  homeWinPct: '% Vittoria Casa',
  drawPct: 'Pareggio',
  awayWinPct: '% Vittoria Trasferta',
};

export function RefereeTable({
  referees,
  averages,
  resultsByReferee,
  resultsAverages,
  leagueName,
  viewMode,
  sortColumn,
  sortDirection,
  onSort,
  onPressReferee,
  refreshing,
  onRefresh,
}: RefereeTableProps) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const tableScale = 1;
  const densityScale = Math.min(1, width / 390);
  const fontScale = densityScale * tableScale;
  const containerWidth = Math.max(0, width - theme.spacing.lg * 2);
  const contentWidth = Math.max(0, containerWidth - theme.spacing.sm * 2);
  const scaledContentWidth = Math.max(0, contentWidth * tableScale);
  const nameColWidth = Math.round(scaledContentWidth * 0.45);
  const valueCols = 4;
  const valueColWidth = Math.max(0, Math.floor((scaledContentWidth - nameColWidth) / valueCols));
  const arrowSize = Math.round(theme.fontSizes.xs * fontScale);
  const headerFontSize = Math.round(theme.fontSizes.xs * 0.95 * fontScale);
  const cellFontSize = Math.round(theme.fontSizes.sm * 0.9 * fontScale);
  const columns = useMemo(() => {
    if (viewMode === 'results') {
      return [
        { key: 'matchesCount', label: 'table.matches', width: valueColWidth },
        { key: 'homeWinPct', label: 'table.homeWinPct', width: valueColWidth },
        { key: 'drawPct', label: 'table.drawPct', width: valueColWidth },
        { key: 'awayWinPct', label: 'table.awayWinPct', width: valueColWidth },
      ] as const;
    }
    return [
      { key: 'matchesCount', label: 'table.matches', width: valueColWidth },
      { key: 'avgFoulsPerMatch', label: 'table.fouls', width: valueColWidth },
      { key: 'avgYellowCardsPerMatch', label: 'table.yellow', width: valueColWidth },
      { key: 'avgRedCardsPerMatch', label: 'table.red', width: valueColWidth },
    ] as const;
  }, [valueColWidth, viewMode]);
  const averagesByColumn = useMemo(() => {
    if (viewMode === 'results') {
      return {
        matchesCount: undefined,
        avgFoulsPerMatch: undefined,
        avgYellowCardsPerMatch: undefined,
        avgRedCardsPerMatch: undefined,
        homeWinPct: resultsAverages.homeWinPct,
        drawPct: resultsAverages.drawPct,
        awayWinPct: resultsAverages.awayWinPct,
      } as Record<SortColumn, number | undefined>;
    }
    return {
      matchesCount: undefined,
      avgFoulsPerMatch: averages.fouls,
      avgYellowCardsPerMatch: averages.yellowCards,
      avgRedCardsPerMatch: averages.redCards,
      homeWinPct: undefined,
      drawPct: undefined,
      awayWinPct: undefined,
    } as Record<SortColumn, number | undefined>;
  }, [averages, resultsAverages, viewMode]);
  const averageLabel = leagueName?.trim() || rf('averages.title', 'Media del Campionato');
  const getHeatColor = useMemo(() => {
    const parseHex = (hex: string) => {
      const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      if (!match) return null;
      const [, rHex, gHex, bHex] = match;
      if (!rHex || !gHex || !bHex) return null;
      return {
        r: parseInt(rHex, 16),
        g: parseInt(gHex, 16),
        b: parseInt(bHex, 16),
      };
    };
    const mix = (from: string, to: string, t: number) => {
      const start = parseHex(from);
      const end = parseHex(to);
      if (!start || !end) return null;
      const clamp = Math.max(0, Math.min(1, t));
      const r = Math.round(start.r + (end.r - start.r) * clamp);
      const g = Math.round(start.g + (end.g - start.g) * clamp);
      const b = Math.round(start.b + (end.b - start.b) * clamp);
      return `rgb(${r}, ${g}, ${b})`;
    };
    const danger = theme.colors.danger;
    const warning = theme.colors.warning;
    const success = theme.colors.success;
    return (value: number, average: number) => {
      if (!Number.isFinite(value) || !Number.isFinite(average) || average === 0) return null;
      const delta = (value - average) / Math.abs(average);
      const scale = 0.3;
      const clamped = Math.max(-1, Math.min(1, delta / scale));
      if (clamped >= 0) return mix(warning, success, clamped);
      return mix(warning, danger, Math.abs(clamped));
    };
  }, [theme.colors.danger, theme.colors.success, theme.colors.warning]);
  const ui = useMemo(() => {
    const next: {
      avgRow: ViewStyle;
      avgText: TextStyle;
      cellName: TextStyle;
      headerCell: ViewStyle;
      headerCellContent: ViewStyle;
      headerRow: ViewStyle;
      headerText: TextStyle;
      headerWrap: ViewStyle;
      horizontalContainer: ViewStyle;
      list: ViewStyle;
      listContainer: ViewStyle;
      nameCell: ViewStyle;
      nameText: TextStyle;
      row: ViewStyle;
      rowContent: ViewStyle;
      valueCell: TextStyle;
      wrap: ViewStyle;
    } = {
      avgRow: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderBottomColor: theme.colors.divider,
        borderBottomWidth: 1,
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: theme.spacing.xs,
      },
      avgText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: cellFontSize,
      },
      cellName: {
        paddingLeft: theme.spacing.xs,
        paddingRight: theme.spacing.xs,
        width: nameColWidth,
      },
      headerCell: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
      },
      headerCellContent: { alignItems: 'center', flexDirection: 'row' },
      headerRow: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderBottomColor: theme.colors.divider,
        borderBottomWidth: 1,
        flexDirection: 'row',
        minHeight: Math.round(theme.fontSizes.sm * 2.6 * fontScale),
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: theme.spacing.sm,
      },
      headerText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: headerFontSize,
        lineHeight: Math.round(headerFontSize * 1.1),
        marginRight: theme.spacing.xs,
        textAlign: 'center',
      },
      headerWrap: {
        backgroundColor: theme.colors.transparent,
      },
      horizontalContainer: {
        paddingBottom: theme.spacing.sm,
        paddingRight: theme.spacing.sm,
      },
      list: { flex: 1 },
      listContainer: {
        paddingBottom: theme.spacing['3xl'] + insets.bottom,
      },
      nameCell: {
        paddingLeft: theme.spacing.xs,
        paddingRight: theme.spacing.xs,
        width: nameColWidth,
      },
      nameText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: Math.round(theme.fontSizes.sm * fontScale),
      },
      row: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderBottomColor: theme.colors.divider,
        borderBottomWidth: 1,
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
      },
      rowContent: { flexDirection: 'row', flex: 1 },
      valueCell: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: cellFontSize,
        textAlign: 'center',
      },
      wrap: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.transparent,
        borderRadius: 0,
        borderWidth: 0,
        flex: 1,
        overflow: 'hidden',
      },
    };

    return next;
  }, [cellFontSize, fontScale, headerFontSize, insets.bottom, nameColWidth, theme]);
  const header = useMemo(() => {
    return (
      <View style={ui.headerWrap}>
        <View style={ui.headerRow}>
          <Text style={[ui.cellName, ui.headerText]} numberOfLines={2} ellipsizeMode="tail">
            {rf('table.name', 'Arbitro')}
          </Text>
          {columns.map((col) => (
            <TouchableRipple
              key={col.key}
              style={[ui.headerCell, { width: col.width }]}
              onPress={() => onSort(col.key)}
            >
              <View style={ui.headerCellContent}>
                <Text style={ui.headerText} numberOfLines={2} ellipsizeMode="tail">
                  {rf(col.label, fallbackLabels[col.key])}
                </Text>
                {col.key === sortColumn ? (
                  sortDirection === 'asc' ? (
                    <ArrowUp size={arrowSize} color={theme.colors.textMuted} />
                  ) : (
                    <ArrowDown size={arrowSize} color={theme.colors.textMuted} />
                  )
                ) : null}
              </View>
            </TouchableRipple>
          ))}
          {refreshing ? <ActivityIndicator size="small" color={theme.colors.textMuted} /> : null}
        </View>
        {viewMode === 'discipline' ? (
          <View style={ui.avgRow} testID="referee-average-row">
            <Text style={[ui.cellName, ui.avgText]} numberOfLines={1} ellipsizeMode="tail">
              {averageLabel}
            </Text>
            {columns.map((col) => {
              if (col.key === 'matchesCount') {
                return (
                  <Text key={col.key} style={[ui.valueCell, ui.avgText, { width: col.width }]} />
                );
              }
              const avgValue = averagesByColumn[col.key];
              const display = typeof avgValue === 'number' ? avgValue.toFixed(2) : '';
              return (
                <Text key={col.key} style={[ui.valueCell, ui.avgText, { width: col.width }]}>
                  {display}
                </Text>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  }, [
    arrowSize,
    averageLabel,
    averagesByColumn,
    columns,
    onSort,
    refreshing,
    sortColumn,
    sortDirection,
    theme.colors.textMuted,
    ui,
    viewMode,
  ]);

  const renderRow = useCallback(
    ({ item }: { item: Referee }) => {
      const rowContent = (
        <View style={ui.rowContent}>
          <View style={ui.nameCell}>
            <Text style={ui.nameText} numberOfLines={2} ellipsizeMode="tail">
              {item.name}
            </Text>
          </View>

          {columns.map((col) => {
            const isMatches = col.key === 'matchesCount';
            const disciplineValues = {
              matchesCount: item.matchesCount,
              avgFoulsPerMatch: item.avgFoulsPerMatch,
              avgYellowCardsPerMatch: item.avgYellowCardsPerMatch,
              avgRedCardsPerMatch: item.avgRedCardsPerMatch,
            };
            const raw = (() => {
              if (viewMode === 'results') {
                if (isMatches) return item.matchesCount;
                const resultKey = col.key as keyof RefereeResults;
                return resultsByReferee[item.id]?.[resultKey] ?? 0;
              }
              const disciplineKey = col.key as keyof typeof disciplineValues;
              return disciplineValues[disciplineKey];
            })();
            const display =
              viewMode === 'results'
                ? isMatches
                  ? String(raw)
                  : raw.toFixed(1)
                : isMatches
                  ? String(raw)
                  : raw.toFixed(2);
            const avgValue = averagesByColumn[col.key];
            const heatColor = typeof avgValue === 'number' ? getHeatColor(raw, avgValue) : null;
            return (
              <Text
                key={col.key}
                style={[
                  ui.valueCell,
                  { width: col.width },
                  heatColor ? { color: heatColor } : null,
                ]}
              >
                {display}
              </Text>
            );
          })}
        </View>
      );

      if (!onPressReferee) {
        return (
          <View style={ui.row} testID={`referee-row-${item.id}`}>
            {rowContent}
          </View>
        );
      }

      return (
        <TouchableRipple
          style={ui.row}
          onPress={() => onPressReferee(item.id)}
          testID={`referee-row-${item.id}`}
        >
          {rowContent}
        </TouchableRipple>
      );
    },
    [averagesByColumn, columns, getHeatColor, onPressReferee, resultsByReferee, ui, viewMode],
  );

  const refreshControl = useMemo(
    () =>
      onRefresh ? (
        <RefreshControl
          refreshing={Boolean(refreshing)}
          onRefresh={onRefresh}
          tintColor={theme.colors.textMuted}
          colors={[theme.colors.accent]}
        />
      ) : undefined,
    [onRefresh, refreshing, theme],
  );

  return (
    <View style={ui.wrap}>
      <FlatList
        data={referees}
        renderItem={renderRow}
        keyExtractor={(item: { id: string }) => item.id}
        ListHeaderComponent={header}
        stickyHeaderIndices={[0]}
        refreshControl={refreshControl}
        style={ui.list}
        contentContainerStyle={[ui.listContainer, ui.horizontalContainer]}
        showsVerticalScrollIndicator={false}
        testID="referee-table"
      />
    </View>
  );
}
