// File: src/modules/leagues/standings/components/StandingsTable.tsx
// Descrizione: Tabella classifica a card: barra zona colorata (vista Generale), header ordinabili,
//   e vista Forma con ultimi cinque risultati reali. Nessuno scroll orizzontale.
// Responsabilità: Render della lista e gestione eventi UI via props.
// Utilizzo: <StandingsTable rows={...} view={...} onSort={...} onRowPress={...} />

import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { memo, useCallback, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { ImageStyle, ListRenderItemInfo, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import Animated from 'react-native-reanimated';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';

import { STANDING_RULES, getStandingRuleConfig } from '../constants/standingRules';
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
}

type DisplayColumnKey = ViewSortColumn | 'formResults';

type ColumnDef = {
  key: DisplayColumnKey;
  label: string;
  width: number;
  sortable: boolean;
};

type StandingsRowStyles = {
  logo: ImageStyle;
  rank: TextStyle;
  rankTop: TextStyle;
  row: ViewStyle;
  rowContent: ViewStyle;
  teamCell: ViewStyle;
  teamName: TextStyle;
  zoneBar: ViewStyle;
};

const StandingRow = memo(function StandingRow({
  columns,
  index,
  onRowPress,
  renderCellValue,
  row,
  showRank,
  styles,
  view,
}: {
  columns: ColumnDef[];
  index: number;
  onRowPress: (teamId: string) => void;
  renderCellValue: (row: StandingsViewRow, column: ColumnDef) => React.ReactNode;
  row: StandingsViewRow;
  showRank: boolean;
  styles: StandingsRowStyles;
  view: StandingsView;
}) {
  const rule = view === 'general' ? getStandingRuleConfig(row.ruleTypeId) : null;
  const logoSource = useMemo(() => (row.logo ? { uri: row.logo } : null), [row.logo]);
  const handlePress = useCallback(() => onRowPress(row.teamId), [onRowPress, row.teamId]);
  const accessibilityLabel =
    view === 'form'
      ? `${row.name}; ${st('table.formPoints', 'Pt5')} ${row.formPoints}`
      : `${row.position}: ${row.name}; ${st('table.points', 'Pt')} ${row.points}`;

  return (
    <View style={styles.row} testID={`standings.row.${row.teamId}`}>
      <TouchableRipple
        testID={`row-${index}`}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={handlePress}
      >
        <View style={styles.rowContent}>
          {rule ? <View style={[styles.zoneBar, { backgroundColor: rule.color }]} /> : null}
          {showRank ? (
            <Text
              style={[styles.rank, row.position <= 3 ? styles.rankTop : null, { width: COL.rank }]}
              testID={`standings.rank.${row.teamId}`}
            >
              {row.position}
            </Text>
          ) : null}
          <View style={styles.teamCell}>
            <Image
              source={logoSource}
              style={styles.logo}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
            <Text style={styles.teamName} numberOfLines={1} ellipsizeMode="tail">
              {row.name}
            </Text>
          </View>
          {columns.map((column) => (
            <React.Fragment key={column.key}>{renderCellValue(row, column)}</React.Fragment>
          ))}
        </View>
      </TouchableRipple>
    </View>
  );
});

const standingRowKey = (row: StandingsViewRow) => row.teamId;

const COL = {
  rank: 26,
  small: 26,
  dr: 34,
  points: 34,
  pct: 44,
  avg: 38,
} as const;

export function StandingsTable({
  rows,
  view,
  sortColumn,
  sortDirection,
  onSort,
  onRowPress,
}: StandingsTableProps) {
  const theme = useAppTheme();
  const leagueScroll = useLeagueTabScroll();
  const styles = useStandingsTableStyles();

  const columns = useMemo<ColumnDef[]>(() => {
    if (view === 'form') {
      return [
        {
          key: 'formResults',
          label: st('table.lastFive', 'Ultime 5'),
          width: 112,
          sortable: false,
        },
        {
          key: 'formPoints',
          label: st('table.formPoints', 'Pt5'),
          width: 38,
          sortable: true,
        },
      ];
    }
    // Vista Generale: risultati e gol completi, in colonne compatte e senza scroll orizzontale.
    if (view === 'general') {
      return [
        { key: 'played', label: st('table.played', 'G'), width: COL.small, sortable: true },
        { key: 'won', label: st('table.won', 'V'), width: COL.small, sortable: true },
        { key: 'draw', label: st('table.draw', 'N'), width: COL.small, sortable: true },
        { key: 'lost', label: st('table.lost', 'P'), width: COL.small, sortable: true },
        { key: 'goalsFor', label: st('table.goalsFor', 'GF'), width: COL.small, sortable: true },
        {
          key: 'goalsAgainst',
          label: st('table.goalsAgainst', 'GS'),
          width: COL.small,
          sortable: true,
        },
        { key: 'points', label: st('table.points', 'Pt'), width: COL.points, sortable: true },
      ];
    }
    // Viste Casa/Trasferta: dettaglio completo (niente Forma → il nome resta leggibile).
    return [
      { key: 'played', label: st('table.played', 'G'), width: COL.small, sortable: true },
      { key: 'won', label: st('table.won', 'V'), width: COL.small, sortable: true },
      { key: 'draw', label: st('table.draw', 'N'), width: COL.small, sortable: true },
      { key: 'lost', label: st('table.lost', 'P'), width: COL.small, sortable: true },
      { key: 'goalDifference', label: st('table.goalDiff', 'DR'), width: COL.dr, sortable: true },
      { key: 'points', label: st('table.points', 'Pt'), width: COL.points, sortable: true },
    ];
  }, [view]);
  const showRank = view !== 'form';

  const usedRules = useMemo(() => {
    if (view !== 'general') return [];
    const seen = new Set<number>();
    const out: Array<{ id: number; color: string; label: string }> = [];
    rows.forEach((row) => {
      if (row.ruleTypeId === null || seen.has(row.ruleTypeId)) return;
      const rule = getStandingRuleConfig(row.ruleTypeId);
      if (!rule) return;
      seen.add(row.ruleTypeId);
      out.push({
        id: row.ruleTypeId,
        color: rule.color,
        label: st(rule.labelKey, rule.labelFallback),
      });
    });
    // Ordina la legenda secondo l'ordine di definizione delle regole (CL prima, retrocessione dopo).
    const order = Object.keys(STANDING_RULES).map(Number);
    out.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    return out;
  }, [rows, view]);

  const renderCellValue = useCallback(
    (row: StandingsViewRow, column: ColumnDef) => {
      const formResultLabel = (result: FormResult | undefined) => {
        if (result === 'W') return st('table.won', 'V');
        if (result === 'D') return st('table.draw', 'N');
        if (result === 'L') return st('table.lost', 'P');
        return '–';
      };

      switch (column.key) {
        case 'formResults':
          return (
            <View
              style={[styles.formResults, { width: column.width }]}
              testID={`standings.form.${row.teamId}`}
            >
              {Array.from({ length: 5 }, (_, index) => {
                const result = row.formResults[index];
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
                    key={`${row.teamId}-${index}`}
                    style={[styles.formResultChip, { borderColor: color }]}
                    testID={`standings.formResult.${row.teamId}.${index}`}
                  >
                    <Text style={[styles.formResultText, { color }]}>
                      {formResultLabel(result)}
                    </Text>
                  </View>
                );
              })}
            </View>
          );
        case 'formPoints':
          return <Text style={[styles.points, { width: column.width }]}>{row.formPoints}</Text>;
        case 'played':
          return <Text style={[styles.cellSmall, { width: column.width }]}>{row.played}</Text>;
        case 'won':
          return <Text style={[styles.cellSmall, { width: column.width }]}>{row.won}</Text>;
        case 'draw':
          return <Text style={[styles.cellSmall, { width: column.width }]}>{row.draw}</Text>;
        case 'lost':
          return <Text style={[styles.cellSmall, { width: column.width }]}>{row.lost}</Text>;
        case 'goalsFor':
          return <Text style={[styles.cellSmall, { width: column.width }]}>{row.goalsFor}</Text>;
        case 'goalsAgainst':
          return (
            <Text style={[styles.cellSmall, { width: column.width }]}>{row.goalsAgainst}</Text>
          );
        case 'goalDifference': {
          const variant =
            row.goalDifference > 0
              ? styles.drPositive
              : row.goalDifference < 0
                ? styles.drNegative
                : null;
          return (
            <Text style={[styles.cellSmall, variant, { width: column.width }]}>
              {formatGoalDifference(row.goalDifference)}
            </Text>
          );
        }
        case 'avgGoals':
          return (
            <Text style={[styles.cellSmall, { width: column.width }]}>
              {row.avgGoals.toFixed(1)}
            </Text>
          );
        case 'over25':
        case 'btts': {
          const value = column.key === 'over25' ? row.over25Pct : row.bttsPct;
          const color =
            value >= 60
              ? theme.colors.accent
              : value >= 45
                ? theme.colors.warning
                : theme.colors.danger;
          return (
            <Text style={[styles.cellSmall, styles.pctStrong, { color, width: column.width }]}>
              {value}%
            </Text>
          );
        }
        case 'points':
        default:
          return <Text style={[styles.points, { width: column.width }]}>{row.points}</Text>;
      }
    },
    [styles, theme.colors.accent, theme.colors.border, theme.colors.danger, theme.colors.warning],
  );
  const rowStyles = useMemo<StandingsRowStyles>(
    () => ({
      logo: styles.logo,
      rank: styles.rank,
      rankTop: styles.rankTop,
      row: styles.row,
      rowContent: styles.rowContent,
      teamCell: styles.teamCell,
      teamName: styles.teamName,
      zoneBar: styles.zoneBar,
    }),
    [styles],
  );
  const renderStandingRow = useCallback(
    ({ index, item }: ListRenderItemInfo<StandingsViewRow>) => (
      <StandingRow
        columns={columns}
        index={index}
        onRowPress={onRowPress}
        renderCellValue={renderCellValue}
        row={item}
        showRank={showRank}
        styles={rowStyles}
        view={view}
      />
    ),
    [columns, onRowPress, renderCellValue, rowStyles, showRank, view],
  );
  const legend = useMemo(
    () =>
      usedRules.length > 0 ? (
        <View style={styles.legendRow} testID="standings.legend">
          {usedRules.map((rule) => (
            <View key={rule.id} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: rule.color }]} />
              <Text style={styles.legendText}>{rule.label}</Text>
            </View>
          ))}
        </View>
      ) : null,
    [styles, usedRules],
  );

  return (
    <View testID="standings.table">
      <View style={styles.headerRow}>
        {showRank ? (
          <Text style={[styles.headerLabel, { width: COL.rank }]} testID="standings.rankHeader">
            #
          </Text>
        ) : null}
        <View style={styles.teamCell}>
          <Text style={styles.headerLabel}>{st('table.team', 'Squadra')}</Text>
        </View>
        {columns.map((column) =>
          column.sortable ? (
            <Pressable
              key={column.key}
              testID={`sort-${column.key}`}
              accessibilityRole="button"
              accessibilityLabel={column.label}
              onPress={() => onSort(column.key as ViewSortColumn)}
              style={[styles.headerCell, { width: column.width }]}
            >
              <View style={styles.headerSortContent}>
                <Text style={styles.headerLabel} numberOfLines={1}>
                  {column.label}
                </Text>
                {sortColumn === column.key ? (
                  <View style={styles.arrowWrap}>
                    {sortDirection === 'asc' ? (
                      <ArrowUp size={10} color={theme.colors.textMuted} />
                    ) : (
                      <ArrowDown size={10} color={theme.colors.textMuted} />
                    )}
                  </View>
                ) : null}
              </View>
            </Pressable>
          ) : (
            <View key={column.key} style={[styles.headerCell, { width: column.width }]}>
              <Text style={styles.headerLabel} numberOfLines={1}>
                {column.label}
              </Text>
            </View>
          ),
        )}
      </View>

      <Animated.FlatList
        {...leagueScroll}
        contentContainerStyle={styles.rowsContent}
        data={rows}
        keyExtractor={standingRowKey}
        ListFooterComponent={legend}
        renderItem={renderStandingRow}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
