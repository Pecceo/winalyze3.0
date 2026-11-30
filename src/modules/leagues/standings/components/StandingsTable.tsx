import { Info } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { getStandingRuleConfig } from '../constants/standingRules';
import type { StandingsView, StandingsViewRow, ViewSortColumn } from '../hooks/useStandingsViews';
import { st } from '../i18n/register';
import { formatGoalDifference } from '../utils/formatters';
import type { FormResult } from '../utils/formDots';

import { useStandingsTableStyles } from './useStandingsTableStyles';

export interface StandingsTableProps {
  rows: StandingsViewRow[];
  view: StandingsView;
  showFullStats?: boolean;
  sortColumn: ViewSortColumn;
  sortDirection: 'asc' | 'desc';
  onSort: (col: ViewSortColumn) => void;
  onRowPress: (teamId: string) => void;
  onFormDetailsPress?: (row: StandingsViewRow) => void;
}

type DisplayColumnKey = ViewSortColumn | 'formResults';
type ColumnDef = { key: DisplayColumnKey; label: string; width: number };

const BASE_RANK_WIDTH = 22;
const TEAM_WIDTH_MIN = 176;
const TEAM_WIDTH_MAX = 220;

export function getStandingsTableColumnLayout(tableWidth: number, fontScale: number) {
  const textScale = Math.max(1, fontScale);
  const preferredTeamWidth = Math.min(
    tableWidth * 0.72,
    Math.max(TEAM_WIDTH_MIN, Math.min(TEAM_WIDTH_MAX, Math.round(tableWidth * 0.55))) * textScale,
  );
  const preferredMetricsWidth = Math.max(0, tableWidth - preferredTeamWidth);
  const preferredCompactColumn = Math.round(
    Math.max(24, Math.min(32, Math.floor((preferredMetricsWidth - 62) / 6))) * textScale,
  );
  const minimumTeamWidth = Math.max(128, Math.round(TEAM_WIDTH_MIN - 88 * (textScale - 1)));
  const availableMetricsWidth = Math.max(0, tableWidth - Math.min(minimumTeamWidth, tableWidth));
  // Four compact columns plus points are always visible in Simple mode. Use the
  // same compact width for G/V/N/P in both modes so switching cannot shift them.
  const compactColumn = Math.min(
    preferredCompactColumn,
    Math.max(16, Math.floor((availableMetricsWidth - 6 * textScale) / 5)),
  );
  const differenceColumn = Math.max(28, Math.round(compactColumn + 4 * textScale));
  const pointsColumn = Math.round(compactColumn + 6 * textScale);
  const simpleColumns = [
    compactColumn,
    compactColumn,
    compactColumn,
    compactColumn,
    pointsColumn,
  ] as const;
  const metricsViewportWidth = simpleColumns.reduce((total, width) => total + width, 0);
  const fixedTeamWidth = tableWidth - metricsViewportWidth;

  return {
    compactColumn,
    differenceColumn,
    fixedTeamWidth,
    minimumTeamWidth,
    metricsViewportWidth,
    pointsColumn,
    rankWidth: Math.round(BASE_RANK_WIDTH * textScale),
    rowHeight: Math.max(52, Math.ceil(44 * textScale + 8)),
    headerHeight: Math.max(44, Math.ceil(20 * textScale + 12)),
    simpleColumns,
  };
}

function resultLabel(result: FormResult | undefined) {
  if (result === 'W') return st('table.won', 'W');
  if (result === 'D') return st('table.draw', 'D');
  if (result === 'L') return st('table.lost', 'L');
  return '–';
}

function resultAccessibilityLabel(result: FormResult) {
  if (result === 'W') return st('sort.won', 'Wins');
  if (result === 'D') return st('sort.draw', 'Draws');
  return st('sort.lost', 'Losses');
}

