// File: src/modules/leagues/standings/components/StandingsTable.tsx
// Descrizione: Tabella classifica con header ordinabile e righe interattive.
// Responsabilità: Render della lista e gestione eventi UI via props.
// Utilizzo: <StandingsTable data={...} sort={...} onSort={...} ... />

// Import librerie di base
import { Image } from 'expo-image';
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import type { ImageStyle, LayoutChangeEvent, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';

import { getStandingsLayout } from '../constants/layout';
import { SortColumn } from '../hooks/useStandings';
import { st } from '../i18n/register';
import type { Standing } from '../services/schemas';
import { formatGoalDifference } from '../utils/formatters';
import { getFormDots } from '../utils/formDots';
import { resolveStandingPosition } from '../utils/position';

import { StandingRankBadge } from './StandingRankBadge';
import { StandingsRow } from './StandingsRow';

type ScrollEventLike = { nativeEvent: { contentOffset: { y: number } } };

type ScrollSyncRef = {
  scrollTo?: (opts: { y?: number; animated?: boolean }) => void;
};

type RuleToast = {
  color: string;
  label: string;
  textColor: string;
};

const RULE_TOAST_DURATION_MS = 2200;

function useSyncedScroll() {
  const leftRef = useRef<ScrollSyncRef | null>(null);
  const rightRef = useRef<ScrollSyncRef | null>(null);
  const syncing = useRef(false);

  const syncTo = useCallback(
    (ref: React.MutableRefObject<ScrollSyncRef | null>, y: number, animated = false) => {
      if (syncing.current) return;
      syncing.current = true;
      ref.current?.scrollTo?.({ y, animated });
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
    leftRef.current = node as ScrollSyncRef | null;
  }, []);
  const setRightRef = useCallback((node: unknown) => {
    rightRef.current = node as ScrollSyncRef | null;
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
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [containerWidth, setContainerWidth] = useState(0);
  const [ruleToast, setRuleToast] = useState<RuleToast | null>(null);
  const availableWidth = Math.max(
    0,
    (containerWidth > 0 ? containerWidth : width - theme.spacing.lg * 2) - theme.spacing.xs * 2,
  );
  const smallColumns = viewMode === 'compact' ? 5 : 8;
  const layout = useMemo(
    () =>
      getStandingsLayout(theme, {
        availableWidth,
        smallColumns,
        includeForm: viewMode === 'full',
      }),
    [availableWidth, smallColumns, theme, viewMode],
  );
  const styles = useMemo(() => {
    const isCompact = viewMode === 'compact';
    const headerMinWidth =
      layout.col.rank +
      layout.col.team +
      layout.col.small * smallColumns +
      (isCompact ? 0 : layout.col.form) +
      theme.spacing.xs * 2;
    const headerWidth = isCompact ? '100%' : headerMinWidth;
    const headerFontSize = theme.fontSizes.xs;
    const bottomPadding = theme.spacing['8xl'] + insets.bottom;
    const headerMargin = theme.spacing.sm;
    const leftWidth = layout.col.rank + layout.col.team + theme.spacing.xs * 2;
    const rightViewportWidth = Math.max(0, availableWidth - leftWidth);
    const rightWidth =
      layout.col.small * smallColumns + (isCompact ? 0 : layout.col.form) + theme.spacing.xs * 2;
    const teamNameWidth = Math.max(0, layout.col.team - layout.logo.size - theme.spacing.xs);
    const next: {
      cellRank: TextStyle;
      cellSmall: TextStyle;
      cellSmallBold: TextStyle;
      cellTeam: TextStyle;
      dot: ViewStyle;
      dotDefault: ViewStyle;
      dotDraw: ViewStyle;
      dotLoss: ViewStyle;
      dotWin: ViewStyle;
      dotsRow: ViewStyle;
      formCell: ViewStyle;
      fullLeft: ViewStyle;
      fullRightContent: ViewStyle;
      fullRightScroll: ViewStyle;
      fullRightViewport: ViewStyle;
      fullWrap: ViewStyle;
      header: ViewStyle;
      headerBase: ViewStyle;
      headerCellRank: ViewStyle;
      headerCellSmall: ViewStyle;
      headerCellTeam: ViewStyle;
      headerLabel: TextStyle;
      headerLeft: ViewStyle;
      headerRight: ViewStyle;
      headerSort: ViewStyle;
      headerSortContent: ViewStyle;
      headerSortIcon: ViewStyle;
      logo: ImageStyle;
      rowBase: ViewStyle;
      rowLeft: ViewStyle;
      rowRight: ViewStyle;
      ruleToast: ViewStyle;
      ruleToastLayer: ViewStyle;
      ruleToastText: TextStyle;
      rowsContent: ViewStyle;
      rowsSpacer: ViewStyle;
      scrollContent: ViewStyle;
      teamName: TextStyle;
      teamRow: ViewStyle;
    } = {
      cellRank: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: headerFontSize,
        textAlign: 'center',
        width: layout.col.rank,
      },
      cellSmall: {
        color: theme.colors.textSecondary,
        fontSize: headerFontSize,
        textAlign: 'center',
        width: layout.col.small,
      },
      cellSmallBold: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: headerFontSize,
      },
      cellTeam: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        width: layout.col.team,
      },
      dot: {
        borderRadius: layout.dot.radius,
        height: layout.dot.size,
        width: layout.dot.size,
      },
      dotDefault: { backgroundColor: theme.colors.textMuted },
      dotDraw: { backgroundColor: theme.colors.warning },
      dotLoss: { backgroundColor: theme.colors.danger },
      dotWin: { backgroundColor: theme.colors.success },
      dotsRow: { flexDirection: 'row', gap: layout.gap.xs },
      formCell: {
        alignItems: 'center',
        flexShrink: 0,
        justifyContent: 'center',
        width: layout.col.form,
      },
      fullLeft: { width: leftWidth },
      fullRightContent: { width: rightWidth },
      fullRightScroll: { width: rightViewportWidth },
      fullRightViewport: {
        overflow: 'hidden',
        position: 'relative',
        width: rightViewportWidth,
      },
      fullWrap: { flex: 1, flexDirection: 'row' },
      header: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        flexDirection: 'row',
        flexWrap: 'nowrap',
        justifyContent: 'flex-start',
        marginBottom: headerMargin,
        minHeight: layout.header.height,
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: theme.spacing.xs,
        width: headerWidth,
      },
      headerBase: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        flexDirection: 'row',
        flexWrap: 'nowrap',
        justifyContent: 'flex-start',
        marginBottom: headerMargin,
        minHeight: layout.header.height,
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: theme.spacing.xs,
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
      headerLeft: { width: leftWidth },
      headerRight: { width: rightWidth },
      headerSort: { alignItems: 'center', justifyContent: 'center', width: '100%' },
      headerSortContent: {
        alignItems: 'center',
        flexDirection: 'row',
        flexWrap: 'nowrap',
        justifyContent: 'center',
      },
      headerSortIcon: { marginLeft: theme.spacing.xs },
      logo: {
        flexShrink: 0,
        height: layout.logo.size,
        marginRight: theme.spacing.xs,
        width: layout.logo.size,
      },
      rowBase: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderBottomColor: theme.colors.divider,
        borderBottomWidth: 1,
        flexDirection: 'row',
        height: layout.row.height,
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: layout.row.paddingVertical,
      },
      rowLeft: { width: leftWidth },
      rowRight: { width: rightWidth },
      ruleToast: {
        alignSelf: 'center',
        backgroundColor: ruleToast?.color ?? theme.colors.surfaceElevated,
        borderRadius: theme.radius.pill,
        elevation: 6,
        maxWidth: '100%',
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
        shadowColor: theme.colors.black,
        shadowOffset: { height: 4, width: 0 },
        shadowOpacity: 0.24,
        shadowRadius: 8,
      },
      ruleToastLayer: {
        bottom: theme.spacing.lg + insets.bottom,
        left: 0,
        paddingHorizontal: theme.spacing.lg,
        position: 'absolute',
        right: 0,
        zIndex: 20,
      },
      ruleToastText: {
        color: ruleToast?.textColor ?? theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      rowsContent: { paddingBottom: bottomPadding },
      rowsSpacer: { height: bottomPadding },
      scrollContent: { paddingRight: theme.spacing.lg },
      teamName: {
        color: theme.colors.textPrimary,
        flexShrink: 1,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        maxWidth: teamNameWidth,
        minWidth: 0,
        width: teamNameWidth,
      },
      teamRow: {
        alignItems: 'center',
        flexDirection: 'row',
        overflow: 'hidden',
        width: layout.col.team,
      },
    };

    return next;
  }, [availableWidth, insets.bottom, layout, ruleToast, smallColumns, theme, viewMode]);
  const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    setContainerWidth((prev) => (Math.abs(prev - nextWidth) > 1 ? nextWidth : prev));
  }, []);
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
  const handleRulePress = useCallback((rule: RuleToast) => {
    setRuleToast(rule);
  }, []);
  useEffect(() => {
    if (!ruleToast) return undefined;
    const timeout = setTimeout(() => setRuleToast(null), RULE_TOAST_DURATION_MS);
    return () => clearTimeout(timeout);
  }, [ruleToast]);
  const {
    setLeftRef,
    setRightRef,
    handleLeftScroll,
    handleRightScroll,
    handleLeftScrollEnd,
    handleRightScrollEnd,
  } = useSyncedScroll();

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
        <Text style={[styles.cellRank, styles.headerLabel]} numberOfLines={1} ellipsizeMode="clip">
          #
        </Text>
      </View>
      <View style={styles.headerCellTeam}>
        <Text style={[styles.cellTeam, styles.headerLabel]} numberOfLines={1} ellipsizeMode="clip">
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
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.rowsContent}>
      {data.map((item, index) => (
        <StandingsRow
          key={item.team_id}
          item={item}
          index={index}
          layout={layout}
          viewMode={viewMode}
          onPress={handlePress}
          onRulePress={handleRulePress}
        />
      ))}
      <View style={styles.rowsSpacer} />
    </ScrollView>
  );

  const ruleToastNode = ruleToast ? (
    <View pointerEvents="none" style={styles.ruleToastLayer} testID="standings.rankRule.toast">
      <View style={styles.ruleToast}>
        <Text style={styles.ruleToastText} numberOfLines={1} ellipsizeMode="tail">
          {ruleToast.label}
        </Text>
      </View>
    </View>
  ) : null;

  if (viewMode === 'full') {
    return (
      <View style={styles.fullWrap} onLayout={handleContainerLayout}>
        <View style={styles.fullLeft}>
          <View style={[styles.headerBase, styles.headerLeft]}>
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
          </View>
          <ScrollView
            ref={setLeftRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.rowsContent}
            onScroll={handleLeftScroll}
            onScrollEndDrag={handleLeftScrollEnd}
            onMomentumScrollEnd={handleLeftScrollEnd}
            scrollEventThrottle={16}
          >
            {data.map((item, index) => {
              const officialPosition = resolveStandingPosition(item, index);
              return (
                <TouchableRipple
                  key={item.team_id}
                  testID={`row-${index}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Riga ${officialPosition}: ${
                    item.team?.name ?? 'Squadra'
                  }; Giocate ${item.played}; Punti ${item.points}`}
                  style={[styles.rowBase, styles.rowLeft]}
                  onPress={() => handlePress(item.team_id)}
                >
                  <>
                    <StandingRankBadge
                      rank={officialPosition}
                      ruleTypeId={item.standing_rule_type_id ?? null}
                      width={layout.col.rank}
                      onRulePress={handleRulePress}
                    />
                    <View style={styles.teamRow}>
                      <Image
                        source={item.team?.logo ? { uri: item.team.logo } : null}
                        style={styles.logo}
                        contentFit="cover"
                      />
                      <Text style={styles.teamName} numberOfLines={1} ellipsizeMode="tail">
                        {item.team?.name}
                      </Text>
                    </View>
                  </>
                </TouchableRipple>
              );
            })}
            <View style={styles.rowsSpacer} />
          </ScrollView>
        </View>
        <View style={styles.fullRightViewport} testID="standings.fullRightViewport">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            style={styles.fullRightScroll}
          >
            <View style={styles.fullRightContent} testID="standings.fullRightContent">
              <View style={[styles.headerBase, styles.headerRight]}>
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
                <View style={styles.headerCellSmall}>
                  <SortHeader
                    label={labels.points}
                    col="points"
                    active={sortColumn === 'points'}
                    dir={sortDirection}
                  />
                </View>
              </View>
              <ScrollView
                ref={setRightRef}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.rowsContent}
                onScroll={handleRightScroll}
                onScrollEndDrag={handleRightScrollEnd}
                onMomentumScrollEnd={handleRightScrollEnd}
                scrollEventThrottle={16}
              >
                {data.map((item, index) => {
                  const formDots = getFormDots(item.form ?? null);
                  return (
                    <TouchableRipple
                      key={item.team_id}
                      testID={`team-row-${item.team_id}-${index}`}
                      accessibilityLabel={`team-row-${item.team_id}-${index}`}
                      accessibilityRole="button"
                      style={[styles.rowBase, styles.rowRight]}
                      onPress={() => handlePress(item.team_id)}
                    >
                      <>
                        <Text style={styles.cellSmall}>{item.played}</Text>
                        <Text style={styles.cellSmall}>{item.won}</Text>
                        <Text style={styles.cellSmall}>{item.draw}</Text>
                        <Text style={styles.cellSmall}>{item.lost}</Text>
                        <Text style={styles.cellSmall}>{item.goals_for}</Text>
                        <Text style={styles.cellSmall}>{item.goals_against}</Text>
                        <Text style={styles.cellSmall}>
                          {formatGoalDifference(item.goalDifference)}
                        </Text>
                        <View
                          style={styles.formCell}
                          accessibilityLabel={`Forma: ultimi ${formDots.length} risultati`}
                        >
                          <View style={styles.dotsRow}>
                            {formDots.map((d) => {
                              const dotVariant =
                                d.result === 'W'
                                  ? styles.dotWin
                                  : d.result === 'D'
                                    ? styles.dotDraw
                                    : d.result === 'L'
                                      ? styles.dotLoss
                                      : styles.dotDefault;
                              return <View key={d.key} style={[styles.dot, dotVariant]} />;
                            })}
                          </View>
                        </View>
                        <Text style={[styles.cellSmall, styles.cellSmallBold]}>{item.points}</Text>
                      </>
                    </TouchableRipple>
                  );
                })}
                <View style={styles.rowsSpacer} />
              </ScrollView>
            </View>
          </ScrollView>
        </View>
        {ruleToastNode}
      </View>
    );
  }

  return (
    <View onLayout={handleContainerLayout}>
      {headerRow}
      {rowsList}
      {ruleToastNode}
    </View>
  );
}
