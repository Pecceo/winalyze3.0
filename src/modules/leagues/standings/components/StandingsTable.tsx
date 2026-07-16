// File: src/modules/leagues/standings/components/StandingsTable.tsx
// Descrizione: Tabella classifica a card: barra zona colorata (vista Generale), header ordinabili,
//   forma a 5 pallini, vista Gol con Over 2.5% / BTTS% a soglie colorate. Nessuno scroll orizzontale.
// Responsabilità: Render della lista e gestione eventi UI via props.
// Utilizzo: <StandingsTable rows={...} view={...} onSort={...} onRowPress={...} />

import { Image } from 'expo-image';
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';

import { STANDING_RULES, getStandingRuleConfig } from '../constants/standingRules';
import type { StandingsView, StandingsViewRow, ViewSortColumn } from '../hooks/useStandingsViews';
import { st } from '../i18n/register';
import { formatGoalDifference } from '../utils/formatters';
import { getFormDots } from '../utils/formDots';

export interface StandingsTableProps {
  rows: StandingsViewRow[];
  view: StandingsView;
  sortColumn: ViewSortColumn;
  sortDirection: 'asc' | 'desc';
  onSort: (col: ViewSortColumn) => void;
  onRowPress: (teamId: string) => void;
}

type ColumnDef = {
  key: ViewSortColumn | 'form';
  label: string;
  width: number;
  sortable: boolean;
};

