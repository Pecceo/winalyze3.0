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
  sortColumn: ViewSortColumn;
  sortDirection: 'asc' | 'desc';
  onSort: (col: ViewSortColumn) => void;
  onRowPress: (teamId: string) => void;
  onFormDetailsPress?: (row: StandingsViewRow) => void;
}

type DisplayColumnKey = ViewSortColumn | 'formResults';
type ColumnDef = { key: DisplayColumnKey; label: string; width: number };

const BASE_RANK_WIDTH = 22;
const TEAM_WIDTH_MIN = 116;
const TEAM_WIDTH_MAX = 142;

function resultLabel(result: FormResult | undefined) {
  if (result === 'W') return st('table.won', 'W');
  if (result === 'D') return st('table.draw', 'D');
  if (result === 'L') return st('table.lost', 'L');
  return '–';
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
      accessibilityLabel={`${row.position ?? '–'}: ${row.name}; ${st('table.points', 'Pts')} ${row.points ?? '–'}${rule ? `; ${st(rule.labelKey, rule.labelFallback)}` : ''}`}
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
      <Text
        style={[
          styles.rank,
          row.position !== null && row.position <= 3 ? styles.rankTop : null,
          { width: rankWidth },
        ]}
        testID={`standings.rank.${row.teamId}`}
      >
        {row.position ?? '–'}
      </Text>
      <View style={styles.teamCell}>
        <Image
          source={row.logo ? { uri: row.logo } : null}
          style={styles.logo}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
        <Text style={styles.teamName} numberOfLines={1} ellipsizeMode="tail">
          {row.name || '–'}
        </Text>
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
  textScale,
  rowHeight,
}: {
  row: StandingsViewRow;
  columns: ColumnDef[];
  onFormDetailsPress: ((row: StandingsViewRow) => void) | undefined;
  styles: ReturnType<typeof useStandingsTableStyles>;
  theme: ReturnType<typeof useAppTheme>;
  textScale: number;
  rowHeight: number;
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
              accessibilityLabel={`${st('table.formDetails', 'Show recent match details')}; ${row.name}; ${st('table.lastFive', 'Last 5')}: ${row.form ?? '–'}; ${st('table.sample', 'Sample')}: ${row.formSample}`}
              disabled={!row.formFixtures.length || !onFormDetailsPress}
              onPress={() => onFormDetailsPress?.(row)}
              style={[styles.formResults, { width: column.width }]}
              testID={`standings.form.${row.teamId}`}
            >
              {Array.from({ length: 5 }, (_, resultIndex) => {
                const result = row.formResults[resultIndex];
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
                        height: 18 * textScale,
                        width: 18 * textScale,
                      },
                    ]}
                    testID={`standings.formResult.${row.teamId}.${resultIndex}`}
                  >
                    <Text style={[styles.formResultText, { color }]}>{resultLabel(result)}</Text>
                  </View>
                );
              })}
              <Info size={14} color={theme.colors.textMuted} />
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
            style={[
              column.key === 'points' || column.key === 'formPoints'
                ? styles.points
                : styles.cellSmall,
              color ? { color } : null,
              { width: column.width },
            ]}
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
  const fixedTeamWidth = Math.min(
    TEAM_WIDTH_MAX,
    Math.max(TEAM_WIDTH_MIN, Math.round(tableWidth * 0.39)),
  );
  const metricsViewportWidth = Math.max(0, tableWidth - fixedTeamWidth);
  const textScale = Math.max(1, fontScale);
  const rankWidth = Math.round(BASE_RANK_WIDTH * textScale);
  const rowHeight = Math.max(44, Math.ceil(28 * textScale + 12));
  const headerHeight = Math.max(44, Math.ceil(20 * textScale + 12));
  const compactColumn = Math.round(
    Math.max(24, Math.min(32, Math.floor((metricsViewportWidth - 62) / 6))) * textScale,
  );
  const differenceColumn = Math.max(28, Math.round(compactColumn + 4 * textScale));
  const pointsColumn = Math.max(30, Math.round(compactColumn + 6 * textScale));

  // Sorting is deliberately controlled by the dedicated menu in the screen.
  void sortColumn;
  void sortDirection;
  void onSort;

  const columns = useMemo<ColumnDef[]>(() => {
    if (view === 'form')
      return [
        {
          key: 'formResults',
          label: st('table.lastFive', 'Ultime 5'),
          width: Math.min(126, Math.max(106, Math.round(metricsViewportWidth * 0.58))) * textScale,
        },
        { key: 'formPoints', label: st('table.formPoints', 'Pt5'), width: pointsColumn },
        { key: 'played', label: st('table.sample', 'Campione'), width: Math.round(58 * textScale) },
      ];
    return [
      { key: 'played', label: st('table.played', 'G'), width: compactColumn },
      { key: 'won', label: st('table.won', 'V'), width: compactColumn },
      { key: 'draw', label: st('table.draw', 'N'), width: compactColumn },
      { key: 'lost', label: st('table.lost', 'P'), width: compactColumn },
      { key: 'goalsFor', label: st('table.goalsFor', 'GF'), width: compactColumn },
      { key: 'goalsAgainst', label: st('table.goalsAgainst', 'GA'), width: compactColumn },
      { key: 'goalDifference', label: st('table.goalDiff', 'DR'), width: differenceColumn },
      { key: 'points', label: st('table.points', 'Pt'), width: pointsColumn },
    ];
  }, [compactColumn, differenceColumn, metricsViewportWidth, pointsColumn, textScale, view]);

  const hasHorizontalOverflow =
    columns.reduce((total, column) => total + column.width, 0) > metricsViewportWidth + 1;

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
        <ScrollView
          horizontal
          nestedScrollEnabled
          scrollEnabled={hasHorizontalOverflow}
          showsHorizontalScrollIndicator={false}
          style={[styles.metricsScroll, { width: metricsViewportWidth }]}
          testID="standings.scroll.metrics"
        >
          <View>
            <View
              style={[
                styles.metricsHeader,
                { height: headerHeight, minWidth: metricsViewportWidth },
              ]}
              testID="standings.header.metrics"
            >
              {columns.map((column) => (
                <Text
                  key={column.key}
                  testID={`standings.header.${column.key}`}
                  style={[styles.headerLabel, { width: column.width }]}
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
                textScale={textScale}
                rowHeight={rowHeight}
              />
            ))}
          </View>
        </ScrollView>
      </View>
      {hasHorizontalOverflow ? (
        <View style={styles.scrollHint} accessibilityRole="text">
          <Text style={styles.scrollHintText}>
            ↔ {st('table.scrollHint', 'Scorri per altre statistiche')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
