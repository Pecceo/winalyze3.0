// File: src/modules/homepage/today/screens/TodayScreen.tsx
// Descrizione: Schermata principale della tab "Today" (ex "Matches") nella homepage.
// Responsabilità: Orchestrare la UI della lista partite di oggi.
// Utilizzo: Invocata dal route file app/homepage/today/index.tsx.

import { QueryClientContext } from '@tanstack/react-query';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, StyleSheet } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { track } from '@/core/analytics';
import { useLocale } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { useLeagueFavorites } from '@/modules/homepage/home/hooks/useLeagueFavorites';
import { getMatchStatistics } from '@/modules/match/completed/statistics/services/getMatchStatistics';
import { queryKeys as completedStatsKeys } from '@/modules/match/completed/statistics/services/queryKeys';
import { getAnalysisMatches } from '@/modules/match/upcoming/analysis/services/getAnalysisMatches';
import { analysisFixturesKey } from '@/modules/match/upcoming/analysis/services/queryKeys';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';

import { SCOPE } from '../constants';
import { useCollapsibleSections } from '../hooks/useCollapsibleSections';
import { useNetworkRetry } from '../hooks/useNetworkRetry';
import { useTodayMatches } from '../hooks/useTodayMatches';
import { ht, registerHomepageTodayI18n } from '../i18n/register';
import type { Match } from '../services/schemas';
import { addLocalDays, getDayRangeUTC, getLocalDateKey, getTodayCivilDate, startOfLocalDay } from '../utils/dateRange';
import { profileGrouping } from '../utils/profile';
import { buildTodaySections, classifyTodayStatus, filterTodayMatches, type TodayFilter } from '../utils/today';

import { TodayScreenContent } from './TodayScreenContent';

type CalendarCell = {
  date: Date | null;
  key: string;
};

function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function addLocalMonths(date: Date, months: number): Date {
  return startOfLocalDay(new Date(date.getFullYear(), date.getMonth() + months, 1));
}

function buildCalendarCells(monthDate: Date): CalendarCell[] {
  const firstDay = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const leadingEmptyCells = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  const monthKey = getMonthKey(monthDate);
  const cells: CalendarCell[] = [];

  for (let i = 0; i < leadingEmptyCells; i += 1) {
    cells.push({ date: null, key: `${monthKey}-leading-${i + 1}` });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = startOfLocalDay(new Date(monthDate.getFullYear(), monthDate.getMonth(), day));
    cells.push({ date, key: getLocalDateKey(date) });
  }

  while (cells.length % 7 !== 0) {
    cells.push({ date: null, key: `${monthKey}-trailing-${cells.length + 1}` });
  }

  return cells;
}

function capitalize(value: string): string {
  return value.length ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : value;
}

function formatMonthLabel(date: Date, locale: string): string {
  return capitalize(
    new Intl.DateTimeFormat(locale, {
      month: 'long',
      year: 'numeric',
    }).format(date),
  );
}

function formatDateLabel(date: Date, locale: string): string {
  return capitalize(
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(date),
  );
}

function formatRelativeDayLabel(date: Date, locale: string): string {
  const dateKey = getLocalDateKey(date);
  const today = getTodayCivilDate();
  const todayKey = getLocalDateKey(today);
  const tomorrowKey = getLocalDateKey(addLocalDays(today, 1));
  const yesterdayKey = getLocalDateKey(addLocalDays(today, -1));

  if (dateKey === todayKey) return ht('date.today', 'Oggi');
  if (dateKey === tomorrowKey) return ht('date.tomorrow', 'Domani');
  if (dateKey === yesterdayKey) return ht('date.yesterday', 'Ieri');

  return capitalize(
    new Intl.DateTimeFormat(locale, {
      weekday: 'long',
    }).format(date),
  );
}