const COL = {
  rank: 26,
  small: 26,
  dr: 34,
  form: 66,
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
  const insets = useSafeAreaInsets();

  const styles = useMemo(() => {
    const next: {
      arrowWrap: ViewStyle;
      cellSmall: TextStyle;
      dot: ViewStyle;
      dotsRow: ViewStyle;
      drNegative: TextStyle;
      drPositive: TextStyle;
      headerCell: ViewStyle;
      headerLabel: TextStyle;
      headerRow: ViewStyle;
      headerSortContent: ViewStyle;
      legendDot: ViewStyle;
      legendItem: ViewStyle;
      legendRow: ViewStyle;
      legendText: TextStyle;
      logo: ImageStyle;
      pctStrong: TextStyle;
      points: TextStyle;
      rank: TextStyle;
      rankTop: TextStyle;
      row: ViewStyle;
      rowContent: ViewStyle;
      rowsContent: ViewStyle;
      teamCell: ViewStyle;
      teamName: TextStyle;
      zoneBar: ViewStyle;
    } = {
      arrowWrap: { marginLeft: 2 },
      cellSmall: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      dot: { borderRadius: 4, height: 7, width: 7 },
      dotsRow: { flexDirection: 'row', gap: 3, justifyContent: 'center' },
      drNegative: { color: theme.colors.danger },
      drPositive: { color: theme.colors.accent },
      headerCell: { alignItems: 'center', justifyContent: 'center' },
      headerLabel: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
        letterSpacing: 0.4,
        textTransform: 'uppercase',
      },
      headerRow: {
        alignItems: 'center',
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
      },
      headerSortContent: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
      },
      legendDot: { borderRadius: 2, height: 8, width: 8 },
      legendItem: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs },
      legendRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.md,
        paddingHorizontal: theme.spacing.xs,
        paddingTop: theme.spacing.md,
      },
      legendText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
      },
      logo: { height: 20, marginRight: theme.spacing.xs, width: 20 },
      pctStrong: { fontFamily: theme.fonts.bold },
      points: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
        textAlign: 'center',
      },
      rank: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      rankTop: { color: theme.colors.textPrimary, fontFamily: theme.fonts.bold },
      row: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.md,
        marginBottom: 4,
        overflow: 'hidden',
      },
      rowContent: {
        alignItems: 'center',
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm + 1,
      },
      rowsContent: { paddingBottom: theme.spacing['8xl'] + insets.bottom },
      teamCell: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        minWidth: 0,
        paddingRight: theme.spacing.xs,
      },
      teamName: {
        color: theme.colors.textPrimary,
        flexShrink: 1,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      zoneBar: { borderRadius: 2, bottom: 4, left: 0, position: 'absolute', top: 4, width: 3 },
    };
    return next;
  }, [insets.bottom, theme]);

  const columns = useMemo<ColumnDef[]>(() => {
    if (view === 'goals') {
      return [
        { key: 'played', label: st('table.played', 'G'), width: COL.small, sortable: true },
        { key: 'avgGoals', label: st('table.avgGoals', 'Gol/P'), width: COL.avg, sortable: true },
        { key: 'over25', label: st('table.over25', 'Ov 2.5'), width: COL.pct, sortable: true },
        { key: 'btts', label: st('table.btts', 'BTTS'), width: COL.pct, sortable: true },
      ];
    }
    // Vista Generale: compatta (G · DR · Forma · Pt) per lasciare spazio al NOME leggibile.
    // Il dettaglio V/N/P resta nelle viste Casa/Trasferta.
    if (view === 'general') {
      return [
        { key: 'played', label: st('table.played', 'G'), width: COL.small, sortable: true },
        { key: 'goalDifference', label: st('table.goalDiff', 'DR'), width: COL.dr, sortable: true },
        { key: 'form', label: st('table.form', 'Forma'), width: COL.form, sortable: false },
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

  const renderCellValue = (row: StandingsViewRow, column: ColumnDef) => {
    switch (column.key) {
      case 'played':
        return <Text style={[styles.cellSmall, { width: column.width }]}>{row.played}</Text>;
      case 'won':
        return <Text style={[styles.cellSmall, { width: column.width }]}>{row.won}</Text>;
      case 'draw':
        return <Text style={[styles.cellSmall, { width: column.width }]}>{row.draw}</Text>;
      case 'lost':
        return <Text style={[styles.cellSmall, { width: column.width }]}>{row.lost}</Text>;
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
      case 'form': {
        const dots = getFormDots(row.form);
        return (
          <View style={[styles.dotsRow, { width: column.width }]}>
            {dots.map((d) => {
              const color =
                d.result === 'W'
                  ? theme.colors.success
                  : d.result === 'D'
                    ? theme.colors.warning
                    : d.result === 'L'
                      ? theme.colors.danger
                      : theme.colors.textMuted;
              return <View key={d.key} style={[styles.dot, { backgroundColor: color }]} />;
            })}
          </View>
        );
      }
      case 'avgGoals':
        return (
          <Text style={[styles.cellSmall, { width: column.width }]}>{row.avgGoals.toFixed(1)}</Text>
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
  };

  return (
    <View testID="standings.table">
      <View style={styles.headerRow}>
        <Text style={[styles.headerLabel, { width: COL.rank }]}>#</Text>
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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.rowsContent}>
        {rows.map((row, index) => {
          const rule = view === 'general' ? getStandingRuleConfig(row.ruleTypeId) : null;
          return (
            <View key={row.teamId} style={styles.row}>
              <TouchableRipple
                testID={`row-${index}`}
                accessibilityRole="button"
                accessibilityLabel={`${row.position}: ${row.name}; ${st(
                  'table.points',
                  'Pt',
                )} ${row.points}`}
                onPress={() => onRowPress(row.teamId)}
              >
                <View style={styles.rowContent}>
                  {rule ? <View style={[styles.zoneBar, { backgroundColor: rule.color }]} /> : null}
                  <Text
                    style={[
                      styles.rank,
                      row.position <= 3 ? styles.rankTop : null,
                      { width: COL.rank },
                    ]}
                  >
                    {row.position}
                  </Text>
                  <View style={styles.teamCell}>
                    <Image
                      source={row.logo ? { uri: row.logo } : null}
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
        })}

        {usedRules.length > 0 ? (
          <View style={styles.legendRow} testID="standings.legend">
            {usedRules.map((rule) => (
              <View key={rule.id} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: rule.color }]} />
                <Text style={styles.legendText}>{rule.label}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
