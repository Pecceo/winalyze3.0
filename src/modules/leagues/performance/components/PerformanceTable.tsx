// File: src/modules/leagues/performance/components/PerformanceTable.tsx
// Descrizione: Tabella delle statistiche per squadra con prima colonna sticky e colonne scrollabili.
// Responsabilità: Renderizzare struttura tabellare, gestire interazione sort e selezione squadre.
// Utilizzo: Usata da `PerformanceScreen` come componente principale di visualizzazione.

// Import librerie di base / esterne
import { Image } from 'expo-image';
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

// Import helper/utilità
import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';

import { getPerformanceLayout } from '../constants/layout';
// Import componenti/moduli interni
import { usePerformance } from '../context/PerformanceProvider';
import { lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';
import { getColumns, type HeatDirection } from '../utils/columns';

export type SortDirection = 'asc' | 'desc';
type TableDensity = 'default' | 'fullscreen';
type LeagueInfo = { name?: string | null; logo?: string | null };

// Blurhash generico per caricamento progressivo (11)
const GENERIC_BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj';

type ScrollEventLike = { nativeEvent: { contentOffset: { y: number } } };
type ScrollToOffsetRef = {
  scrollToOffset?: (opts: { offset: number; animated?: boolean }) => void;
};

function useSyncedScroll() {
  const leftRef = useRef<ScrollToOffsetRef | null>(null);
  const rightRef = useRef<ScrollToOffsetRef | null>(null);
  const syncing = useRef(false);

  const syncTo = useCallback(
    (ref: React.MutableRefObject<ScrollToOffsetRef | null>, y: number, animated = false) => {
      if (syncing.current) return;
      syncing.current = true;
      ref.current?.scrollToOffset?.({ offset: y, animated });
      requestAnimationFrame(() => {
        syncing.current = false;
      });
    },
    [],
  );

  const handleLeftScroll = useCallback(
    (event: ScrollEventLike) => syncTo(rightRef, event.nativeEvent.contentOffset.y),
    [syncTo],
  );
  const handleRightScroll = useCallback(
    (event: ScrollEventLike) => syncTo(leftRef, event.nativeEvent.contentOffset.y),
    [syncTo],
  );
  const handleLeftScrollEnd = useCallback(
    (event: ScrollEventLike) => syncTo(rightRef, event.nativeEvent.contentOffset.y, true),
    [syncTo],
  );
  const handleRightScrollEnd = useCallback(
    (event: ScrollEventLike) => syncTo(leftRef, event.nativeEvent.contentOffset.y, true),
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
    handleLeftScrollEnd,
    handleRightScrollEnd,
  } as const;
}

type LogoStyles = {
  logo: ImageStyle;
  logoInitial: TextStyle;
  logoPlaceholder: ViewStyle;
};

function TeamLogo({
  uri,
  name,
  styles,
}: {
  uri?: string | null;
  name: string;
  styles: LogoStyles;
}) {
  const initial = (name?.trim()?.[0] || '?').toUpperCase();
  if (uri && uri.length > 0) {
    return (
      <Image
        source={{ uri }}
        style={styles.logo}
        contentFit="cover"
        cachePolicy="memory-disk"
        placeholder={GENERIC_BLURHASH}
        transition={200}
      />
    );
  }
  return (
    <View style={[styles.logo, styles.logoPlaceholder]} accessibilityElementsHidden>
      <Text style={styles.logoInitial}>{initial}</Text>
    </View>
  );
}

// Nome e ruolo: PerformanceTable — componente presentazionale tabellare.
// Note tecniche: usa memo per colonne; nessun fetch diretto; sort delegato via props.
export function PerformanceTable({
  density = 'default',
  leagueInfo,
  animateRows = true,
}: {
  density?: TableDensity;
  leagueInfo?: LeagueInfo;
  animateRows?: boolean;
}) {
  const theme = useAppTheme();
  const {
    teamStats,
    sortedTeamStats: rowsRaw,
    sortColumn,
    sortDirection,
    setSort: onSort,
    toggleTeam: onTeamPress,
    selectedTeams: selected,
  } = usePerformance();
  const safeTeamStats = teamStats ?? [];
  const rows = rowsRaw ?? [];
  const teamLabel = lp('team', 'Squadra');
  const densityScale = density === 'fullscreen' ? 0.6 : 0.7;
  const columns = useMemo(() => getColumns(theme, densityScale), [theme, densityScale]);
  const layout = useMemo(() => getPerformanceLayout(theme, densityScale), [theme, densityScale]);
  const rowHeight = layout.rowHeight;
  const keyExtractor = useCallback((item: TeamStats) => item.team_id, []);
  const {
    setLeftRef,
    setRightRef,
    handleLeftScroll,
    handleRightScroll,
    handleLeftScrollEnd,
    handleRightScrollEnd,
  } = useSyncedScroll();
  const [sortAnimationKey, setSortAnimationKey] = useState(0);
  const arrowSize = Math.round(theme.fontSizes.sm * densityScale * 1.1);
  const leagueLabel = leagueInfo?.name ?? lp('leagueAverage', 'Media campionato');
  const leagueLogo = leagueInfo?.logo ?? null;
  const splitHeaderLabel = useCallback((_key: string, label: string) => {
    const trimmed = label.trim();
    const parts = trimmed.split(/\s+/);
    if (parts.length <= 1) return { main: trimmed, tag: null };
    const last = parts[parts.length - 1] ?? '';
    const tagCandidates = new Set([
      'Effettuati',
      'Effettuate',
      'Subiti',
      'Subite',
      'for',
      'against',
    ]);
    if (!tagCandidates.has(last)) return { main: trimmed, tag: null };
    return { main: parts.slice(0, -1).join(' '), tag: last };
  }, []);
  const averageStats = useMemo(() => {
    if (!safeTeamStats.length || !columns.length) return null;
    const averages: Record<string, number> = {};
    columns.forEach((col) => {
      if (col.key === 'avg_possession') return;
      const values = safeTeamStats
        .map((row) => Number(row[col.key as keyof TeamStats] ?? 0))
        .filter((value) => Number.isFinite(value));
      const sum = values.reduce((acc, value) => acc + value, 0);
      averages[col.key] = values.length ? sum / values.length : 0;
    });
    return averages;
  }, [columns, safeTeamStats]);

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
    return (value: number, average: number, direction: HeatDirection) => {
      if (!Number.isFinite(value) || !Number.isFinite(average) || average === 0) return null;
      const delta = (value - average) / Math.abs(average);
      const directionalDelta = direction === 'lower-is-better' ? -delta : delta;
      const scale = 0.3;
      const clamped = Math.max(-1, Math.min(1, directionalDelta / scale));
      if (clamped >= 0) return mix(warning, success, clamped);
      return mix(warning, danger, Math.abs(clamped));
    };
  }, [theme]);

  const RowWrapper = useMemo(
    () => (animateRows ? Animated.View : View),
    [animateRows],
  ) as React.ComponentType<React.ComponentProps<typeof View>>;
  const rowAnimationProps = animateRows
    ? { entering: FadeIn.duration(800), exiting: FadeOut.duration(800) }
    : undefined;

  const columnWidths = useMemo(() => {
    const next: Record<string, ViewStyle> = {};
    columns.forEach((col) => {
      next[col.key] = { width: col.width };
    });
    return next;
  }, [columns]);

  const styles = useMemo(() => {
    const next: {
      activeCell: ViewStyle;
      activeCellText: TextStyle;
      cell: ViewStyle;
      cellText: TextStyle;
      dataRow: ViewStyle;
      averageRow: ViewStyle;
      averageDataRow: ViewStyle;
      averageCellText: TextStyle;
      firstCol: ViewStyle;
      firstHeaderRow: ViewStyle;
      firstRow: ViewStyle;
      firstRowContent: ViewStyle;
      firstRowSelected: ViewStyle;
      firstRowContentWrap: ViewStyle;
      hPad: ViewStyle;
      headerCell: ViewStyle;
      headerCellActive: ViewStyle;
      headerCellContent: ViewStyle;
      headerLabel: TextStyle;
      headerLabelActive: TextStyle;
      headerTag: TextStyle;
      headerRow: ViewStyle;
      logo: ImageStyle;
      logoInitial: TextStyle;
      logoPlaceholder: ViewStyle;
      scroll: ViewStyle;
      teamHeader: TextStyle;
      teamHeaderCell: ViewStyle;
      teamName: TextStyle;
      wrap: ViewStyle;
    } = {
      activeCell: { backgroundColor: theme.colors.transparent },
      activeCellText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
      },
      cell: {
        alignItems: 'center',
        borderBottomColor: theme.colors.glassBorder,
        borderBottomWidth: 1,
        height: layout.rowHeight,
        justifyContent: 'center',
        marginRight: theme.spacing.sm,
      },
      cellText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: Math.round(theme.fontSizes.sm * densityScale),
      },
      dataRow: { flexDirection: 'row' },
      averageRow: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderBottomColor: theme.colors.glassBorder,
        borderBottomWidth: 1,
        borderRightColor: theme.colors.glassBorder,
        borderRightWidth: 1,
        flexDirection: 'row',
        height: layout.rowHeight,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
      },
      averageDataRow: {
        backgroundColor: theme.colors.transparent,
        flexDirection: 'row',
      },
      averageCellText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.round(theme.fontSizes.sm * densityScale),
      },
      firstCol: {
        backgroundColor: theme.colors.transparent,
        width: layout.firstColWidth,
        zIndex: 10,
      },
      firstHeaderRow: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderRightColor: theme.colors.glassBorder,
        borderRightWidth: 1,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        height: layout.headerHeight,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
      },
      firstRow: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderBottomColor: theme.colors.glassBorder,
        borderBottomWidth: 1,
        borderRightColor: theme.colors.glassBorder,
        borderRightWidth: 1,
        flexDirection: 'row',
        height: layout.rowHeight,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
      },
      firstRowSelected: {
        backgroundColor: theme.colors.accentSoft,
      },
      firstRowContent: {
        alignItems: 'center',
        flexDirection: 'row',
        width: layout.teamColWidth,
      },
      firstRowContentWrap: { alignItems: 'center', flexDirection: 'row' },
      hPad: { paddingRight: theme.spacing.lg },
      headerCell: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.xs,
        height: '100%',
        justifyContent: 'center',
        marginRight: theme.spacing.sm,
      },
      headerCellActive: { backgroundColor: theme.colors.transparent },
      headerCellContent: { alignItems: 'center', flexDirection: 'column', gap: theme.spacing.xs },
      headerLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.round(theme.fontSizes.xs * densityScale),
        lineHeight: Math.round(theme.fontSizes.xs * densityScale * 1.2),
        textAlign: 'center',
      },
      headerLabelActive: { color: theme.colors.accent },
      headerTag: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.round(theme.fontSizes.xs * densityScale),
        textAlign: 'center',
      },
      headerRow: {
        backgroundColor: theme.colors.transparent,
        flexDirection: 'row',
        height: layout.headerHeight,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
      },
      logo: {
        height: layout.logoSize,
        marginRight: theme.spacing.sm,
        width: layout.logoSize,
      },
      logoInitial: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.round(theme.fontSizes.xs * densityScale),
      },
      logoPlaceholder: {
        alignItems: 'center',
        backgroundColor: theme.colors.divider,
        borderRadius: theme.borderRadii.xs,
        justifyContent: 'center',
      },
      scroll: { flex: 1 },
      teamHeader: { paddingLeft: theme.spacing.sm },
      teamHeaderCell: { justifyContent: 'center', width: layout.teamColWidth },
      teamName: {
        color: theme.colors.textPrimary,
        flex: 1,
        flexShrink: 1,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.round(theme.fontSizes.sm * densityScale),
      },
      wrap: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.transparent,
        borderRadius: 0,
        borderWidth: 0,
        flex: 1,
        flexDirection: 'row',
        overflow: 'hidden',
      },
    };

    return next;
  }, [densityScale, layout, theme]);

  const handleSortPress = useCallback(
    (columnKey: keyof TeamStats) => {
      onSort(columnKey);
      setSortAnimationKey((k) => k + 1);
    },
    [onSort],
  );

  // Render JSX
  return (
    <View style={styles.wrap}>
      {/* First sticky column */}
      <View style={styles.firstCol} testID="first-col">
        <View style={styles.firstHeaderRow}>
          <View style={styles.teamHeaderCell}>
            <Text style={[styles.headerLabel, styles.teamHeader]}>{teamLabel}</Text>
          </View>
        </View>
        {averageStats ? (
          <View style={styles.averageRow} testID="league-average-row">
            <View style={styles.firstRowContentWrap}>
              <View style={styles.firstRowContent}>
                <TeamLogo uri={leagueLogo} name={leagueLabel} styles={styles} />
                <Text numberOfLines={1} ellipsizeMode="tail" style={styles.teamName}>
                  {leagueLabel}
                </Text>
              </View>
            </View>
          </View>
        ) : null}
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
          renderItem={({ item: r }: { item: TeamStats }) => {
            const isSelected = selected[0] === r.team_id;
            const name = r.team?.name?.trim() || t('common.unknown', 'Sconosciuto');
            return (
              <RowWrapper key={`${r.team_id}-${sortAnimationKey}`} {...rowAnimationProps}>
                <TouchableRipple
                  testID={`row-${r.team_id}`}
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${name}${isSelected ? ' selezionata' : ''}`}
                  accessibilityHint={
                    isSelected
                      ? lp('a11y.deselect', 'Tocca per deselezionare')
                      : lp('a11y.select', 'Tocca per selezionare')
                  }
                  style={[styles.firstRow, isSelected ? styles.firstRowSelected : null]}
                  onPress={() => onTeamPress(r.team_id)}
                >
                  <View
                    style={styles.firstRowContentWrap}
                    testID={`league.performance.team.${r.team_id}`}
                  >
                    <View style={styles.firstRowContent}>
                      <TeamLogo uri={r.team?.logo ?? null} name={name} styles={styles} />
                      <Text numberOfLines={1} ellipsizeMode="tail" style={styles.teamName}>
                        {name}
                      </Text>
                    </View>
                  </View>
                </TouchableRipple>
              </RowWrapper>
            );
          }}
          onScroll={handleLeftScroll}
          onScrollEndDrag={handleLeftScrollEnd}
          onMomentumScrollEnd={handleLeftScrollEnd}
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
        contentContainerStyle={styles.hPad}
        style={styles.scroll}
        testID="scroll-area"
      >
        <View>
          <View style={styles.headerRow}>
            {columns.map((c) => {
              const active = sortColumn === (c.key as keyof TeamStats);
              const headerParts = splitHeaderLabel(c.key, c.label);
              return (
                <TouchableRipple
                  key={c.key}
                  testID={`col-header-${c.key}`}
                  style={[
                    styles.headerCell,
                    active && styles.headerCellActive,
                    columnWidths[c.key],
                  ]}
                  accessibilityLabel={c.label}
                  onPress={() => handleSortPress(c.key as keyof TeamStats)}
                >
                  <View style={styles.headerCellContent}>
                    <Text
                      testID={`league.performance.header.${c.key}.main`}
                      style={[styles.headerLabel, active && styles.headerLabelActive]}
                      numberOfLines={2}
                      ellipsizeMode="tail"
                    >
                      {headerParts.main}
                    </Text>
                    {headerParts.tag ? (
                      <Text
                        testID={`league.performance.header.${c.key}.tag`}
                        style={styles.headerTag}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {headerParts.tag}
                      </Text>
                    ) : null}
                    {active ? (
                      sortDirection === 'asc' ? (
                        <ArrowUp size={arrowSize} color={theme.colors.accent} />
                      ) : (
                        <ArrowDown size={arrowSize} color={theme.colors.accent} />
                      )
                    ) : null}
                  </View>
                </TouchableRipple>
              );
            })}
          </View>
          {averageStats ? (
            <View style={styles.averageDataRow}>
              {columns.map((c) => {
                if (c.key === 'avg_possession') {
                  return (
                    <View key={c.key} style={[styles.cell, columnWidths[c.key]]}>
                      <Text style={styles.averageCellText} />
                    </View>
                  );
                }
                const raw = averageStats[c.key];
                const display = c.format ? c.format(raw) : String(raw ?? '');
                return (
                  <View key={c.key} style={[styles.cell, columnWidths[c.key]]}>
                    <Text style={styles.averageCellText}>{display}</Text>
                  </View>
                );
              })}
            </View>
          ) : null}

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
              <RowWrapper
                key={`${r.team_id}-${sortAnimationKey}`}
                {...rowAnimationProps}
                style={styles.dataRow}
              >
                {columns.map((c) => {
                  const active = sortColumn === (c.key as keyof TeamStats);
                  const raw = r[c.key as keyof TeamStats];
                  const display = c.format ? c.format(raw) : String(raw ?? '');
                  const avg = averageStats?.[c.key];
                  const valueNum = Number(raw ?? 0);
                  const heatColor =
                    avg !== undefined && c.heatDirection
                      ? getHeatColor(valueNum, avg, c.heatDirection)
                      : null;
                  return (
                    <View
                      key={c.key}
                      style={[styles.cell, active && styles.activeCell, columnWidths[c.key]]}
                    >
                      <Text
                        testID={`league.performance.cell.${r.team_id}.${c.key}`}
                        style={[
                          styles.cellText,
                          active && styles.activeCellText,
                          heatColor ? { color: heatColor } : null,
                        ]}
                      >
                        {display}
                      </Text>
                    </View>
                  );
                })}
              </RowWrapper>
            )}
            onScroll={handleRightScroll}
            onScrollEndDrag={handleRightScrollEnd}
            onMomentumScrollEnd={handleRightScrollEnd}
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
// Esportazioni: named export PerformanceTable.
