import { Info } from 'lucide-react-native';
import React, { memo, useCallback, useMemo, useRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { ListRenderItemInfo, ScrollView as ScrollViewType } from 'react-native';
import Animated from 'react-native-reanimated';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';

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

const COL = { rank: 30, small: 38, diff: 46, points: 42, form: 126 } as const;
const FIXED_TEAM_WIDTH = 164;

function resultLabel(result: FormResult | undefined) {
  if (result === 'W') return st('table.won', 'W');
  if (result === 'D') return st('table.draw', 'D');
  if (result === 'L') return st('table.lost', 'L');
  return '–';
}

const StandingRow = memo(function StandingRow({
  row,
  index,
  columns,
  showRank,
  showRuleZones,
  onRowPress,
  onFormDetailsPress,
  registerScroll,
  syncScroll,
  styles,
  theme,
}: {
  row: StandingsViewRow;
  index: number;
  columns: ColumnDef[];
  showRank: boolean;
  showRuleZones: boolean;
  onRowPress: (teamId: string) => void;
  onFormDetailsPress: ((row: StandingsViewRow) => void) | undefined;
  registerScroll: (key: string, ref: ScrollViewType | null) => void;
  syncScroll: (key: string, x: number) => void;
  styles: ReturnType<typeof useStandingsTableStyles>;
  theme: ReturnType<typeof useAppTheme>;
}) {
  const scrollKey = `row:${row.rowKey}`;
  const rule = showRuleZones && row.standingRuleId ? getStandingRuleConfig(row.ruleTypeId) : null;
  const showMetric = (column: ColumnDef) => {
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
                style={[styles.formResultChip, { borderColor: color }]}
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
          column.key === 'points' || column.key === 'formPoints' ? styles.points : styles.cellSmall,
          color ? { color } : null,
          { width: column.width },
        ]}
      >
        {value ?? '–'}
      </Text>
    );
  };

  return (
    <View style={styles.row} testID={`standings.row.${row.teamId}`}>
      <Pressable
        style={[styles.fixedTeam, { width: FIXED_TEAM_WIDTH }]}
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
        {showRank ? (
          <Text
            style={[
              styles.rank,
              row.position !== null && row.position <= 3 ? styles.rankTop : null,
              { width: COL.rank },
            ]}
            testID={`standings.rank.${row.teamId}`}
          >
            {row.position ?? '–'}
          </Text>
        ) : null}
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
      <ScrollView
        ref={(ref) => registerScroll(scrollKey, ref)}
        horizontal
        nestedScrollEnabled
        onScroll={(event) => syncScroll(scrollKey, event.nativeEvent.contentOffset.x)}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        style={styles.metricsScroll}
        testID={`standings.scroll.${row.teamId}`}
      >
        <View style={styles.metricsRow}>{columns.map(showMetric)}</View>
      </ScrollView>
    </View>
  );
});

const standingRowKey = (row: StandingsViewRow) => row.rowKey;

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
  const leagueScroll = useLeagueTabScroll();
  const styles = useStandingsTableStyles();
  const scrollRefs = useRef(new Map<string, ScrollViewType>());
  const currentOffset = useRef(0);

  const registerScroll = useCallback((key: string, ref: ScrollViewType | null) => {
    if (ref) scrollRefs.current.set(key, ref);
    else scrollRefs.current.delete(key);
  }, []);
  const syncScroll = useCallback((source: string, x: number) => {
    if (Math.abs(x - currentOffset.current) < 1) return;
    currentOffset.current = x;
    scrollRefs.current.forEach((ref, key) => {
      if (key !== source) ref.scrollTo({ x, animated: false });
    });
  }, []);

  // Sorting is deliberately controlled by the dedicated menu in the screen.
  void sortColumn;
  void sortDirection;
  void onSort;

  const columns = useMemo<ColumnDef[]>(() => {
    if (view === 'form')
      return [
        { key: 'formResults', label: st('table.lastFive', 'Last 5'), width: COL.form },
        { key: 'formPoints', label: st('table.formPoints', 'Pts5'), width: COL.points },
        { key: 'played', label: st('table.sample', 'Sample'), width: 58 },
      ];
    return [
      { key: 'played', label: st('table.played', 'P'), width: COL.small },
      { key: 'won', label: st('table.won', 'W'), width: COL.small },
      { key: 'draw', label: st('table.draw', 'D'), width: COL.small },
      { key: 'lost', label: st('table.lost', 'L'), width: COL.small },
      { key: 'goalsFor', label: st('table.goalsFor', 'GF'), width: COL.small },
      { key: 'goalsAgainst', label: st('table.goalsAgainst', 'GA'), width: COL.small },
      { key: 'goalDifference', label: st('table.goalDiff', 'GD'), width: COL.diff },
      { key: 'points', label: st('table.points', 'Pts'), width: COL.points },
    ];
  }, [view]);

  const renderHeader = useCallback(
    (key: string, ref: (key: string, ref: ScrollViewType | null) => void) => (
      <ScrollView
        ref={(scrollRef) => ref(key, scrollRef)}
        horizontal
        nestedScrollEnabled
        onScroll={(event) => syncScroll(key, event.nativeEvent.contentOffset.x)}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        style={styles.metricsScroll}
        testID="standings.scroll.header"
      >
        <View style={styles.metricsRow}>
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
      </ScrollView>
    ),
    [columns, styles.headerLabel, styles.metricsScroll, styles.metricsRow, syncScroll],
  );

  const renderItem = useCallback(
    ({ index, item }: ListRenderItemInfo<StandingsViewRow>) => (
      <StandingRow
        columns={columns}
        index={index}
        onFormDetailsPress={onFormDetailsPress}
        onRowPress={onRowPress}
        registerScroll={registerScroll}
        row={item}
        showRank
        showRuleZones={view === 'general'}
        styles={styles}
        syncScroll={syncScroll}
        theme={theme}
      />
    ),
    [columns, onFormDetailsPress, onRowPress, registerScroll, styles, syncScroll, theme, view],
  );

  return (
    <View testID="standings.table" style={styles.table}>
      <View style={styles.headerRow}>
        <View style={[styles.fixedTeam, { width: FIXED_TEAM_WIDTH }]}>
          <Text style={[styles.headerLabel, { width: COL.rank }]} testID="standings.rankHeader">
            #
          </Text>
          <Text style={styles.headerLabel}>{st('table.team', 'Team')}</Text>
        </View>
        {renderHeader('header', registerScroll)}
      </View>
      <View style={styles.scrollHint} accessibilityRole="text">
        <Text style={styles.scrollHintText}>
          ↔ {st('table.scrollHint', 'Scroll horizontally for more statistics')}
        </Text>
      </View>
      <Animated.FlatList
        {...leagueScroll}
        contentContainerStyle={styles.rowsContent}
        data={rows}
        keyExtractor={standingRowKey}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
