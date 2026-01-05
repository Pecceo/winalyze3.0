// File: src/modules/leagues/performance/components/PerformanceTable.tsx
// Descrizione: Tabella delle statistiche per squadra con prima colonna sticky e colonne scrollabili.
// Responsabilità: Renderizzare struttura tabellare, gestire interazione sort e selezione squadre.
// Utilizzo: Usata da `PerformanceScreen` come componente principale di visualizzazione.

// Import librerie di base / esterne
import { Image } from 'expo-image';
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

// Import helper/utilità
import { t } from '@/core/i18n';

// Import stili o tema
import { tokens } from '../constants/tokens';
// Import componenti/moduli interni
import { usePerformance } from '../context/PerformanceProvider';
import { lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';
import { getColumns } from '../utils/columns';

export type SortDirection = 'asc' | 'desc';

// Blurhash generico per caricamento progressivo (11)
const GENERIC_BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj';

type ScrollEventLike = { nativeEvent: { contentOffset: { y: number } } };
type ScrollToOffsetRef = { scrollToOffset?: (opts: { offset: number; animated?: boolean }) => void };

function useSyncedScroll() {
  const leftRef = useRef<ScrollToOffsetRef | null>(null);
  const rightRef = useRef<ScrollToOffsetRef | null>(null);
  const syncing = useRef(false);

  const syncTo = useCallback((ref: React.MutableRefObject<ScrollToOffsetRef | null>, y: number) => {
    if (syncing.current) return;
    syncing.current = true;
    ref.current?.scrollToOffset?.({ offset: y, animated: false });
    requestAnimationFrame(() => {
      syncing.current = false;
    });
  }, []);

  const handleLeftScroll = useCallback(
    (event: ScrollEventLike) => syncTo(rightRef, event.nativeEvent.contentOffset.y),
    [syncTo],
  );
  const handleRightScroll = useCallback(
    (event: ScrollEventLike) => syncTo(leftRef, event.nativeEvent.contentOffset.y),
    [syncTo],
  );

  const setLeftRef = useCallback((node: unknown) => {
    leftRef.current = node as ScrollToOffsetRef | null;
  }, []);
  const setRightRef = useCallback((node: unknown) => {
    rightRef.current = node as ScrollToOffsetRef | null;
  }, []);

  return {
    setLeftRef,
    setRightRef,
    handleLeftScroll,
    handleRightScroll,
  } as const;
}

function TeamLogo({ uri, name }: { uri?: string | null; name: string }) {
  const initial = (name?.trim()?.[0] || '?').toUpperCase();
  if (uri && uri.length > 0) {
    return (
      <Image
        source={{ uri }}
        style={ui.logo}
        contentFit="cover"
        cachePolicy="memory-disk"
        placeholder={GENERIC_BLURHASH}
        transition={200}
      />
    );
  }
  return (
    <View style={[ui.logo, ui.logoPlaceholder]} accessibilityElementsHidden>
      <Text style={ui.logoInitial}>{initial}</Text>
    </View>
  );
}

// Nome e ruolo: PerformanceTable — componente presentazionale tabellare.
// Note tecniche: usa memo per colonne; nessun fetch diretto; sort delegato via props.
export function PerformanceTable() {
  const {
    sortedTeamStats: rows,
    sortColumn,
    sortDirection,
    setSort: onSort,
    toggleTeam: onTeamPress,
    selectedTeams: selected,
  } = usePerformance();
  const teamLabel = lp('team', 'Squadra');
  // Rimozione dipendenza fittizia (LP-023) — colonne statiche
  const columns = useMemo(() => getColumns(), []);
  const RANK_WIDTH = 48;
  const FIRST_COL_WIDTH = tokens.size.firstColWidth + RANK_WIDTH;
  const rowHeight = tokens.size.rowHeight;
  const keyExtractor = useCallback((item: TeamStats) => item.team_id, []);
  const { setLeftRef, setRightRef, handleLeftScroll, handleRightScroll } = useSyncedScroll();
  const [sortAnimationKey, setSortAnimationKey] = useState(0);

  const handleSortPress = useCallback(
    (columnKey: keyof TeamStats) => {
      onSort(columnKey);
      setSortAnimationKey((k) => k + 1);
    },
    [onSort],
  );

  // Render JSX
  return (
    <View style={ui.wrap}>
      {/* First sticky column */}
      <View style={[ui.firstCol, { width: FIRST_COL_WIDTH }]} testID="first-col">
        <View style={ui.firstHeaderRow}>
          <View style={[ui.rankHeaderCell, { width: RANK_WIDTH }]}> 
            <Text style={ui.headerLabel}>#</Text>
          </View>
          <View style={[ui.teamHeaderCell, { width: tokens.size.firstColWidth }]}>
            <Text style={[ui.headerLabel, ui.teamHeader]}>{teamLabel}</Text>
          </View>
        </View>
        <FlatList
          testID="first-col-list"
          ref={(node: unknown) => {
            setLeftRef(node);
          }}
          data={rows}
          keyExtractor={keyExtractor}
          getItemLayout={(_: unknown, index: number) => ({
            length: rowHeight,
            offset: rowHeight * index,
            index,
          })}
          renderItem={({ item: r, index: idx }: { item: TeamStats; index: number }) => {
            const isSelected = selected.length > 0 && selected.includes(r.team_id);
            const name = r.team?.name?.trim() || t('common.unknown', 'Sconosciuto');
            return (
              <Animated.View
                key={`${r.team_id}-${sortAnimationKey}`}
                entering={FadeIn.duration(1000)}
                exiting={FadeOut.duration(1000)}
              >
                <TouchableRipple
                  testID={`row-${r.team_id}`}
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${name}${isSelected ? ' selezionata' : ''}`}
                  accessibilityHint={
                    isSelected
                      ? lp('a11y.deselect', 'Tocca per deselezionare')
                      : lp('a11y.select', 'Tocca per selezionare')
                  }
                  style={[ui.firstRow, selected.length === 1 && isSelected && ui.selected]}
                  onPress={() => onTeamPress(r.team_id)}
                >
                  <View style={ui.firstRowContentWrap}>
                    <View style={[ui.rankCell, { width: RANK_WIDTH }]}> 
                      <Text style={ui.cellText}>{idx + 1}</Text>
                    </View>
                    <View style={[ui.firstRowContent, { width: tokens.size.firstColWidth }]}>
                      <TeamLogo uri={r.team?.logo ?? null} name={name} />
                      <Text numberOfLines={1} ellipsizeMode="tail" style={ui.teamName}>
                        {name}
                      </Text>
                    </View>
                  </View>
                </TouchableRipple>
              </Animated.View>
            );
          }}
          onScroll={handleLeftScroll}
          scrollEventThrottle={16}
          removeClippedSubviews
          initialNumToRender={20}
          windowSize={10}
        />
      </View>

      {/* Scrollable columns */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={ui.hPad}
        style={ui.scroll}
        testID="scroll-area"
      >
        <View>
          <View style={ui.headerRow}>
            {columns.map((c) => {
              const active = sortColumn === (c.key as keyof TeamStats);
              return (
                <TouchableRipple
                  key={c.key}
                  testID={`col-header-${c.key}`}
                  style={[ui.headerCell, active && ui.headerCellActive, { width: c.width }]}
                  onPress={() => handleSortPress(c.key as keyof TeamStats)}
                >
                  <View style={ui.headerCellContent}>
                    <Text style={[ui.headerLabel, active && ui.headerLabelActive]}>{c.label}</Text>
                    {active ? (
                      sortDirection === 'asc' ? (
                        <ArrowUp size={16} color={tokens.colors.highlight} />
                      ) : (
                        <ArrowDown size={16} color={tokens.colors.highlight} />
                      )
                    ) : null}
                  </View>
                </TouchableRipple>
              );
            })}
          </View>

          <FlatList
            testID="data-list"
            ref={(node: unknown) => {
              setRightRef(node);
            }}
            data={rows}
            keyExtractor={keyExtractor}
            getItemLayout={(_: unknown, index: number) => ({
              length: rowHeight,
              offset: rowHeight * index,
              index,
            })}
            renderItem={({ item: r }: { item: TeamStats }) => (
              <Animated.View
                key={`${r.team_id}-${sortAnimationKey}`}
                entering={FadeIn.duration(1000)}
                exiting={FadeOut.duration(1000)}
                style={ui.dataRow}
              >
                {columns.map((c) => {
                  const active = sortColumn === (c.key as keyof TeamStats);
                  const raw = r[c.key as keyof TeamStats];
                  const display = c.format ? c.format(raw) : String(raw ?? '');
                  return (
                    <View
                      key={c.key}
                      style={[ui.cell, active && ui.activeCell, { width: c.width }]}
                    >
                      <Text style={[ui.cellText, active && ui.activeCellText]}>{display}</Text>
                    </View>
                  );
                })}
              </Animated.View>
            )}
            onScroll={handleRightScroll}
            scrollEventThrottle={16}
            removeClippedSubviews
            initialNumToRender={20}
            windowSize={10}
          />
        </View>
      </ScrollView>
    </View>
  );
}

// Stili locali (nessun hard-coded: utilizzo tokens)
const ui = StyleSheet.create({
  activeCell: { backgroundColor: tokens.colors.activeColumnBg },
  activeCellText: { color: tokens.colors.text },
  cell: {
    alignItems: 'center',
    borderBottomColor: tokens.colors.border,
    borderBottomWidth: 1,
    height: tokens.size.rowHeight,
    justifyContent: 'center',
    marginRight: tokens.spacing.sm,
  },
  cellText: { color: tokens.colors.text },
  dataRow: { flexDirection: 'row' },
  firstCol: {
    backgroundColor: tokens.colors.background,
    zIndex: 10,
  },
  firstHeaderRow: {
    alignItems: 'center',
    backgroundColor: tokens.colors.background,
    borderRightColor: tokens.colors.border,
    borderRightWidth: 1,
    flexDirection: 'row',
    gap: tokens.spacing.xs,
    height: tokens.size.headerHeight,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  firstRow: {
    alignItems: 'center',
    backgroundColor: tokens.colors.background,
    borderBottomColor: tokens.colors.border,
    borderBottomWidth: 1,
    borderRightColor: tokens.colors.border,
    borderRightWidth: 1,
    flexDirection: 'row',
    height: tokens.size.rowHeight,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  firstRowContent: { alignItems: 'center', flex: 1, flexDirection: 'row' },
  firstRowContentWrap: { alignItems: 'center', flexDirection: 'row' },
  hPad: { paddingRight: tokens.spacing.lg },
  headerCell: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.xs,
    height: '100%',
    justifyContent: 'center',
    marginRight: tokens.spacing.sm,
  },
  headerCellActive: { backgroundColor: tokens.colors.activeColumnBg },
  headerCellContent: { alignItems: 'center', flexDirection: 'row', gap: tokens.spacing.xs },
  headerLabel: { color: tokens.colors.text, fontWeight: '500', textAlign: 'center' },
  headerLabelActive: { color: tokens.colors.highlight },
  headerRow: {
    backgroundColor: tokens.colors.background,
    flexDirection: 'row',
    height: tokens.size.headerHeight,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  logo: { height: tokens.size.logo, marginRight: tokens.spacing.sm, width: tokens.size.logo },
  logoInitial: { color: tokens.colors.textMuted, fontWeight: '600' },
  logoPlaceholder: {
    alignItems: 'center',
    backgroundColor: tokens.colors.divider,
    borderRadius: 4,
    justifyContent: 'center',
  },
  rankCell: { justifyContent: 'center' },
  rankHeaderCell: { justifyContent: 'center' },
  scroll: { flex: 1 },
  selected: { borderColor: tokens.colors.highlight, borderWidth: 2 },
  teamHeader: { paddingLeft: tokens.spacing.sm },
  teamHeaderCell: { justifyContent: 'center' },
  teamName: { color: tokens.colors.text, flexShrink: 1, flex: 1 },
  wrap: { flex: 1, flexDirection: 'row' },
});

// Esportazioni: named export PerformanceTable.
