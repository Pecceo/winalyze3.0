// File: src/modules/homepage/today/screens/TodayScreen.tsx
// Descrizione: Schermata principale della tab "Today" (ex "Matches") nella homepage.
// Responsabilità: Orchestrare la UI della lista partite di oggi.
// Utilizzo: Invocata dal route file app/homepage/today/index.tsx.

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const SafeAreaViewWithStyle = SafeAreaView as unknown as React.ComponentType<
  React.ComponentProps<typeof SafeAreaView> & {
    style?: React.ComponentProps<typeof View>['style'];
  }
>;

import { track } from '@/core/analytics';
import { t, useLocale } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { Text as AppText, useAppTheme } from '@/core/theme';
import { getMatchStatistics } from '@/modules/match/completed/statistics/services/getMatchStatistics';
import { queryKeys as completedStatsKeys } from '@/modules/match/completed/statistics/services/queryKeys';
import { getAnalysisMatches } from '@/modules/match/upcoming/analysis/services/getAnalysisMatches';
import { analysisFixturesKey } from '@/modules/match/upcoming/analysis/services/queryKeys';
import { matchDetailHref } from '@/shared/navigation/detailRoutes';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LeagueHeader } from '../components/LeagueHeader';
import { LoadingState } from '../components/LoadingState';
import { MatchCard } from '../components/MatchCard';
import { SCOPE } from '../constants';
import { useCollapsibleSections } from '../hooks/useCollapsibleSections';
import { useTodayMatches } from '../hooks/useTodayMatches';
import { ht, registerHomepageTodayI18n } from '../i18n/register';
import type { Match } from '../services/schemas';
import { addLocalDays, getDayRangeUTC, getLocalDateKey, startOfLocalDay } from '../utils/dateRange';
import { groupBy } from '../utils/groupBy';
import { profileGrouping } from '../utils/profile';
import { countLiveMatches } from '../utils/today';

const CALENDAR_WEEKDAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'] as const;

type CalendarCell = {
  date: Date;
  key: string;
};

function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function addLocalMonths(date: Date, months: number): Date {
  return startOfLocalDay(new Date(date.getFullYear(), date.getMonth() + months, 1));
}

