// File: src/modules/leagues/referee/components/RefereeTable.tsx
// Descrizione: Tabella ordinabile degli arbitri con righe opzionalmente navigabili.
// Responsabilità: Renderizzare header e righe, gestire sort UI e l'eventuale press su arbitro.
// Utilizzo: inclusa in RefereeScreen.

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

type ColumnDef = {
  a11yLabel: string;
  key: SortColumn;
  label: string;
  tag?: string;
  width: number;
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
  const densityScale = Math.min(1, width / 390);
  const isResultsMode = viewMode === 'results';
  const containerWidth = Math.max(0, width - theme.spacing.lg * 2);
  const contentWidth = Math.max(0, containerWidth - theme.spacing.sm * 2);
  const nameColWidth = Math.round(contentWidth * (isResultsMode ? 0.4 : 0.45));
  const valueColWidth = Math.max(0, Math.floor((contentWidth - nameColWidth) / 4));
  const arrowSize = 12;
  const headerFontSize = Math.max(9, Math.round(theme.fontSizes.xs * 0.9 * densityScale));
  const headerLineHeight = Math.round(headerFontSize * 1.15);
  const cellFontSize = Math.round(theme.fontSizes.sm * 0.9 * densityScale);
  const averageLabel = leagueName?.trim() || rf('averages.title', 'Media del Campionato');
  const columns = useMemo<ColumnDef[]>(() => {
    if (isResultsMode) {
      return [
        {
          a11yLabel: rf('table.matches', fallbackLabels.matchesCount),
          key: 'matchesCount',
          label: rf('table.matches', fallbackLabels.matchesCount),
          width: valueColWidth,
        },
        {
          a11yLabel: rf('table.homeWinPct', fallbackLabels.homeWinPct),
          key: 'homeWinPct',
          label: rf('table.winPctMain', 'Vittoria'),
          tag: rf('table.homeWinPctShort', 'Casa %'),
          width: valueColWidth,
        },
        {
          a11yLabel: rf('table.drawPct', fallbackLabels.drawPct),
          key: 'drawPct',
          label: rf('table.drawPctCompact', 'Pari'),
          width: valueColWidth,
        },
        {
          a11yLabel: rf('table.awayWinPct', fallbackLabels.awayWinPct),
          key: 'awayWinPct',
          label: rf('table.winPctMain', 'Vittoria'),
          tag: rf('table.awayWinPctShort', 'Trasf. %'),
          width: valueColWidth,
        },
      ];
    }

    return [
      {
        a11yLabel: rf('table.matches', fallbackLabels.matchesCount),
        key: 'matchesCount',
        label: rf('table.matches', fallbackLabels.matchesCount),
        width: valueColWidth,
      },
      {
        a11yLabel: rf('table.fouls', fallbackLabels.avgFoulsPerMatch),
        key: 'avgFoulsPerMatch',
        label: rf('table.fouls', fallbackLabels.avgFoulsPerMatch),
        width: valueColWidth,
      },
      {
        a11yLabel: rf('table.yellow', fallbackLabels.avgYellowCardsPerMatch),
        key: 'avgYellowCardsPerMatch',
        label: rf('table.yellow', fallbackLabels.avgYellowCardsPerMatch),
        width: valueColWidth,
      },
      {
        a11yLabel: rf('table.red', fallbackLabels.avgRedCardsPerMatch),
        key: 'avgRedCardsPerMatch',
        label: rf('table.red', fallbackLabels.avgRedCardsPerMatch),
        width: valueColWidth,
      },
    ];
  }, [isResultsMode, valueColWidth]);
  const averagesByColumn = useMemo(() => {
    if (isResultsMode) {
      return {
        awayWinPct: resultsAverages.awayWinPct,
        avgFoulsPerMatch: undefined,
        avgRedCardsPerMatch: undefined,
        avgYellowCardsPerMatch: undefined,
        drawPct: resultsAverages.drawPct,
        homeWinPct: resultsAverages.homeWinPct,
        matchesCount: undefined,
      } as Record<SortColumn, number | undefined>;
    }

    return {
      awayWinPct: undefined,
      avgFoulsPerMatch: averages.fouls,
      avgRedCardsPerMatch: averages.redCards,
      avgYellowCardsPerMatch: averages.yellowCards,
      drawPct: undefined,
      homeWinPct: undefined,
      matchesCount: undefined,
    } as Record<SortColumn, number | undefined>;
  }, [averages, isResultsMode, resultsAverages]);
  const getHeatColor = useMemo(() => {
    const parseHex = (hex: string) => {
      const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      if (!match) return null;
      const [, rHex, gHex, bHex] = match;
      if (!rHex || !gHex || !bHex) return null;
      return {
        b: parseInt(bHex, 16),
        g: parseInt(gHex, 16),
        r: parseInt(rHex, 16),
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
      const clamped = Math.max(-1, Math.min(1, delta / 0.3));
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
      headerTag: TextStyle;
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
        justifyContent: 'center',
      },
      headerCellContent: {
        alignItems: 'center',
        flexDirection: isResultsMode ? 'column' : 'row',
        gap: Math.max(1, Math.round(theme.spacing.xs * 0.5)),
        justifyContent: 'center',
        width: '100%',
      },
      headerRow: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderBottomColor: theme.colors.divider,
        borderBottomWidth: 1,
        flexDirection: 'row',
        marginBottom: theme.spacing.sm,
        minHeight: isResultsMode
          ? Math.max(
              Math.round(theme.fontSizes.sm * 2.6),
              headerLineHeight * 3 + arrowSize + theme.spacing.sm * 2,
            )
          : Math.round(theme.fontSizes.sm * 2.6),
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: theme.spacing.sm,
      },
      headerTag: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: headerFontSize,
        lineHeight: headerLineHeight,
        textAlign: 'center',
      },
      headerText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: headerFontSize,
        lineHeight: headerLineHeight,
        textAlign: 'center',
      },
      headerWrap: {
        backgroundColor: theme.colors.transparent,
      },
      horizontalContainer: { paddingRight: theme.spacing.sm },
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
        fontSize: theme.fontSizes.sm,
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
      rowContent: { flex: 1, flexDirection: 'row' },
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
  }, [
    arrowSize,
    cellFontSize,
    headerFontSize,
    headerLineHeight,
    insets.bottom,
    isResultsMode,
    nameColWidth,
    theme,
  ]);
  const headerRow = useMemo(
    () => (
      <View style={ui.headerWrap}>
        <View style={ui.headerRow}>
          <Text style={[ui.cellName, ui.headerText]} numberOfLines={1} ellipsizeMode="clip">
            {rf('table.name', 'Arbitro')}
          </Text>
          {columns.map((col) => {
            const active = col.key === sortColumn;
            return (
              <TouchableRipple
                key={col.key}
                accessibilityRole="button"
                accessibilityLabel={col.a11yLabel}
                style={[ui.headerCell, { width: col.width }]}
                testID={`sort-${col.key}`}
                onPress={() => onSort(col.key)}
              >
                <View style={ui.headerCellContent}>
                  <Text
                    testID={`referee-header-${col.key}-main`}
                    style={ui.headerText}
                    numberOfLines={isResultsMode ? 2 : 1}
                    ellipsizeMode={isResultsMode ? 'tail' : 'clip'}
                  >
                    {col.label}
                  </Text>
                  {col.tag ? (
                    <Text
                      testID={`referee-header-${col.key}-tag`}
                      style={ui.headerTag}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {col.tag}
                    </Text>
                  ) : null}
                  {active ? (
                    sortDirection === 'asc' ? (
                      <ArrowUp size={arrowSize} color={theme.colors.textMuted} />
                    ) : (
                      <ArrowDown size={arrowSize} color={theme.colors.textMuted} />
                    )
                  ) : null}
                </View>
              </TouchableRipple>
            );
          })}
          {refreshing ? <ActivityIndicator size="small" color={theme.colors.textMuted} /> : null}
        </View>
      </View>
    ),
    [arrowSize, columns, onSort, refreshing, sortColumn, sortDirection, theme.colors.textMuted, ui],
  );
  const averageRow = useMemo(() => {
    if (viewMode !== 'discipline') return null;
    return (
      <View style={ui.avgRow} testID="referee-average-row">
        <Text style={[ui.cellName, ui.avgText]} numberOfLines={1} ellipsizeMode="tail">
          {averageLabel}
        </Text>
        {columns.map((col) => {
          if (col.key === 'matchesCount') {
            return <Text key={col.key} style={[ui.valueCell, ui.avgText, { width: col.width }]} />;
          }
          const avgValue = averagesByColumn[col.key];
          return (
            <Text key={col.key} style={[ui.valueCell, ui.avgText, { width: col.width }]}>
              {typeof avgValue === 'number' ? avgValue.toFixed(2) : ''}
            </Text>
          );
        })}
      </View>
    );
  }, [averageLabel, averagesByColumn, columns, ui, viewMode]);

  const renderRow = useCallback(
    ({ item, index }: { item: Referee; index: number }) => {
      const displayName = item.name?.trim() || rf('table.name', 'Arbitro');
      const rowContent = (
        <View style={ui.rowContent}>
          <View style={ui.nameCell}>
            <Text style={ui.nameText} numberOfLines={2} ellipsizeMode="tail">
              {displayName}
            </Text>
          </View>

          {columns.map((col) => {
            const rawValue =
              col.key === 'matchesCount'
                ? item.matchesCount
                : isResultsMode
                  ? (resultsByReferee[item.id]?.[col.key as keyof RefereeResults] ?? 0)
                  : col.key === 'avgFoulsPerMatch'
                    ? item.avgFoulsPerMatch
                    : col.key === 'avgYellowCardsPerMatch'
                      ? item.avgYellowCardsPerMatch
                      : item.avgRedCardsPerMatch;
            const display =
              isResultsMode && col.key !== 'matchesCount'
                ? rawValue.toFixed(1)
                : col.key === 'matchesCount'
                  ? String(rawValue)
                  : rawValue.toFixed(2);
            const avgValue = averagesByColumn[col.key];
            const heatColor =
              typeof avgValue === 'number' ? getHeatColor(Number(rawValue), avgValue) : null;

            return (
              <Text
                key={`${item.id}-${col.key}`}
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
          accessibilityRole="button"
          accessibilityLabel={`Arbitro ${index + 1}: ${displayName}`}
          style={ui.row}
          testID={`referee-row-${item.id}`}
          onPress={() => onPressReferee(item.id)}
        >
          {rowContent}
        </TouchableRipple>
      );
    },
    [averagesByColumn, columns, getHeatColor, isResultsMode, onPressReferee, resultsByReferee, ui],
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
    [onRefresh, refreshing, theme.colors.accent, theme.colors.textMuted],
  );

  return (
    <View style={ui.wrap}>
      {headerRow}
      <FlatList
        contentContainerStyle={[ui.listContainer, ui.horizontalContainer]}
        data={referees}
        keyExtractor={(item: Referee) => item.id}
        ListHeaderComponent={averageRow}
        refreshControl={refreshControl}
        renderItem={renderRow}
        showsVerticalScrollIndicator={false}
        style={ui.list}
        testID="referee-table"
      />
    </View>
  );
}
