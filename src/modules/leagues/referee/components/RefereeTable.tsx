// File: src/modules/leagues/referee/components/RefereeTable.tsx
// Descrizione: Tabella ordinabile degli arbitri con CTA di navigazione al dettaglio.
// Responsabilità: Renderizzare header e righe, gestire sort UI e press su arbitro.
// Utilizzo: inclusa in RefereeScreen.

// Import librerie di base
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import helper/utilità
// Import componenti/moduli interni
import { refereeTokens as tokens } from '../constants/tokens';
import { rf } from '../i18n/register';
import type { Referee, SortColumn, SortDirection } from '../types';

type RefereeTableProps = {
  referees: Referee[];
  sortColumn: SortColumn;
  sortDirection: SortDirection;
  onSort: (column: SortColumn) => void;
  onPressReferee: (id: string) => void;
  refreshing?: boolean;
  onRefresh?: () => void;
};

const VALUE_COL_WIDTH = tokens.layout.column.value;

const columns: Array<{ key: SortColumn; label: string; width: number }> = [
  { key: 'matchesCount', label: 'table.matches', width: VALUE_COL_WIDTH },
  { key: 'avgFoulsPerMatch', label: 'table.fouls', width: VALUE_COL_WIDTH },
  { key: 'avgYellowCardsPerMatch', label: 'table.yellow', width: VALUE_COL_WIDTH },
  { key: 'avgRedCardsPerMatch', label: 'table.red', width: VALUE_COL_WIDTH },
];

const fallbackLabels: Record<SortColumn, string> = {
  matchesCount: 'Partite',
  avgFoulsPerMatch: 'Falli',
  avgYellowCardsPerMatch: 'Gialli',
  avgRedCardsPerMatch: 'Rossi',
};

export function RefereeTable({
  referees,
  sortColumn,
  sortDirection,
  onSort,
  onPressReferee,
  refreshing,
  onRefresh,
}: RefereeTableProps) {
  const header = useMemo(() => {
    return (
      <View style={ui.headerRow}>
        <Text style={[ui.cellName, ui.headerText]}>
          {rf('table.name', 'Arbitro')}
        </Text>
        {columns.map((col) => (
          <TouchableRipple
            key={col.key}
            style={[ui.headerCell, { width: col.width }]}
            onPress={() => onSort(col.key)}
          >
            <View style={ui.headerCellContent}>
              <Text style={ui.headerText}>
                {rf(col.label, fallbackLabels[col.key])}
              </Text>
              {renderSortIcon(col.key, sortColumn, sortDirection)}
            </View>
          </TouchableRipple>
        ))}
        {refreshing ? (
          <ActivityIndicator size="small" color={tokens.colors.icon} />
        ) : null}
      </View>
    );
  }, [refreshing, sortColumn, sortDirection, onSort]);

  const renderRow = useCallback(
    ({ item }: { item: Referee }) => (
      <TouchableRipple
        style={ui.row}
        onPress={() => onPressReferee(item.id)}
        testID={`referee-row-${item.id}`}
      >
        <View style={ui.rowContent}>
          <View style={ui.nameCell}>
            <Text style={ui.nameText} numberOfLines={2} ellipsizeMode="tail">
              {item.name}
            </Text>
          </View>

          <Text style={[ui.valueCell, { width: VALUE_COL_WIDTH }]}>
            {item.matchesCount}
          </Text>
          <Text style={[ui.valueCell, { width: VALUE_COL_WIDTH }]}>
            {item.avgFoulsPerMatch.toFixed(2)}
          </Text>
          <Text style={[ui.valueCell, { width: VALUE_COL_WIDTH }]}>
            {item.avgYellowCardsPerMatch.toFixed(2)}
          </Text>
          <Text style={[ui.valueCell, { width: VALUE_COL_WIDTH }]}>
            {item.avgRedCardsPerMatch.toFixed(2)}
          </Text>
        </View>
      </TouchableRipple>
    ),
    [onPressReferee],
  );

  const refreshControl = useMemo(
    () =>
      onRefresh ? (
        <RefreshControl
          refreshing={Boolean(refreshing)}
          onRefresh={onRefresh}
          tintColor={tokens.colors.icon}
          colors={[tokens.colors.accent]}
        />
      ) : undefined,
    [onRefresh, refreshing],
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={ui.horizontalContainer}
    >
      <FlatList
        data={referees}
        renderItem={renderRow}
  keyExtractor={(item: { id: string }) => item.id}
        ListHeaderComponent={header}
        refreshControl={refreshControl}
        contentContainerStyle={ui.listContainer}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        testID="referee-table"
      />
    </ScrollView>
  );
}

function renderSortIcon(column: SortColumn, active: SortColumn, direction: SortDirection) {
  if (column !== active) return null;
  return direction === 'asc' ? (
    <ArrowUp size={12} color={tokens.colors.icon} />
  ) : (
    <ArrowDown size={12} color={tokens.colors.icon} />
  );
}

const ui = StyleSheet.create({
  cellName: {
    paddingLeft: tokens.spacing.sm,
    paddingRight: tokens.spacing.sm,
    width: tokens.layout.column.name,
  },
  headerCell: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  headerCellContent: { alignItems: 'center', flexDirection: 'row' },
  headerRow: {
    alignItems: 'center',
    backgroundColor: tokens.colors.surface,
    flexDirection: 'row',
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  headerText: {
    ...tokens.typography.title,
    color: tokens.colors.textPrimary,
    marginRight: tokens.spacing.xs,
  },
  horizontalContainer: {
    paddingBottom: tokens.spacing.sm,
    paddingRight: tokens.spacing.lg,
  },
  listContainer: {
    paddingBottom: tokens.spacing.sm,
  },
  nameCell: {
    paddingLeft: tokens.spacing.sm,
    paddingRight: tokens.spacing.sm,
    width: tokens.layout.column.name,
  },
  nameText: {
    color: tokens.colors.textPrimary,
    fontWeight: '500',
  },
  row: {
    alignItems: 'center',
    backgroundColor: tokens.colors.surface,
    borderBottomColor: tokens.colors.divider,
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  rowContent: { flexDirection: 'row', flex: 1 },
  valueCell: {
    color: tokens.colors.textSecondary,
    textAlign: 'center',
  },
});