const StandingIdentity = memo(function StandingIdentity({
  row,
  index,
  width,
  showRuleZones,
  onRowPress,
  styles,
  rankWidth,
  rowHeight,
}: {
  row: StandingsViewRow;
  index: number;
  width: number;
  showRuleZones: boolean;
  onRowPress: (teamId: string) => void;
  styles: ReturnType<typeof useStandingsTableStyles>;
  rankWidth: number;
  rowHeight: number;
}) {
  const rule = showRuleZones && row.standingRuleId ? getStandingRuleConfig(row.ruleTypeId) : null;

  return (
    <Pressable
      style={[styles.fixedTeam, styles.dataRow, { height: rowHeight, width }]}
      accessibilityRole="button"
      accessibilityLabel={`${row.position ?? '–'}: ${row.name}${rule ? `; ${st(rule.labelKey, rule.labelFallback)}` : ''}`}
      testID={`row-${index}`}
      onPress={() => onRowPress(row.teamId)}
    >
      {rule ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={[styles.zoneBar, { backgroundColor: rule.color }]}
        />
      ) : null}
      <Text style={[styles.rank, { width: rankWidth }]} testID={`standings.rank.${row.teamId}`}>
        {row.position ?? '–'}
      </Text>
      <View style={styles.teamCell}>
        <Image
          source={row.logo ? { uri: row.logo } : null}
          style={styles.logo}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
        <View style={styles.teamInfo}>
          <Text style={styles.teamName} numberOfLines={3} ellipsizeMode="tail">
            {row.name || '–'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

const StandingMetrics = memo(function StandingMetrics({
  row,
  columns,
  onFormDetailsPress,
  styles,
  theme,
  rowHeight,
  formChipSize,
  formGap,
  showFormDetailsIcon,
}: {
  row: StandingsViewRow;
  columns: ColumnDef[];
  onFormDetailsPress: ((row: StandingsViewRow) => void) | undefined;
  styles: ReturnType<typeof useStandingsTableStyles>;
  theme: ReturnType<typeof useAppTheme>;
  rowHeight: number;
  formChipSize: number;
  formGap: number;
  showFormDetailsIcon: boolean;
}) {
  return (
    <View
      style={[styles.metricsRow, styles.dataRow, { height: rowHeight }]}
      testID={`standings.row.${row.teamId}`}
    >
      {columns.map((column) => {
        if (column.key === 'formResults') {
          return (
            <Pressable
              key={column.key}
              accessibilityRole="button"
              accessibilityLabel={`${st('table.formDetails', 'Show recent match details')}; ${row.name}; ${st('table.form', 'Form')}: ${row.formResults.slice(0, 5).map(resultAccessibilityLabel).join(', ') || '–'}`}
              disabled={!row.formFixtures.length || !onFormDetailsPress}
              onPress={() => onFormDetailsPress?.(row)}
              style={[styles.formResults, { gap: formGap, width: column.width }]}
              testID={`standings.form.${row.teamId}`}
            >
              {row.formResults.slice(0, 5).map((result, resultIndex) => {
                const color =
                  result === 'W'
                    ? theme.colors.accent
                    : result === 'D'
                      ? theme.colors.warning
                      : result === 'L'
                        ? theme.colors.danger
                        : theme.colors.border;
                return (
                  <View
                    key={`${row.rowKey}-${resultIndex}`}
                    style={[
                      styles.formResultChip,
                      {
                        borderColor: color,
                        height: formChipSize,
                        width: formChipSize,
                      },
                    ]}
                    testID={`standings.formResult.${row.teamId}.${resultIndex}`}
                  >
                    <Text style={[styles.formResultText, { color }]}>{resultLabel(result)}</Text>
                  </View>
                );
              })}
              {showFormDetailsIcon ? <Info size={14} color={theme.colors.textMuted} /> : null}
            </Pressable>
          );
        }

        let value: number | string | null = null;
        let color: string | undefined;
        switch (column.key) {
          case 'position':
            value = row.position;
            break;
          case 'played':
            value = row.played;
            break;
          case 'won':
            value = row.won;
            break;
          case 'draw':
            value = row.draw;
            break;
          case 'lost':
            value = row.lost;
            break;
          case 'goalsFor':
            value = row.goalsFor;
            break;
          case 'goalsAgainst':
            value = row.goalsAgainst;
            break;
          case 'goalDifference':
            value = row.goalDifference === null ? null : formatGoalDifference(row.goalDifference);
            color =
              row.goalDifference === null
                ? undefined
                : row.goalDifference > 0
                  ? theme.colors.accent
                  : row.goalDifference < 0
                    ? theme.colors.danger
                    : undefined;
            break;
          case 'points':
            value = row.points;
            break;
          case 'formPoints':
            value = row.formPoints;
            break;
        }
        return (
          <Text
            key={column.key}
            testID={`standings.cell.${row.teamId}.${column.key}`}
            style={[
              column.key === 'points' || column.key === 'formPoints'
                ? styles.points
                : styles.cellSmall,
              color ? { color } : null,
              { width: column.width },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
          >
            {value ?? '–'}
          </Text>
        );
      })}
    </View>
  );
});

export function StandingsTable({
  rows,
  view,
  showFullStats = true,
  sortColumn,
  sortDirection,
  onSort,
  onRowPress,
  onFormDetailsPress,
}: StandingsTableProps) {
  const theme = useAppTheme();
  const styles = useStandingsTableStyles();
  const { width: windowWidth, fontScale } = useWindowDimensions();

  // Keep the team and rank readable while fitting as many statistic columns as possible.
  const tableWidth = Math.max(0, windowWidth - theme.spacing.lg * 2);
  const textScale = Math.max(1, fontScale);
  const {
    compactColumn,
    differenceColumn,
    fixedTeamWidth,
    headerHeight,
    metricsViewportWidth,
    pointsColumn,
    rankWidth,
    rowHeight,
    simpleColumns,
  } = getStandingsTableColumnLayout(tableWidth, fontScale);
  const formGap =
    metricsViewportWidth >= 80
      ? Math.min(3, Math.max(1, Math.floor((metricsViewportWidth - 80) / 6)))
      : 1;
  const showFormDetailsIcon = metricsViewportWidth >= 80;
  const formChipSize = Math.max(
    9,
    Math.min(
      18 * textScale,
      Math.floor(
        (metricsViewportWidth -
          (showFormDetailsIcon ? 14 : 0) -
          (showFormDetailsIcon ? 5 : 4) * formGap) /
          5,
      ),
    ),
  );

  // Sorting is deliberately controlled by the dedicated menu in the screen.
  void sortColumn;
  void sortDirection;
  void onSort;

  const columns = useMemo<ColumnDef[]>(() => {
    if (view === 'form')
      return [
        {
          key: 'formResults',
          label: st('table.form', 'Forma'),
          width: metricsViewportWidth,
        },
      ];
    return [
      {
        key: 'played',
        label: st('table.played', 'G'),
        width: showFullStats ? compactColumn : simpleColumns[0]!,
      },
      {
        key: 'won',
        label: st('table.won', 'V'),
        width: showFullStats ? compactColumn : simpleColumns[1]!,
      },
      {
        key: 'draw',
        label: st('table.draw', 'N'),
        width: showFullStats ? compactColumn : simpleColumns[2]!,
      },
      {
        key: 'lost',
        label: st('table.lost', 'P'),
        width: showFullStats ? compactColumn : simpleColumns[3]!,
      },
      ...(showFullStats
        ? [
            { key: 'goalsFor' as const, label: st('table.goalsFor', 'GF'), width: compactColumn },
            {
              key: 'goalsAgainst' as const,
              label: st('table.goalsAgainst', 'GA'),
              width: compactColumn,
            },
            {
              key: 'goalDifference' as const,
              label: st('table.goalDiff', 'DR'),
              width: differenceColumn,
            },
          ]
        : []),
      {
        key: 'points',
        label: st('table.points', 'Pt'),
        width: showFullStats ? pointsColumn : simpleColumns[4]!,
      },
    ];
  }, [
    compactColumn,
    differenceColumn,
    metricsViewportWidth,
    pointsColumn,
    showFullStats,
    simpleColumns,
    textScale,
    view,
  ]);

  const hasHorizontalOverflow =
    columns.reduce((total, column) => total + column.width, 0) > metricsViewportWidth + 1;

  const metricsContent = (
    <View>
      <View
        style={[styles.metricsHeader, { height: headerHeight, minWidth: metricsViewportWidth }]}
        testID="standings.header.metrics"
      >
        {columns.map((column) => (
          <Text
            key={column.key}
            testID={`standings.header.${column.key}`}
            style={[styles.headerLabel, { width: column.width }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {column.label}
          </Text>
        ))}
      </View>
      {rows.map((row) => (
        <StandingMetrics
          key={row.rowKey}
          columns={columns}
          onFormDetailsPress={onFormDetailsPress}
          row={row}
          styles={styles}
          theme={theme}
          rowHeight={rowHeight}
          formChipSize={formChipSize}
          formGap={formGap}
          showFormDetailsIcon={showFormDetailsIcon}
        />
      ))}
    </View>
  );

  return (
    <View testID="standings.table" style={[styles.table, { width: tableWidth }]}>
      <View style={styles.tableColumns}>
        <View style={[styles.fixedColumn, { width: fixedTeamWidth }]}>
          <View
            style={[styles.fixedHeader, { height: headerHeight, width: fixedTeamWidth }]}
            testID="standings.header.fixed"
          >
            <Text style={[styles.headerLabel, { width: rankWidth }]} testID="standings.rankHeader">
              #
            </Text>
            <Text style={styles.headerLabel}>{st('table.team', 'Squadra')}</Text>
          </View>
          {rows.map((row, index) => (
            <StandingIdentity
              key={row.rowKey}
              index={index}
              onRowPress={onRowPress}
              row={row}
              showRuleZones={view === 'general'}
              styles={styles}
              rankWidth={rankWidth}
              rowHeight={rowHeight}
              width={fixedTeamWidth}
            />
          ))}
        </View>
        {view === 'form' ? (
          <View
            style={[styles.metricsScroll, { width: metricsViewportWidth }]}
            testID="standings.form.metrics"
          >
            {metricsContent}
          </View>
        ) : !showFullStats ? (
          <View
            style={[styles.metricsScroll, { width: metricsViewportWidth }]}
            testID="standings.simple.metrics"
          >
            {metricsContent}
          </View>
        ) : (
          <ScrollView
            horizontal
            nestedScrollEnabled
            scrollEnabled={hasHorizontalOverflow}
            showsHorizontalScrollIndicator={false}
            style={[styles.metricsScroll, { width: metricsViewportWidth }]}
            testID="standings.scroll.metrics"
          >
            {metricsContent}
          </ScrollView>
        )}
      </View>
    </View>
  );
}
