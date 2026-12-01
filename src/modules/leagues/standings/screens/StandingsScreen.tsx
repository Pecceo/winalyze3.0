import { useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowDownWideNarrow, ArrowUp, Check, Shield, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { Image } from '@/shared/components/SafeImage';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';
import { track } from '@/src/core/analytics';
import { isLeaguesStandingsEnabled } from '@/src/core/flags';
import { getLocale, t, type Locale } from '@/src/core/i18n';
import { Text, useAppTheme } from '@/src/core/theme';
import { prefetchTeamOverview } from '@/src/modules/team/overview/services/prefetch';
import { FeatureDisabledView } from '@/src/shared/components/FeatureDisabledView';

import { LoadingState } from '../components/LoadingState';
import { StandingRuleLegend } from '../components/StandingRuleLegend';
import { StandingsTable } from '../components/StandingsTable';
import { ViewModeToggle } from '../components/ViewModeToggle';
import {
  buildFormScopeRows,
  useStandingsViews,
  type FormScope,
  type StandingsView,
  type ViewSortColumn,
} from '../hooks/useStandingsViews';
import { registerStandingsI18n, st } from '../i18n/register';
import { formatStandingGroupLabel, formatStandingStageLabel } from '../utils/contextLabels';

export interface StandingsScreenProps {
  leagueId: string;
  seasonId?: string | number | null;
  onNavigateTeam?: (teamId: string) => void;
}

type PickerOption = { key: string; label: string };
type PickerKind = 'stage' | 'group' | 'sort' | null;

const SORT_COLUMNS: Record<StandingsView, ViewSortColumn[]> = {
  general: [
    'position',
    'played',
    'won',
    'draw',
    'lost',
    'goalsFor',
    'goalsAgainst',
    'goalDifference',
    'points',
  ],
  home: [
    'position',
    'played',
    'won',
    'draw',
    'lost',
    'goalsFor',
    'goalsAgainst',
    'goalDifference',
    'points',
  ],
  away: [
    'position',
    'played',
    'won',
    'draw',
    'lost',
    'goalsFor',
    'goalsAgainst',
    'goalDifference',
    'points',
  ],
  form: ['formPoints'],
};

const SIMPLE_SORT_COLUMNS: ViewSortColumn[] = [
  'position',
  'played',
  'won',
  'draw',
  'lost',
  'points',
];

function sortLabel(column: ViewSortColumn): string {
  const labels: Record<ViewSortColumn, string> = {
    position: st('sort.position', 'Position'),
    played: st('sort.played', 'Partite giocate'),
    won: st('sort.won', 'Vittorie'),
    draw: st('sort.draw', 'Pareggi'),
    lost: st('sort.lost', 'Sconfitte'),
    goalsFor: st('sort.goalsFor', 'Gol fatti'),
    goalsAgainst: st('sort.goalsAgainst', 'Gol subiti'),
    goalDifference: st('sort.goalDifference', 'Differenza reti'),
    points: st('sort.points', 'Punti'),
    formPoints: st('table.form', 'Forma'),
  };
  return labels[column];
}

function formResultLabel(result: 'W' | 'D' | 'L'): string {
  if (result === 'W') return st('table.won', 'W');
  if (result === 'D') return st('table.draw', 'D');
  return st('table.lost', 'L');
}

export function formatFixtureDate(date: string, locale: Locale = getLocale()): string {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const parsed = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(date);
  if (Number.isNaN(parsed.getTime())) return '–';
  if (
    dateOnly &&
    (parsed.getFullYear() !== Number(dateOnly[1]) ||
      parsed.getMonth() !== Number(dateOnly[2]) - 1 ||
      parsed.getDate() !== Number(dateOnly[3]))
  ) {
    return '–';
  }
  return parsed.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
}

function StandingsTeamLogo({
  uri,
  size,
  testID,
}: {
  uri: string | null;
  size: number;
  testID: string;
}) {
  const theme = useAppTheme();
  const [failed, setFailed] = useState(false);
  const imageStyle: ImageStyle = { height: size, width: size };
  const fallbackStyle: ViewStyle = {
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    height: size,
    justifyContent: 'center',
    width: size,
  };

  if (!uri || failed) {
    return (
      <View accessible={false} style={fallbackStyle} testID={`${testID}.fallback`}>
        <Shield color={theme.colors.textMuted} size={Math.round(size * 0.55)} />
      </View>
    );
  }

  return (
    <Image
      accessible={false}
      cachePolicy="memory-disk"
      contentFit="contain"
      onError={() => setFailed(true)}
      source={{ uri }}
      style={imageStyle}
      testID={testID}
    />
  );
}

export function StandingsScreen({ leagueId, seasonId, onNavigateTeam }: StandingsScreenProps) {
  registerStandingsI18n();
  const s = useStandingsViews(leagueId, seasonId);
  const queryClient = useQueryClient();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const leagueScroll = useLeagueTabScroll();
  const enabled = isLeaguesStandingsEnabled();
  const [picker, setPicker] = useState<PickerKind>(null);
  const [statsMode, setStatsMode] = useState<'simple' | 'full'>('simple');
  const [formScope, setFormScope] = useState<FormScope>('general');
  const [detailsRow, setDetailsRow] = useState<(typeof s.rows)[number] | null>(null);
  const formRows = useMemo(() => buildFormScopeRows(s.rows, formScope), [formScope, s.rows]);
  const styles = useMemo(
    () => ({
      container: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        minHeight: 0,
        padding: theme.spacing.lg,
      } as ViewStyle,
      page: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        minHeight: 0,
      } as ViewStyle,
      scrollContent: {
        flexGrow: 1,
        padding: theme.spacing.lg,
        paddingBottom: theme.spacing['8xl'],
      } as ViewStyle,
      selectorRow: {
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginBottom: theme.spacing.md,
      } as ViewStyle,
      selector: {
        alignItems: 'center',
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: theme.spacing.sm,
      } as ViewStyle,
      selectorLabel: {
        color: theme.colors.textPrimary,
        flex: 1,
      } as TextStyle,
      actionRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
      } as ViewStyle,
      formScopeRow: {
        flexDirection: 'row',
        gap: theme.spacing.xs,
        marginBottom: theme.spacing.sm,
      } as ViewStyle,
      formScopeOption: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        minHeight: 44,
      } as ViewStyle,
      formScopePill: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        height: 28,
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.xs,
        width: '100%',
      } as ViewStyle,
      formScopePillActive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.accent,
      } as ViewStyle,
      formScopeLabel: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
      } as TextStyle,
      formScopeLabelActive: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
      } as TextStyle,
      chipOption: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 44,
      } as ViewStyle,
      chip: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        height: 28,
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.xs,
      } as ViewStyle,
      chipActive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.accent,
      } as ViewStyle,
      chipLabel: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 2),
      } as TextStyle,
      chipLabelActive: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
      } as TextStyle,
      modalBackdrop: {
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.55)',
        flex: 1,
        justifyContent: 'center',
        padding: theme.spacing.xl,
      } as ViewStyle,
      modalCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        maxHeight: '80%',
        padding: theme.spacing.lg,
        width: '100%',
      } as ViewStyle,
      modalTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
        marginBottom: theme.spacing.md,
      } as const,
      modalOption: {
        alignItems: 'center',
        borderBottomColor: theme.colors.border,
        borderBottomWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: theme.spacing.md,
      } as ViewStyle,
      modalOptionSelected: {
        backgroundColor: theme.colors.accentSoft,
        borderBottomWidth: 0,
        borderRadius: theme.radius.md,
        paddingHorizontal: theme.spacing.sm,
      } as ViewStyle,
      sortOptionMarkers: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.xs,
      } as ViewStyle,
      sortOptionLabel: {
        color: theme.colors.textPrimary,
        flex: 1,
      } as TextStyle,
      sortOptionLabelCurrent: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.semibold,
      } as TextStyle,
      detailsBackdrop: {
        backgroundColor: 'rgba(0,0,0,0.58)',
        flex: 1,
        justifyContent: 'flex-end',
      } as ViewStyle,
      detailsSheet: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.borderStrong,
        borderTopLeftRadius: theme.radius.lg,
        borderTopRightRadius: theme.radius.lg,
        borderTopWidth: 1,
        maxHeight: '78%',
        paddingBottom: insets.bottom + theme.spacing.xl,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.md,
        width: '100%',
      } as ViewStyle,
      detailsHandle: {
        alignSelf: 'center',
        backgroundColor: theme.colors.borderStrong,
        borderRadius: theme.radius.pill,
        height: 4,
        marginBottom: theme.spacing.md,
        width: 36,
      } as ViewStyle,
      detailsHeader: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.md,
        marginBottom: theme.spacing.sm,
      } as ViewStyle,
      detailsHeading: { flex: 1, minWidth: 0 } as ViewStyle,
      detailsTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
      } as TextStyle,
      detailsClose: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceElevated,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        height: 36,
        justifyContent: 'center',
        width: 36,
      } as ViewStyle,
      detailsList: { flexGrow: 0, flexShrink: 1 } as ViewStyle,
      fixtureRow: {
        alignItems: 'center',
        borderBottomColor: theme.colors.border,
        borderBottomWidth: 1,
        flexDirection: 'row',
        gap: theme.spacing.md,
        paddingVertical: theme.spacing.md,
      } as ViewStyle,
      fixtureRowLast: { borderBottomWidth: 0 } as ViewStyle,
      fixtureBadge: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        height: 34,
        justifyContent: 'center',
        width: 34,
      } as ViewStyle,
      fixtureBadgeLabel: {
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      } as TextStyle,
      fixtureSummary: { flex: 1, minWidth: 0 } as ViewStyle,
      fixtureOpponent: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      } as TextStyle,
      fixtureMeta: {
        color: theme.colors.textMuted,
        fontSize: theme.fontSizes.xs,
        marginTop: 2,
      } as TextStyle,
      fixtureScore: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
        fontVariant: ['tabular-nums'],
        minWidth: 48,
        textAlign: 'right',
      } as TextStyle,
      status: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        padding: theme.spacing.lg,
      } as ViewStyle,
      detailRow: {
        borderBottomColor: theme.colors.border,
        borderBottomWidth: 1,
        paddingVertical: theme.spacing.sm,
      } as ViewStyle,
      statusMessage: {
        color: theme.colors.textMuted,
        marginTop: theme.spacing.sm,
        textAlign: 'center',
      } as TextStyle,
    }),
    [insets.bottom, theme],
  );

  const selectedStage = s.selectedContext?.stageId ?? null;
  const groupLabels = {
    group: st('context.group', 'Group'),
    championship: st('context.championshipGroup', 'Championship group'),
    relegation: st('context.relegationGroup', 'Relegation group'),
    easternConference: st('context.easternConference', 'Eastern Conference'),
    westernConference: st('context.westernConference', 'Western Conference'),
  };
  const stageOptions = s.stageContexts.map((context) => ({
    key: context.key,
    label: formatStandingStageLabel(context.stageName, context.stageId),
  }));
  const groupContexts = s.contexts.filter((context) => context.stageId === selectedStage);
  const groupOptions = groupContexts.map((context) => ({
    key: context.key,
    label: formatStandingGroupLabel(context.groupName, context.groupId, groupLabels),
  }));
  const availableSortColumns =
    s.view === 'form' || statsMode === 'full'
      ? SORT_COLUMNS[s.view]
      : SORT_COLUMNS[s.view].filter((column) => SIMPLE_SORT_COLUMNS.includes(column));
  const sortOptions: PickerOption[] = [
    {
      key: 'default',
      label:
        s.view === 'general'
          ? st('sort.defaultStandings', 'Standings order')
          : st('sort.defaultView', 'Default order'),
    },
    ...availableSortColumns.map((column) => ({ key: column, label: sortLabel(column) })),
  ];
  const currentSortKey =
    s.sortMode === 'default'
      ? 'default'
      : sortOptions.some((option) => option.key === s.sortColumn)
        ? s.sortColumn
        : 'default';
  const sortAccessibilityLabel =
    s.sortMode === 'column'
      ? `${st('sort.open', 'Ordina')}, ${sortLabel(s.sortColumn)}, ${st(
          s.sortDirection === 'asc' ? 'sort.ascending' : 'sort.descending',
          s.sortDirection,
        )}`
      : st('sort.open', 'Ordina');
  const selectedStageLabel = formatStandingStageLabel(
    s.selectedContext?.stageName,
    s.selectedContext?.stageId,
  );
  const selectedGroupLabel = formatStandingGroupLabel(
    s.selectedContext?.groupName,
    s.selectedContext?.groupId,
    groupLabels,
  );
  const pickerOptions =
    picker === 'stage' ? stageOptions : picker === 'group' ? groupOptions : sortOptions;
  const pickerTitle =
    picker === 'stage'
      ? st('context.chooseStage', 'Choose stage')
      : picker === 'group'
        ? st('context.chooseGroup', 'Choose group')
        : st('sort.title', 'Sort by');

  const shortlist = useMemo(
    () => s.rows.slice(0, 6).map((row) => ({ id: row.teamId, name: row.name })),
    [s.rows],
  );
  const perfStatus = !enabled
    ? 'disabled'
    : s.state === 'error'
      ? 'error'
      : s.state === 'available'
        ? 'success'
        : 'empty';
  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Standings.Perf.Open',
    loading: enabled && s.isLoading,
    metrics: { prefetchTeamsCount: shortlist.length, rowsCount: s.rows.length, viewMode: s.view },
    scope: 'leagues.standings',
    status: perfStatus,
  });

  useEffect(() => {
    if (enabled) track('Leagues.Standings.Opened', { leagueId, seasonId: seasonId ?? null });
  }, [enabled, leagueId, seasonId]);
  useEffect(() => {
    shortlist.forEach(
      ({ id, name }) => void prefetchTeamOverview(queryClient, { teamId: id, teamName: name }),
    );
  }, [queryClient, shortlist]);

  if (!enabled) {
    return (
      <View style={styles.container} testID="screen.league.standings.disabled">
        <FeatureDisabledView
          title={st('disabled.title', 'Standings not available')}
          description={st('disabled.description', 'Standings are temporarily disabled.')}
        />
      </View>
    );
  }

  const selectOption = (key: string) => {
    if (picker === 'stage') {
      const context = s.stageContexts.find((item) => item.key === key);
      if (context) s.setStage(context.stageId);
    } else if (picker === 'group') {
      const context = s.contexts.find((item) => item.key === key);
      if (context) s.setContext(context);
    } else if (picker === 'sort') {
      if (key === 'default') s.resetSort();
      else s.setSort(key as ViewSortColumn);
    }
    setPicker(null);
  };

  const statePanel =
    s.state === 'loading' ? (
      <View style={styles.status} testID="screen.league.standings.loading">
        <LoadingState />
      </View>
    ) : s.state === 'error' ? (
      <View style={styles.status} testID="screen.league.standings.error">
        <AppErrorState
          title={t('common.errorTitle', 'Error')}
          subtitle={s.error ?? t('common.error', 'An error occurred')}
          onRetry={() => void s.refetch()}
          retryLabel={t('common.retry', 'Retry')}
          debugMessage={s.error ?? undefined}
          retryTestID="standings.error.retry"
        />
      </View>
    ) : s.state === 'empty' ? (
      <View style={styles.status} testID="screen.league.standings.empty">
        <AppEmptyState title={st('empty', 'No data available')} />
      </View>
    ) : s.state === 'insufficient' ? (
      <View style={styles.status} testID="screen.league.standings.insufficient">
        <AppEmptyState title={st('state.insufficient', 'Standings cannot be verified')} />
        <Text style={styles.statusMessage}>
          {st(
            `reason.${s.insufficientReason ?? 'generic'}`,
            'The data for this view is incomplete or cannot be verified.',
          )}
        </Text>
      </View>
    ) : null;

  return (
    <View style={styles.page} testID="screen.league.standings">
      <Animated.ScrollView
        {...leagueScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        testID="standings.page.scroll"
      >
        <View style={styles.selectorRow}>
          {stageOptions.length > 1 ? (
            <Pressable
              style={styles.selector}
              accessibilityRole="button"
              onPress={() => setPicker('stage')}
              testID="standings.context.stage"
            >
              <Text numberOfLines={1} ellipsizeMode="tail" style={styles.selectorLabel}>
                {selectedStageLabel}
              </Text>
              <Text style={{ color: theme.colors.textMuted }}>⌄</Text>
            </Pressable>
          ) : null}
          {groupOptions.length > 1 ? (
            <Pressable
              style={styles.selector}
              accessibilityRole="button"
              onPress={() => setPicker('group')}
              testID="standings.context.group"
            >
              <Text numberOfLines={1} ellipsizeMode="tail" style={styles.selectorLabel}>
                {selectedGroupLabel}
              </Text>
              <Text style={{ color: theme.colors.textMuted }}>⌄</Text>
            </Pressable>
          ) : null}
        </View>
        <ViewModeToggle view={s.view} onChange={s.setView} />
        {s.view === 'form' ? (
          <View style={styles.formScopeRow} testID="standings.form.scope">
            {(['general', 'home', 'away'] as const).map((scope) => {
              const selected = formScope === scope;
              return (
                <Pressable
                  key={scope}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={st(`formScope.${scope}`, scope)}
                  onPress={() => setFormScope(scope)}
                  style={styles.formScopeOption}
                  testID={`standings.form.scope.${scope}`}
                >
                  <View
                    style={[styles.formScopePill, selected ? styles.formScopePillActive : null]}
                    testID={`standings.form.scope.${scope}.pill`}
                  >
                    <Text
                      testID={`standings.form.scope.${scope}.label`}
                      numberOfLines={1}
                      style={[styles.formScopeLabel, selected ? styles.formScopeLabelActive : null]}
                    >
                      {st(`formScope.${scope}`, scope)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {s.view !== 'form' ? (
          <View style={styles.actionRow}>
            <Pressable
              style={styles.chipOption}
              accessibilityRole="switch"
              accessibilityState={{ checked: statsMode === 'full' }}
              accessibilityLabel={st(
                statsMode === 'full' ? 'view.switchToSimple' : 'view.switchToFull',
                statsMode === 'full' ? 'Switch to simple standings' : 'Switch to full standings',
              )}
              onPress={() => {
                if (
                  statsMode === 'full' &&
                  !SIMPLE_SORT_COLUMNS.includes(s.sortColumn as ViewSortColumn)
                ) {
                  s.resetSort();
                }
                setStatsMode((current) => (current === 'full' ? 'simple' : 'full'));
              }}
              testID="standings.mode.toggle"
            >
              <View style={[styles.chip, styles.chipActive]} testID="standings.mode.toggle.pill">
                <Text style={[styles.chipLabel, styles.chipLabelActive]}>
                  {statsMode === 'full'
                    ? st('view.full', 'Completa')
                    : st('view.simple', 'Semplice')}
                </Text>
              </View>
            </Pressable>
            <Pressable
              style={styles.chipOption}
              accessibilityRole="button"
              accessibilityLabel={sortAccessibilityLabel}
              onPress={() => setPicker('sort')}
              testID="standings.sort.open"
            >
              <View
                style={[styles.chip, s.sortMode === 'column' ? styles.chipActive : null]}
                testID="standings.sort.open.pill"
              >
                <ArrowDownWideNarrow
                  color={s.sortMode === 'column' ? theme.colors.accent : theme.colors.textSecondary}
                  size={14}
                />
                <Text
                  style={[
                    styles.chipLabel,
                    s.sortMode === 'column' ? styles.chipLabelActive : null,
                  ]}
                >
                  {st('sort.open', 'Ordina')}
                </Text>
              </View>
            </Pressable>
          </View>
        ) : null}
        {statePanel ?? (
          <StandingsTable
            key={`${s.selectedContext?.key ?? 'none'}:${s.view}`}
            rows={s.view === 'form' ? formRows : s.rows}
            view={s.view}
            showFullStats={statsMode === 'full'}
            sortColumn={s.sortColumn}
            sortDirection={s.sortDirection}
            onSort={s.setSort}
            onFormDetailsPress={setDetailsRow}
            onRowPress={(teamId) => {
              const row = s.rows.find((item) => item.teamId === teamId);
              void prefetchTeamOverview(queryClient, {
                teamId,
                teamName: row?.name,
                force: true,
                cooldownMs: 0,
              });
              track('Leagues.Standings.Navigate.Team', {
                leagueId,
                seasonId: seasonId ?? null,
                teamId,
              });
              onNavigateTeam?.(teamId);
            }}
          />
        )}
        {s.state === 'available' && s.view === 'general' ? (
          <StandingRuleLegend rows={s.rows} />
        ) : null}
      </Animated.ScrollView>

      <Modal
        visible={picker !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPicker(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setPicker(null)}>
          <Pressable style={styles.modalCard} onPress={(event) => event.stopPropagation()}>
            <Text style={styles.modalTitle}>{pickerTitle}</Text>
            <ScrollView>
              {pickerOptions.map((option) =>
                (() => {
                  const isCurrent = picker === 'sort' && option.key === currentSortKey;
                  return (
                    <Pressable
                      key={option.key}
                      accessibilityRole={picker === 'sort' ? 'radio' : 'button'}
                      accessibilityState={picker === 'sort' ? { checked: isCurrent } : undefined}
                      accessibilityLabel={
                        isCurrent
                          ? `${option.label}, ${st(
                              s.sortDirection === 'asc' ? 'sort.ascending' : 'sort.descending',
                              s.sortDirection === 'asc' ? 'ascending' : 'descending',
                            )}`
                          : option.label
                      }
                      style={[styles.modalOption, isCurrent ? styles.modalOptionSelected : null]}
                      onPress={() => selectOption(option.key)}
                      testID={`standings.picker.option.${option.key}`}
                    >
                      <Text
                        style={[
                          styles.sortOptionLabel,
                          isCurrent ? styles.sortOptionLabelCurrent : null,
                        ]}
                      >
                        {option.label}
                      </Text>
                      {isCurrent ? (
                        <View
                          accessibilityElementsHidden
                          importantForAccessibility="no"
                          style={styles.sortOptionMarkers}
                          testID="standings.picker.option.current"
                        >
                          {s.sortDirection === 'asc' ? (
                            <ArrowUp
                              color={theme.colors.accent}
                              size={16}
                              testID={`standings.picker.direction.${s.sortDirection}`}
                            />
                          ) : (
                            <ArrowDown
                              color={theme.colors.accent}
                              size={16}
                              testID={`standings.picker.direction.${s.sortDirection}`}
                            />
                          )}
                          <Check color={theme.colors.accent} size={17} />
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })(),
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={detailsRow !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailsRow(null)}
      >
        <Pressable
          style={styles.detailsBackdrop}
          onPress={() => setDetailsRow(null)}
          testID="standings.form.details.backdrop"
        >
          <Pressable
            style={styles.detailsSheet}
            onPress={(event) => event.stopPropagation()}
            testID="standings.form.details.sheet"
          >
            <View style={styles.detailsHandle} />
            <View style={styles.detailsHeader}>
              {detailsRow ? (
                <StandingsTeamLogo
                  uri={detailsRow.logo}
                  size={28}
                  testID="standings.form.details.teamLogo"
                />
              ) : null}
              <View style={styles.detailsHeading}>
                <Text style={styles.detailsTitle} numberOfLines={2} ellipsizeMode="tail">
                  {detailsRow?.name}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close', 'Close')}
                onPress={() => setDetailsRow(null)}
                style={styles.detailsClose}
                testID="standings.form.details.close"
              >
                <X color={theme.colors.textSecondary} size={18} />
              </Pressable>
            </View>
            <ScrollView
              style={styles.detailsList}
              showsVerticalScrollIndicator={false}
              testID="standings.form.details.list"
            >
              {detailsRow?.formFixtures.map((fixture, index) => {
                const resultColor =
                  fixture.result === 'W'
                    ? theme.colors.accent
                    : fixture.result === 'D'
                      ? theme.colors.warning
                      : theme.colors.danger;
                return (
                  <View
                    key={fixture.fixtureId}
                    style={[
                      styles.fixtureRow,
                      index === detailsRow.formFixtures.length - 1 ? styles.fixtureRowLast : null,
                    ]}
                    testID={`standings.form.details.fixture.${fixture.fixtureId}`}
                  >
                    <View style={[styles.fixtureBadge, { borderColor: resultColor }]}>
                      <Text style={[styles.fixtureBadgeLabel, { color: resultColor }]}>
                        {formResultLabel(fixture.result)}
                      </Text>
                    </View>
                    <StandingsTeamLogo
                      uri={fixture.opponentLogo}
                      size={22}
                      testID={`standings.form.details.opponentLogo.${fixture.fixtureId}`}
                    />
                    <View style={styles.fixtureSummary}>
                      <Text style={styles.fixtureOpponent} numberOfLines={1} ellipsizeMode="tail">
                        {fixture.opponentName}
                      </Text>
                      <Text style={styles.fixtureMeta} numberOfLines={1}>
                        {st(
                          fixture.venue === 'home' ? 'view.home' : 'view.away',
                          fixture.venue === 'home' ? 'Home' : 'Away',
                        )}{' '}
                        · {formatFixtureDate(fixture.date)}
                      </Text>
                    </View>
                    <Text
                      style={styles.fixtureScore}
                      testID={`standings.form.details.score.${fixture.fixtureId}`}
                    >
                      {fixture.score}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