export function useTodayScreenModel() {
  registerHomepageTodayI18n();
  const theme = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const locale = useLocale();
  const [selectedDate, setSelectedDate] = useState(() => getTodayCivilDate());
  const selectedDateRef = useRef(selectedDate);
  selectedDateRef.current = selectedDate;
  const [selectedFilter, setSelectedFilter] = useState<TodayFilter>('all');
  const [visibleMonth, setVisibleMonth] = useState(() => getTodayCivilDate());
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const selectedDateKey = getLocalDateKey(selectedDate);
  const followingTodayRef = useRef(true);
  const returningFromMatchRef = useRef(false);
  type ReturnSnapshot = { date: Date; filter: TodayFilter; matchId: string; offset: number; ids: string };
  const returnSnapshotRef = useRef<ReturnSnapshot | null>(null);
  const [returnSnapshot, setReturnSnapshot] = useState<ReturnSnapshot | null>(null);
  const scrollOffsetRef = useRef(0);
  const refreshRef = useRef<() => Promise<void>>(async () => {});
  const { from, to } = useMemo(() => getDayRangeUTC(selectedDate), [selectedDate]);
  const activeRangeRef = useRef({ from, to });
  activeRangeRef.current = { from, to };
  const dateHeading = useMemo(
    () => formatRelativeDayLabel(selectedDate, locale),
    [locale, selectedDate],
  );
  const dateSubheading = useMemo(
    () => formatDateLabel(selectedDate, locale),
    [locale, selectedDate],
  );
  const monthLabel = useMemo(() => formatMonthLabel(visibleMonth, locale), [locale, visibleMonth]);
  const calendarCells = useMemo(() => buildCalendarCells(visibleMonth), [visibleMonth]);
  const showDevInfo = __DEV__ && process.env.NODE_ENV !== 'test';
  const q = useTodayMatches(from, to, true);
  const [screenActive, setScreenActive] = useState(false);
  useNetworkRetry({ dayKey: `${from}:${to}`, error: q.error, isFetching: q.isFetching, isActive: screenActive, refresh: q.refresh });
  refreshRef.current = q.refresh;
  useFocusEffect(useCallback(() => {
    let active = true;
    setScreenActive(AppState.currentState === undefined || AppState.currentState === null || AppState.currentState === 'active');
    const enter = (backFromMatch: boolean) => {
      if (!active) return;
      let targetDate: Date;
      if (backFromMatch && returnSnapshotRef.current) {
        const snapshot = returnSnapshotRef.current;
        targetDate = new Date(snapshot.date);
        setSelectedDate(targetDate);
        setSelectedFilter(snapshot.filter);
        setReturnSnapshot(snapshot);
        returnSnapshotRef.current = null;
      } else if (!backFromMatch && followingTodayRef.current) {
        const today = getTodayCivilDate();
        targetDate = today;
        setSelectedDate(today);
      } else {
        targetDate = selectedDateRef.current;
        setSelectedDate((current) => new Date(current));
      }
      const targetRange = getDayRangeUTC(targetDate);
      if (targetRange.from === activeRangeRef.current.from && targetRange.to === activeRangeRef.current.to) {
        void refreshRef.current().catch(() => undefined);
      }
    };
    const returning = returningFromMatchRef.current;
    let protectReturn = returning;
    returningFromMatchRef.current = false;
    enter(returning);
    const subscription = AppState.addEventListener('change', (state) => {
      setScreenActive(state === 'active');
      if (state === 'background') protectReturn = false;
      if (state === 'active') {
        if (protectReturn) void refreshRef.current().catch(() => undefined);
        else enter(returningFromMatchRef.current);
      }
    });
    return () => { active = false; setScreenActive(false); subscription.remove(); };
  }, []));
  const { favoriteLeagueIds } = useLeagueFavorites([]);
  const seenLeaguesRef = useRef<Set<string>>(new Set());
  const seenMatchByLeagueRef = useRef<Set<string>>(new Set());
  const seenFirstInteractionRef = useRef(false);
  const scrolledRef = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  const perfLoggedRef = useRef(false);
  const lastSelectedDateKeyRef = useRef(selectedDateKey);
  const perfStartRef = useRef<number>(
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now(),
  );
  const queryClient = useContext(QueryClientContext);
  const styles = useMemo(() => {
    const next: {
      calendarButton: ViewStyle;
      calendarButtonActive: ViewStyle;
      calendarDay: ViewStyle;
      calendarDayActive: ViewStyle;
      calendarDayDisabled: ViewStyle;
      calendarDayText: TextStyle;
      calendarDayTextActive: TextStyle;
      calendarGrid: ViewStyle;
      calendarMonthButton: ViewStyle;
      calendarMonthHeader: ViewStyle;
      calendarMonthTitle: TextStyle;
      calendarPanel: ViewStyle;
      calendarWeekday: TextStyle;
      content: ViewStyle;
      contentContainer: ViewStyle;
      dateButton: ViewStyle;
      dateHeading: TextStyle;
      dateNavigator: ViewStyle;
      dateSubheading: TextStyle;
      dateTextWrap: ViewStyle;
      navButton: ViewStyle;
      safeArea: ViewStyle;
      section: ViewStyle;
      simpleHeader: ViewStyle;
      stateContainer: ViewStyle;
      summaryCard: ViewStyle;
      summaryLabel: TextStyle;
      summaryRow: ViewStyle;
      summaryValueRow: ViewStyle;
      summaryValue: TextStyle;
    } = {
      calendarButton: {
        alignItems: 'center',
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        height: Math.round(theme.spacing['4xl']),
        justifyContent: 'center',
        width: Math.round(theme.spacing['4xl']),
      },
      calendarButtonActive: {
        backgroundColor: theme.colors.accentSoft,
        borderColor: theme.colors.accent,
      },
      calendarDay: {
        alignItems: 'center',
        borderRadius: theme.radius.md,
        height: Math.round(theme.spacing['4xl']),
        justifyContent: 'center',
        width: '14.285%',
      },
      calendarDayActive: {
        borderColor: theme.colors.accent,
        borderWidth: 1.5,
      },
      calendarDayDisabled: {
        opacity: 0,
      },
      calendarDayText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      calendarDayTextActive: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
      },
      calendarGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: theme.spacing.sm,
      },
      calendarMonthButton: {
        alignItems: 'center',
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        height: Math.round(theme.spacing.xxxl),
        justifyContent: 'center',
        width: Math.round(theme.spacing.xxxl),
      },
      calendarMonthHeader: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
      },
      calendarMonthTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
        textAlign: 'center',
      },
      calendarPanel: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.borderStrong,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        marginTop: theme.spacing.md,
        padding: theme.spacing.md,
      },
      calendarWeekday: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        marginTop: theme.spacing.sm,
        textAlign: 'center',
        width: '14.285%',
      },
      content: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.lg,
      },
      contentContainer: { paddingBottom: theme.spacing['9xl'] + theme.spacing['2xl'] + insets.bottom },
      dateButton: {
        borderRadius: theme.radius.md,
        flex: 1,
        minWidth: 0,
      },
      dateHeading: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xl,
        textAlign: 'center',
      },
      dateNavigator: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
      },
      dateSubheading: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        marginTop: 2,
        textAlign: 'center',
      },
      dateTextWrap: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: Math.round(theme.spacing['4xl']),
        paddingHorizontal: theme.spacing.sm,
      },
      navButton: {
        alignItems: 'center',
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        height: Math.round(theme.spacing['4xl']),
        justifyContent: 'center',
        width: Math.round(theme.spacing['4xl']),
      },
      safeArea: { backgroundColor: theme.colors.transparent, flex: 1 },
      section: { marginBottom: theme.spacing.lg },
      simpleHeader: {
        paddingBottom: theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing['2xl'],
      },
      stateContainer: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        minHeight: 300,
      },
      summaryCard: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceElevated,
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        flex: 1,
        minWidth: 0,
        paddingHorizontal: theme.spacing.xs,
        paddingVertical: theme.spacing.sm,
      },
      summaryLabel: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        letterSpacing: 0.4,
        marginTop: 2,
        textTransform: 'uppercase',
      },
      summaryRow: {
        flexDirection: 'row',
        flexWrap: 'nowrap',
        gap: theme.spacing.xs,
        marginBottom: theme.spacing.lg,
      },
      summaryValueRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs },
      summaryValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xl,
      },
    };

    return next;
  }, [theme, insets.bottom]);

  useEffect(() => {
    track(`${SCOPE}.Opened`);
  }, []);

  useEffect(() => {
    if (lastSelectedDateKeyRef.current === selectedDateKey) return;

    lastSelectedDateKeyRef.current = selectedDateKey;
    seenLeaguesRef.current = new Set();
    seenMatchByLeagueRef.current = new Set();
    scrolledRef.current = false;
    perfLoggedRef.current = false;
    perfStartRef.current =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
  }, [selectedDateKey]);

  const selectDate = useCallback((nextDate: Date, source: 'calendar' | 'next' | 'previous') => {
    const normalized = startOfLocalDay(nextDate);
    const nextDateKey = getLocalDateKey(normalized);
    followingTodayRef.current = nextDateKey === getLocalDateKey(getTodayCivilDate());

    setSelectedDate(normalized);
    setVisibleMonth(normalized);
    setIsCalendarOpen(false);
    track(`${SCOPE}.Date.Changed`, { date: nextDateKey, source });
  }, []);

  const openPreviousDay = useCallback(() => {
    selectDate(addLocalDays(selectedDate, -1), 'previous');
  }, [selectDate, selectedDate]);

  const openNextDay = useCallback(() => {
    selectDate(addLocalDays(selectedDate, 1), 'next');
  }, [selectDate, selectedDate]);

  const toggleCalendar = useCallback(() => {
    setVisibleMonth(selectedDate);
    setIsCalendarOpen((current) => !current);
    track(`${SCOPE}.Date.CalendarToggled`, { date: selectedDateKey });
  }, [selectedDate, selectedDateKey]);

  const openPreviousMonth = useCallback(() => {
    const nextMonth = addLocalMonths(visibleMonth, -1);
    setVisibleMonth(nextMonth);
    track(`${SCOPE}.Date.CalendarMonthChanged`, {
      direction: 'previous',
      month: getMonthKey(nextMonth),
    });
  }, [visibleMonth]);

  const openNextMonth = useCallback(() => {
    const nextMonth = addLocalMonths(visibleMonth, 1);
    setVisibleMonth(nextMonth);
    track(`${SCOPE}.Date.CalendarMonthChanged`, {
      direction: 'next',
      month: getMonthKey(nextMonth),
    });
  }, [visibleMonth]);

  useEffect(() => {
    if (!showDevInfo) return;
    const matchesSafe: Match[] = Array.isArray(q.data) ? q.data : [];
    if (matchesSafe.length === 0) return;
    const prof = profileGrouping(matchesSafe, 3);
    logger.info(`${SCOPE}.GroupingProfile`, prof);
  }, [showDevInfo, q.data]);

  const allEntries = useMemo(() => buildTodaySections(q.data, favoriteLeagueIds), [q.data, favoriteLeagueIds]);
  const sortedEntries = useMemo(() => selectedFilter === 'all' ? allEntries : buildTodaySections(filterTodayMatches(q.data, selectedFilter), favoriteLeagueIds), [allEntries, q.data, favoriteLeagueIds, selectedFilter]);
  useEffect(() => {
    if (!returnSnapshot || getLocalDateKey(returnSnapshot.date) !== selectedDateKey || q.loading || q.isFetching) return;
    if (!q.hasData || sortedEntries.length === 0) {
      track(`${SCOPE}.Restore.Unconfirmed`, { reason: q.hasData ? 'empty' : 'unavailable' });
      setReturnSnapshot(null);
    }
  }, [returnSnapshot, selectedDateKey, q.loading, q.isFetching, q.hasData, sortedEntries]);
  const initiallyOpen = useMemo(() => new Set(allEntries.filter((entry) => entry.defaultOpen).map((entry) => entry.leagueId)), [allEntries]);
  const { isCollapsed, toggleSection } = useCollapsibleSections(selectedDateKey, selectedFilter, initiallyOpen);

  useEffect(() => {
    if (q.loading || perfLoggedRef.current) return;

    perfLoggedRef.current = true;
    const now =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    const matchesCount = Array.isArray(q.data) ? q.data.length : 0;
    const leaguesCount = sortedEntries.length;
    const status = q.error ? 'error' : leaguesCount === 0 ? 'empty' : 'success';
    const openMs = now - perfStartRef.current;

    logger.info('homepage.today', 'perf:open', {
      date: selectedDateKey,
      openMs,
      matchesCount,
      leaguesCount,
      status,
    });
    logger.info(
      'homepage.today',
      `perf:open:summary openMs=${Math.round(openMs)} date=${selectedDateKey} matchesCount=${matchesCount} leaguesCount=${leaguesCount} status=${status}`,
    );
    track('Homepage.Today.Perf.Open', {
      date: selectedDateKey,
      openMs,
      matchesCount,
      leaguesCount,
      status,
    });
  }, [q.loading, q.data, q.error, selectedDateKey, sortedEntries]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      track(`${SCOPE}.Refresh.Start`);
      await q.refresh();
      track(`${SCOPE}.Refresh.Success`);
    } catch (error) {
      track(`${SCOPE}.Refresh.Error`);
      logger.error(`${SCOPE}.Refresh.Error`, error);
    } finally {
      setRefreshing(false);
    }
  }, [q]);

  const prefetchMatch = useCallback(
    (m: Match) => {
      if (!seenFirstInteractionRef.current) {
        seenFirstInteractionRef.current = true;
        track(`${SCOPE}.FirstInteraction`, { type: 'prefetch', matchId: m.id });
      }
      if (classifyTodayStatus(m.status) === 'finished') {
        const key = completedStatsKeys.matchCompletedStatistics(m.id);
        track(`${SCOPE}.Prefetch.Enqueued`, { kind: 'completed_stats', matchId: m.id });
        void queryClient?.prefetchQuery({
          queryKey: key,
          queryFn: () => getMatchStatistics(m.id),
          staleTime: 60_000,
        });
        return;
      }
      if (classifyTodayStatus(m.status) !== 'upcoming') return;
      const homeId = m.home_team?.id;
      const awayId = m.away_team?.id;
      const leagueId = m.league?.id;
      if (!homeId || !awayId || !leagueId) return;
      const key = analysisFixturesKey(leagueId, homeId, awayId);
      track(`${SCOPE}.Prefetch.Enqueued`, { kind: 'prematch_analysis', leagueId, homeId, awayId });
      void queryClient?.prefetchQuery({
        queryKey: key,
        queryFn: () => getAnalysisMatches({ leagueId, homeTeamId: homeId, awayTeamId: awayId }),
        staleTime: 60_000,
      });
    },
    [queryClient],
  );

  const navigateToMatch = useCallback(
    (m: Match, leagueId: string, matchIndex: number, sectionIndex: number) => {
      const phase = classifyTodayStatus(m.status);
      if (phase === 'special' || phase === 'unknown') {
        Alert.alert(
          ht('navigation.unavailableTitle', 'Dettaglio non disponibile'),
          ht('navigation.unavailableStatus', 'Lo stato della partita non consente di aprire un dettaglio attendibile.'),
        );
        return;
      }
      if (!seenFirstInteractionRef.current) {
        seenFirstInteractionRef.current = true;
        track(`${SCOPE}.FirstInteraction`, { type: 'navigate', matchId: m.id });
      }
      logger.info(SCOPE, 'navigate:match', { id: m.id });
      track(`${SCOPE}.Navigate`, {
        matchId: m.id,
        leagueId,
        index: matchIndex,
        sectionIndex,
      });
      returningFromMatchRef.current = true;
      returnSnapshotRef.current = { date: selectedDate, filter: selectedFilter, matchId: m.id, offset: scrollOffsetRef.current, ids: sortedEntries.flatMap((entry) => entry.matches.map((match) => match.id)).join(',') };
      router.push(matchEntryHref(m.id, { status: m.status }));
    },
    [router, selectedDate, selectedFilter, sortedEntries],
  );

  const matchesForSummary: Match[] = Array.isArray(q.data) ? q.data : [];
  const todaySummary: { key: string; value: number | string; label: string; color: string }[] = [
    {
      key: 'matches',
      value: q.hasData ? matchesForSummary.length : '—',
      label: ht('summary.matches', 'Partite'),
      color: theme.colors.textPrimary,
    },
    {
      key: 'live',
      value: '—',
      label: ht('summary.live', 'Live'),
      color: theme.colors.textPrimary,
    },
    {
      key: 'leagues',
      value: q.hasData ? allEntries.length : '—',
      label: ht('summary.leagues', 'Leghe'),
      color: theme.colors.textPrimary,
    },
  ];

  return {
    calendarCells,
    dateHeading,
    dateSubheading,
    isCalendarOpen,
    isCollapsed,
    locale,
    monthLabel,
    navigateToMatch,
    onRefresh,
    openNextDay,
    openNextMonth,
    openPreviousDay,
    openPreviousMonth,
    returnToToday: () => selectDate(getTodayCivilDate(), 'calendar'),
    isToday: selectedDateKey === getLocalDateKey(getTodayCivilDate()),
    prefetchMatch,
    q,
    refreshing,
    scrolledRef,
    seenFirstInteractionRef,
    seenLeaguesRef,
    seenMatchByLeagueRef,
    selectDate,
    selectedDateKey,
    selectedFilter,
    setSelectedFilter,
    filteredCounts: { matches: q.hasData ? sortedEntries.reduce((total, entry) => total + entry.matches.length, 0) : '—', leagues: q.hasData ? sortedEntries.length : '—' },
    returnSnapshot,
    clearReturnSnapshot: () => setReturnSnapshot(null),
    scrollOffsetRef,
    sortedEntries,
    styles,
    theme,
    todaySummary,
    toggleCalendar,
    toggleSection,
  };
}

export function TodayScreen() {
  return <TodayScreenContent model={useTodayScreenModel()} />;
}
