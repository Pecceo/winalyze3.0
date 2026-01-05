// File: src/modules/leagues/standings/components/StandingsTable.tsx
// Descrizione: Tabella classifica con header ordinabile e righe interattive.
// Responsabilità: Render della lista e gestione eventi UI via props.
// Utilizzo: <StandingsTable data={...} sort={...} onSort={...} ... />

// Import librerie di base
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { useCallback, useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { getStandingsLayout } from '../constants/layout';
import { SortColumn } from '../hooks/useStandings';
import { st } from '../i18n/register';
import { Standing } from '../services/schemas';

import { StandingsRow } from './StandingsRow';

export interface StandingsTableProps {
  data: Standing[];
  sortColumn: SortColumn;
  sortDirection: 'asc' | 'desc';
  onSort: (col: SortColumn) => void;
  viewMode: 'compact' | 'full';
  onRowPress: (teamId: string) => void;
}

export function StandingsTable({
  data,
  sortColumn,
  sortDirection,
  onSort,
  viewMode,
  onRowPress,
}: StandingsTableProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const isCompact = viewMode === 'compact';
    const layout = getStandingsLayout(theme);
    const smallColumns = isCompact ? 5 : 8;
    const headerMinWidth =
      layout.col.rank +
      layout.col.team +
      layout.col.small * smallColumns +
      (isCompact ? 0 : layout.col.form) +
      theme.spacing.sm * 2;
    const headerWidth = isCompact ? '100%' : headerMinWidth;
    const headerFontSize = theme.fontSizes.xs;
    const next: {
      cellRank: TextStyle;
      cellTeam: TextStyle;
      formCell: ViewStyle;
      header: ViewStyle;
      headerCellRank: ViewStyle;
      headerCellSmall: ViewStyle;
      headerCellTeam: ViewStyle;
      headerLabel: TextStyle;
      headerSort: ViewStyle;
      headerSortContent: ViewStyle;
      headerSortIcon: ViewStyle;
      scrollContent: ViewStyle;
    } = {
      cellRank: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: headerFontSize,
        textAlign: 'center',
        width: layout.col.rank,
      },
      cellTeam: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: headerFontSize,
        width: layout.col.team,
      },
      formCell: {
        alignItems: 'center',
        flexShrink: 0,
        justifyContent: 'center',
        width: layout.col.form,
      },
      header: {
        alignItems: 'center',
        backgroundColor: theme.colors.glassOverlay,
        flexDirection: 'row',
        flexWrap: 'nowrap',
        justifyContent: 'flex-start',
        minHeight: layout.header.height,
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: theme.spacing.xs,
        width: headerWidth,
      },
      headerCellRank: {
        alignItems: 'center',
        flexShrink: 0,
        justifyContent: 'center',
        width: layout.col.rank,
      },
      headerCellSmall: {
        alignItems: 'center',
        flexShrink: 0,
        justifyContent: 'center',
        width: layout.col.small,
      },
      headerCellTeam: {
        flexShrink: 0,
        justifyContent: 'center',
        width: layout.col.team,
      },
      headerLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: headerFontSize,
      },
      headerSort: { alignItems: 'center', justifyContent: 'center', width: '100%' },
      headerSortContent: {
        alignItems: 'center',
        flexDirection: 'row',
        flexWrap: 'nowrap',
        justifyContent: 'center',
      },
      headerSortIcon: { marginLeft: theme.spacing.xs },
      scrollContent: { paddingRight: theme.spacing.lg },
    };

    return next;
  }, [theme, viewMode]);
  const labels = {
    team: st('table.team', 'Squadra'),
    played: st('table.played', 'G'),
    won: st('table.won', 'V'),
    draw: st('table.draw', 'N'),
    lost: st('table.lost', 'P'),
    goalsFor: st('table.goalsFor', 'GF'),
    goalsAgainst: st('table.goalsAgainst', 'GS'),
    goalDiff: st('table.goalDiff', 'DR'),
    form: st('table.form', 'Forma'),
    points: st('table.points', 'Pt'),
  };
  const handlePress = useCallback(
    (teamId: string) => {
      onRowPress(teamId);
    },
    [onRowPress],
  );

  const SortHeader = ({
    label,
    col,
    active,
    dir,
  }: {
    label: string;
    col: SortColumn;
    active: boolean;
    dir: 'asc' | 'desc';
  }) => {
    const a11y = `${label}. Ordina ${
      active ? (dir === 'asc' ? 'discendente' : 'ascendente') : ''
    }`.trim();
    return (
      <TouchableRipple
        testID={`sort-${col}`}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        style={styles.headerSort}
        onPress={() => onSort(col)}
      >
        <View style={styles.headerSortContent}>
          <Text style={styles.headerLabel} numberOfLines={1} ellipsizeMode="clip">
            {label}
          </Text>
          {active ? (
            <View style={styles.headerSortIcon}>
              {dir === 'asc' ? (
                <ArrowUp size={12} color={theme.colors.textMuted} />
              ) : (
                <ArrowDown size={12} color={theme.colors.textMuted} />
              )}
            </View>
          ) : null}
        </View>
      </TouchableRipple>
    );
  };

  const headerRow = (
    <View style={styles.header}>
      <View style={styles.headerCellRank}>
        <Text
          style={[styles.cellRank, styles.headerLabel]}
          numberOfLines={1}
          ellipsizeMode="clip"
        >
          #
        </Text>
      </View>
      <View style={styles.headerCellTeam}>
        <Text
          style={[styles.cellTeam, styles.headerLabel]}
          numberOfLines={1}
          ellipsizeMode="clip"
        >
          {labels.team}
        </Text>
      </View>
      <View style={styles.headerCellSmall}>
        <SortHeader
          label={labels.played}
          col="played"
          active={sortColumn === 'played'}
          dir={sortDirection}
        />
      </View>
      <View style={styles.headerCellSmall}>
        <SortHeader
          label={labels.won}
          col="won"
          active={sortColumn === 'won'}
          dir={sortDirection}
        />
      </View>
      <View style={styles.headerCellSmall}>
        <SortHeader
          label={labels.draw}
          col="draw"
          active={sortColumn === 'draw'}
          dir={sortDirection}
        />
      </View>
      <View style={styles.headerCellSmall}>
        <SortHeader
          label={labels.lost}
          col="lost"
          active={sortColumn === 'lost'}
          dir={sortDirection}
        />
      </View>
      {viewMode === 'full' && (
        <>
          <View style={styles.headerCellSmall}>
            <SortHeader
              label={labels.goalsFor}
              col="goals_for"
              active={sortColumn === 'goals_for'}
              dir={sortDirection}
            />
          </View>
          <View style={styles.headerCellSmall}>
            <SortHeader
              label={labels.goalsAgainst}
              col="goals_against"
              active={sortColumn === 'goals_against'}
              dir={sortDirection}
            />
          </View>
          <View style={styles.headerCellSmall}>
            <SortHeader
              label={labels.goalDiff}
              col="goalDifference"
              active={sortColumn === 'goalDifference'}
              dir={sortDirection}
            />
          </View>
          <View style={styles.formCell}>
            <Text style={styles.headerLabel} numberOfLines={1} ellipsizeMode="clip">
              {labels.form}
            </Text>
          </View>
        </>
      )}
      <View style={styles.headerCellSmall}>
        <SortHeader
          label={labels.points}
          col="points"
          active={sortColumn === 'points'}
          dir={sortDirection}
        />
      </View>
    </View>
  );

  const rowsList = (
    <ScrollView showsVerticalScrollIndicator={false}>
      {data.map((item, index) => (
        <StandingsRow
          key={item.team_id}
          item={item}
          index={index}
          viewMode={viewMode}
          onPress={handlePress}
        />
      ))}
    </ScrollView>
  );

  if (viewMode === 'full') {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View>
          {headerRow}
          {rowsList}
        </View>
      </ScrollView>
    );
  }

  return (
    <View>
      {headerRow}
      {rowsList}
    </View>
  );
}