function buildCalendarCells(monthDate: Date): Array<CalendarCell | null> {
  const firstDay = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const leadingEmptyCells = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  const cells: Array<CalendarCell | null> = [];

  for (let i = 0; i < leadingEmptyCells; i += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = startOfLocalDay(new Date(monthDate.getFullYear(), monthDate.getMonth(), day));
    cells.push({ date, key: getLocalDateKey(date) });
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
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
  const today = startOfLocalDay(new Date());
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

export function TodayScreen() {
  registerHomepageTodayI18n();
  const theme = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const locale = useLocale();
  const [selectedDate, setSelectedDate] = useState(() => startOfLocalDay(new Date()));
  const [visibleMonth, setVisibleMonth] = useState(() => startOfLocalDay(new Date()));
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const selectedDateKey = getLocalDateKey(selectedDate);
  const { from, to } = useMemo(() => getDayRangeUTC(selectedDate), [selectedDate]);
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
  const { isCollapsed, toggleSection } = useCollapsibleSections();
  const [seenLeagues, setSeenLeagues] = useState<Set<string>>(new Set());
  const [seenMatchByLeague, setSeenMatchByLeague] = useState<Set<string>>(new Set());
  const [seenFirstInteraction, setSeenFirstInteraction] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const perfLoggedRef = useRef(false);
  const lastSelectedDateKeyRef = useRef(selectedDateKey);
  const perfStartRef = useRef<number>(
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now(),
  );
  let queryClientU: ReturnType<typeof useQueryClient> | null = null;
  try {
    queryClientU = useQueryClient();
  } catch {
    queryClientU = null;
  }
  const prefetchFn = queryClientU?.prefetchQuery?.bind(queryClientU);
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
      summaryValue: TextStyle;
    } = {
      calendarButton: {
        alignItems: 'center',
        borderColor: theme.colors.borderStrong,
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
        backgroundColor: theme.colors.accent,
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
        color: theme.colors.accentContrast,
        fontFamily: theme.fonts.bold,
      },
      calendarGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: theme.spacing.sm,
      },
      calendarMonthButton: {
        alignItems: 'center',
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
      contentContainer: { paddingBottom: theme.spacing['9xl'] + insets.bottom },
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
        borderColor: theme.colors.borderStrong,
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
        borderRadius: theme.radius.md,
        flex: 1,
        paddingVertical: theme.spacing.md,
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
        gap: theme.spacing.sm,
        marginBottom: theme.spacing.lg,
      },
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
    setSeenLeagues(new Set());
    setSeenMatchByLeague(new Set());
    setScrolled(false);
    perfLoggedRef.current = false;
    perfStartRef.current =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
  }, [selectedDateKey]);

  const selectDate = useCallback((nextDate: Date, source: 'calendar' | 'next' | 'previous') => {
    const normalized = startOfLocalDay(nextDate);
    const nextDateKey = getLocalDateKey(normalized);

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

  const grouped = useMemo(() => {
    const t0 = Date.now();
    const matchesSafe: Match[] = Array.isArray(q.data) ? q.data : [];
    const g = groupBy(matchesSafe, (m) => m.league?.id ?? 'unknown');
    const ms = Date.now() - t0;
    if (__DEV__ && process.env.NODE_ENV !== 'test') {
      logger.info(`${SCOPE}.Grouping`, {
        matches: matchesSafe.length,
        leagues: Object.keys(g).length,
        ms,
      });
    }
    return g;
  }, [q.data]);

  useEffect(() => {
    if (!showDevInfo) return;
    const matchesSafe: Match[] = Array.isArray(q.data) ? q.data : [];
    if (matchesSafe.length === 0) return;
    const prof = profileGrouping(matchesSafe, 3);
    logger.info(`${SCOPE}.GroupingProfile`, prof);
  }, [showDevInfo, q.data]);

  const sortedEntries = useMemo(() => {
    const entries = Object.entries(grouped);
    return (
      entries
        .map(([leagueId, matches]) => {
          const sortedMatches = [...matches].sort((a, b) => {
            const da = a.date ? Date.parse(a.date) : 0;
            const db = b.date ? Date.parse(b.date) : 0;
            return da - db; // cronologico dentro la lega
          });
          const firstTs = sortedMatches[0]?.date
            ? Date.parse(sortedMatches[0].date!)
            : Number.MAX_SAFE_INTEGER;
          return { leagueId, firstTs, matches: sortedMatches };
        })
        // Ordinamento leghe per primo kickoff (parità: id) per mantenere UX precedente
        .sort((a, b) =>
          a.firstTs === b.firstTs ? a.leagueId.localeCompare(b.leagueId) : a.firstTs - b.firstTs,
        )
    );
  }, [grouped]);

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
    } finally {
      setRefreshing(false);
    }
  }, [q]);

  const prefetchMatch = useCallback(
    (m: Match) => {
      if (!seenFirstInteraction) {
        setSeenFirstInteraction(true);
        track(`${SCOPE}.FirstInteraction`, { type: 'prefetch', matchId: m.id });
      }
      if (m.status === 'FT' || m.status === 'LIVE') {
        const key = completedStatsKeys.matchCompletedStatistics(m.id);
        track(`${SCOPE}.Prefetch.Enqueued`, { kind: 'completed_stats', matchId: m.id });
        prefetchFn?.({
          queryKey: key,
          queryFn: () => getMatchStatistics(m.id),
          staleTime: 60_000,
        });
        return;
      }
      const homeId = m.home_team?.id;
      const awayId = m.away_team?.id;
      const leagueId = m.league?.id;
      if (!homeId || !awayId || !leagueId) return;
      const key = analysisFixturesKey(leagueId, homeId, awayId);
      track(`${SCOPE}.Prefetch.Enqueued`, { kind: 'prematch_analysis', leagueId, homeId, awayId });
      prefetchFn?.({
        queryKey: key,
        queryFn: () => getAnalysisMatches({ leagueId, homeTeamId: homeId, awayTeamId: awayId }),
        staleTime: 60_000,
      });
    },
    [prefetchFn, seenFirstInteraction],
  );

  const matchesForSummary: Match[] = Array.isArray(q.data) ? q.data : [];
  const liveMatchesCount = countLiveMatches(matchesForSummary);
  const todaySummary: { key: string; value: number; label: string; color: string }[] = [
    {
      key: 'matches',
      value: matchesForSummary.length,
      label: ht('summary.matches', 'Partite'),
      color: theme.colors.textPrimary,
    },
    {
      key: 'live',
      value: liveMatchesCount,
      label: ht('summary.live', 'Live'),
      color: liveMatchesCount > 0 ? theme.colors.danger : theme.colors.textPrimary,
    },
    {
      key: 'leagues',
      value: sortedEntries.length,
      label: ht('summary.leagues', 'Leghe'),
      color: theme.colors.textPrimary,
    },
  ];

  return (
    <SafeAreaViewWithStyle edges={['top']} style={styles.safeArea} testID="screen.home.today">
      <View style={styles.simpleHeader}>
        <View style={styles.dateNavigator}>
          <TouchableRipple
            accessibilityLabel={ht('date.previousDay', 'Giorno precedente')}
            accessibilityRole="button"
            onPress={openPreviousDay}
            style={styles.navButton}
            testID="today-date-prev"
          >
            <ChevronLeft size={22} color={theme.colors.textPrimary} />
          </TouchableRipple>
          <TouchableRipple
            accessibilityLabel={`${dateHeading}, ${dateSubheading}`}
            accessibilityRole="button"
            onPress={toggleCalendar}
            style={styles.dateButton}
            testID="today-date-current"
          >
            <View style={styles.dateTextWrap}>
              <AppText style={styles.dateHeading} numberOfLines={1} adjustsFontSizeToFit>
                {dateHeading}
              </AppText>
              <AppText style={styles.dateSubheading} numberOfLines={1} adjustsFontSizeToFit>
                {dateSubheading}
              </AppText>
            </View>
          </TouchableRipple>
          <TouchableRipple
            accessibilityLabel={ht('date.nextDay', 'Giorno successivo')}
            accessibilityRole="button"
            onPress={openNextDay}
            style={styles.navButton}
            testID="today-date-next"
          >
            <ChevronRight size={22} color={theme.colors.textPrimary} />
          </TouchableRipple>
          <TouchableRipple
            accessibilityLabel={ht('date.openCalendar', 'Apri calendario')}
            accessibilityRole="button"
            onPress={toggleCalendar}
            style={[styles.calendarButton, isCalendarOpen ? styles.calendarButtonActive : null]}
            testID="today-date-calendar"
          >
            <CalendarDays size={20} color={theme.colors.textPrimary} />
          </TouchableRipple>
        </View>
        {isCalendarOpen ? (
          <View style={styles.calendarPanel} testID="today-calendar-panel">
            <View style={styles.calendarMonthHeader}>
              <TouchableRipple
                accessibilityLabel={ht('date.previousMonth', 'Mese precedente')}
                accessibilityRole="button"
                onPress={openPreviousMonth}
                style={styles.calendarMonthButton}
                testID="today-calendar-month-prev"
              >
                <ChevronLeft size={20} color={theme.colors.textPrimary} />
              </TouchableRipple>
              <AppText style={styles.calendarMonthTitle} numberOfLines={1}>
                {monthLabel}
              </AppText>
              <TouchableRipple
                accessibilityLabel={ht('date.nextMonth', 'Mese successivo')}
                accessibilityRole="button"
                onPress={openNextMonth}
                style={styles.calendarMonthButton}
                testID="today-calendar-month-next"
              >
                <ChevronRight size={20} color={theme.colors.textPrimary} />
              </TouchableRipple>
            </View>
            <View style={styles.calendarGrid}>
              {CALENDAR_WEEKDAYS.map((weekday, index) => (
                <AppText key={`${weekday}-${index}`} style={styles.calendarWeekday}>
                  {weekday}
                </AppText>
              ))}
              {calendarCells.map((cell, index) => {
                if (!cell) {
                  return (
                    <View
                      key={`empty-${index}`}
                      style={[styles.calendarDay, styles.calendarDayDisabled]}
                    />
                  );
                }

                const isSelected = cell.key === selectedDateKey;
                return (
                  <TouchableRipple
                    key={cell.key}
                    accessibilityLabel={formatDateLabel(cell.date, locale)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => selectDate(cell.date, 'calendar')}
                    style={[styles.calendarDay, isSelected ? styles.calendarDayActive : null]}
                    testID={`today-calendar-day-${cell.key}`}
                  >
                    <AppText
                      style={[
                        styles.calendarDayText,
                        isSelected ? styles.calendarDayTextActive : null,
                      ]}
                    >
                      {cell.date.getDate()}
                    </AppText>
                  </TouchableRipple>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
      <QueryState
        isLoading={q.loading}
        error={q.error ?? null}
        isEmpty={sortedEntries.length === 0}
        renderLoading={() => <LoadingState />}
        renderError={(error) => (
          <View style={styles.stateContainer}>
            <AppErrorState
              title={t('common.errorTitle', 'Errore')}
              subtitle={getTodayErrorMessage(error)}
              onRetry={() => {
                track(`${SCOPE}.Retry`);
                onRefresh();
              }}
              retryLabel={t('common.retry', 'Riprova')}
              debugMessage={getDebugMessage(error)}
              accessibilityLabel={ht('error.accessibility', 'Errore caricamento partite')}
              testID="matches-error"
            />
          </View>
        )}
        renderEmpty={() => (
          <View style={styles.stateContainer}>
            <AppEmptyState
              title={ht('empty.title', 'Nessuna partita prevista per questa data')}
              accessibilityLabel={ht(
                'empty.accessibility',
                'Nessuna partita disponibile per questa data',
              )}
              testID="matches-empty"
            />
          </View>
        )}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          onScroll={() => {
            if (!scrolled) {
              setScrolled(true);
              track(`${SCOPE}.List.Scrolled`);
            }
          }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          testID="today-scroll"
        >
          <View style={styles.summaryRow}>
            {todaySummary.map((stat) => (
              <View key={stat.key} style={styles.summaryCard}>
                <AppText style={[styles.summaryValue, { color: stat.color }]}>
                  {String(stat.value)}
                </AppText>
                <AppText style={styles.summaryLabel}>{stat.label}</AppText>
              </View>
            ))}
          </View>
          {sortedEntries.map(({ leagueId, matches }, idx) => {
            const league = matches[0]?.league ?? null;
            return (
              <View
                key={leagueId}
                style={styles.section}
                testID={`section-${leagueId}`}
                onLayout={() => {
                  if (!seenLeagues.has(leagueId)) {
                    setSeenLeagues((prev) => {
                      const next = new Set(prev);
                      next.add(leagueId);
                      return next;
                    });
                    track(`${SCOPE}.League.Impression`, { leagueId, index: idx });
                  }
                }}
              >
                <LeagueHeader
                  league={league}
                  matchCount={matches.length}
                  liveCount={countLiveMatches(matches)}
                  isCollapsed={isCollapsed(leagueId)}
                  onToggle={() => {
                    if (!seenFirstInteraction) {
                      setSeenFirstInteraction(true);
                      track(`${SCOPE}.FirstInteraction`, { type: 'toggle_league', leagueId });
                    }
                    const nextCollapsed = !isCollapsed(leagueId);
                    track(`${SCOPE}.ToggleLeague`, {
                      leagueId,
                      collapsed: nextCollapsed,
                      index: idx,
                    });
                    toggleSection(leagueId);
                  }}
                  accessibilityLabel={`${ht('league.section', 'Sezione lega')}: ${
                    league?.name ?? ht('league.unknown', 'Campionato')
                  } ${
                    isCollapsed(leagueId)
                      ? t('common.collapsed', 'chiusa')
                      : t('common.expanded', 'aperta')
                  }`}
                  testID={`league-header-${leagueId}`}
                />
                {!isCollapsed(leagueId) && (
                  <View>
                    {matches.map((m, mi) => (
                      <View
                        key={m.id}
                        onLayout={() => {
                          if (mi === 0 && !seenMatchByLeague.has(leagueId)) {
                            setSeenMatchByLeague((prev) => {
                              const next = new Set(prev);
                              next.add(leagueId);
                              return next;
                            });
                            track(`${SCOPE}.Match.Impression`, {
                              matchId: m.id,
                              leagueId,
                              index: mi,
                              sectionIndex: idx,
                            });
                          }
                        }}
                      >
                        <MatchCard
                          match={m}
                          onPress={() => {
                            if (!seenFirstInteraction) {
                              setSeenFirstInteraction(true);
                              track(`${SCOPE}.FirstInteraction`, {
                                type: 'navigate',
                                matchId: m.id,
                              });
                            }
                            logger.info(SCOPE, 'navigate:match', { id: m.id });
                            track(`${SCOPE}.Navigate`, {
                              matchId: m.id,
                              leagueId,
                              index: mi,
                              sectionIndex: idx,
                            });
                            router.push(matchDetailHref(m.id, { status: m.status }));
                          }}
                          onPressIn={() => prefetchMatch(m)}
                          accessibilityLabel={`${ht('card.accessibility', 'Partita')}: ${
                            m.home_team?.name ?? t('common.unknown', 'Sconosciuto')
                          } - ${m.away_team?.name ?? t('common.unknown', 'Sconosciuto')}`}
                          testID={`match-card-${m.id}`}
                        />
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      </QueryState>
    </SafeAreaViewWithStyle>
  );
}

function getTodayErrorMessage(error: unknown): string {
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    return t('common.error.generic', 'Si è verificato un errore. Riprova.');
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return t('common.error.generic', 'Si è verificato un errore. Riprova.');
}

function getDebugMessage(error: unknown): string | undefined {
  if (process.env.NODE_ENV === 'production') return undefined;
  return error instanceof Error ? error.message : undefined;
}
