import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import React from 'react';
import { Image, Modal, StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { Text as AppText } from '@/core/theme';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { SCOPE } from '../constants';
import { ht } from '../i18n/register';

import { TodayMatchesList, TodaySummary } from './TodayMatchesList';
import type { useTodayScreenModel } from './TodayScreen';

const SafeAreaViewWithStyle = SafeAreaView as unknown as React.ComponentType<
  React.ComponentProps<typeof SafeAreaView> & { style?: React.ComponentProps<typeof View>['style'] }
>;

type TodayScreenModel = ReturnType<typeof useTodayScreenModel>;
const todayColors = { backdrop: 'rgba(0,0,0,0.68)', border: '#315466', ink: '#03221F', lightOverlay: 'rgba(255,255,255,0.9)', lightText: '#183342', muted: '#C4D2D8', selected: '#00D995', sheet: '#071C26', sheetBorder: '#167B83', white: '#F3F8F8' };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const stadium = require('../../../../../assets/images/WinAlyze_APP01_Asset_Grafici_v1/sfondo_auth_stadio_v1.webp');
const localStyles = StyleSheet.create({
  backdrop: { backgroundColor: todayColors.backdrop, flex: 1, justifyContent: 'flex-end' },
  backdropLight: { backgroundColor: todayColors.lightOverlay },
  filter: { alignItems: 'center', borderColor: todayColors.border, borderRadius: 24, borderWidth: 1, flex: 1, justifyContent: 'center', minHeight: 44, minWidth: 100, paddingHorizontal: 6 },
  filterSelected: { backgroundColor: todayColors.selected, borderColor: todayColors.selected },
  filterText: { color: todayColors.muted, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  filterTextLight: { color: todayColors.lightText },
  filterTextSelected: { color: todayColors.ink },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: 12, paddingHorizontal: 16 },
  handle: { alignSelf: 'center', backgroundColor: todayColors.border, borderRadius: 4, height: 4, marginBottom: 14, width: 44 },
  list: { flex: 1 },
  resultCount: { color: todayColors.muted, fontSize: 12, paddingBottom: 8, paddingHorizontal: 20 },
  returnToday: { alignSelf: 'center', justifyContent: 'center', minHeight: 44 },
  sheet: { backgroundColor: todayColors.sheet, borderColor: todayColors.sheetBorder, borderRadius: 22, borderWidth: 1, marginHorizontal: 8, padding: 16, paddingBottom: 30 },
  sheetClose: { alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 44 },
  sheetCloseText: { color: todayColors.white, fontSize: 28 },
  sheetHeader: { alignItems: 'center', flexDirection: 'row', marginBottom: 8 },
  sheetLight: { backgroundColor: todayColors.white },
  sheetSubtitle: { color: todayColors.muted, fontSize: 13, marginBottom: 8 },
  sheetTitle: { color: todayColors.white, flex: 1, fontSize: 20, fontWeight: '700', minWidth: 0 },
  sheetTitleLight: { color: todayColors.lightText },
  summary: { paddingHorizontal: 16 },
});

export function TodayScreenContent({ model }: { model: TodayScreenModel }) {
  const safeInsets = useSafeAreaInsets();
  const {
    calendarCells,
    dateHeading,
    dateSubheading,
    isCalendarOpen,
    locale,
    monthLabel,
    onRefresh,
    openNextDay,
    openNextMonth,
    openPreviousDay,
    openPreviousMonth,
    q,
    selectDate,
    selectedDateKey,
    sortedEntries,
    styles,
    theme,
    toggleCalendar,
    selectedFilter,
    setSelectedFilter,
    returnToToday,
    isToday,
    filteredCounts,
  } = model;

  const hasList = !q.loading && (!q.error || q.hasData) && sortedEntries.length > 0;
  const header = (
    <>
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
          <Modal transparent visible animationType="slide" onRequestClose={toggleCalendar}>
          <View style={localStyles.backdrop}><View style={[localStyles.sheet, theme.mode === 'light' && localStyles.sheetLight, { paddingBottom: Math.max(safeInsets.bottom, 16) }]} accessibilityViewIsModal testID="today-calendar-panel">
            <View style={localStyles.handle} />
            <View style={localStyles.sheetHeader}>
              <Text accessibilityRole="header" style={[localStyles.sheetTitle, theme.mode === 'light' && localStyles.sheetTitleLight]}>{ht('calendar.title', 'Seleziona una data')}</Text>
              <TouchableRipple accessibilityRole="button" accessibilityLabel={ht('calendar.close', 'Chiudi calendario')} onPress={toggleCalendar} style={localStyles.sheetClose} testID="today-calendar-close"><Text style={[localStyles.sheetCloseText, theme.mode === 'light' && localStyles.sheetTitleLight]}>×</Text></TouchableRipple>
            </View>
            <Text style={[localStyles.sheetSubtitle, theme.mode === 'light' && localStyles.filterTextLight]}>{ht('calendar.subtitle', 'Scegli il giorno delle partite')}</Text>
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
              {Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 5 + index)))).map((label, index) => (
                <AppText key={`${label}-${index}`} style={styles.calendarWeekday}>
                  {label}
                </AppText>
              ))}
              {calendarCells.map((cell) => {
                if (!cell.date)
                  return (
                    <View key={cell.key} style={[styles.calendarDay, styles.calendarDayDisabled]} />
                  );
                const isSelected = cell.key === selectedDateKey;
                return (
                  <TouchableRipple
                    key={cell.key}
                    accessibilityLabel={formatDateLabel(cell.date, locale)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => selectDate(cell.date!, 'calendar')}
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
            <Text style={[localStyles.sheetSubtitle, theme.mode === 'light' && localStyles.filterTextLight]}>{`${dateSubheading} · ${ht('calendar.selected', 'giorno selezionato')}`}</Text>
          </View></View></Modal>
        ) : null}
        {!isToday ? <TouchableRipple onPress={returnToToday} style={localStyles.returnToday} accessibilityRole="button" testID="today-return-today"><Text style={[localStyles.filterText, theme.mode === 'light' && localStyles.filterTextLight]}>{ht('date.returnToday', 'Torna a oggi')}</Text></TouchableRipple> : null}
      </View>
      <View style={localStyles.summary}><TodaySummary model={model} /></View>
      <View style={localStyles.filters}>
        {([
          ['all', ht('filter.all', 'Tutte')],
          ['upcoming', ht('filter.upcoming', 'Da giocare')],
          ['finished', ht('filter.finished', 'Concluse')],
        ] as const).map(([filter, label]) => (
          <TouchableRipple key={filter} accessibilityRole="button" accessibilityState={{ selected: selectedFilter === filter }} onPress={() => setSelectedFilter(filter)} style={[localStyles.filter, selectedFilter === filter && localStyles.filterSelected]} testID={`today-filter-${filter}`}>
            <Text style={[localStyles.filterText, theme.mode === 'light' && localStyles.filterTextLight, selectedFilter === filter && localStyles.filterTextSelected]}>{label}</Text>
          </TouchableRipple>
        ))}
      </View>
      {selectedFilter !== 'all' && q.hasData ? <Text style={[localStyles.resultCount, theme.mode === 'light' && localStyles.filterTextLight]}>{`${filteredCounts.matches} ${ht('summary.matches', 'Partite')} · ${filteredCounts.leagues} ${ht('summary.leagues', 'Leghe')}`}</Text> : null}
      {q.error && q.hasData ? (
        <Text accessibilityRole="alert" style={styles.summaryLabel}>{`${ht('error.refreshFailed', 'Impossibile aggiornare')} ${q.lastUpdated ? new Date(q.lastUpdated).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) : ''}`}</Text>
      ) : null}
      {q.isCached ? (
        <Text style={styles.summaryLabel}>{ht('cache.saved', 'Dati salvati')}</Text>
      ) : null}
      {q.hasData && q.isFetching ? <Text style={styles.summaryLabel}>{ht('cache.refreshing', 'Aggiornamento in corso')}</Text> : null}
    </>
  );

  return (
    <SafeAreaViewWithStyle edges={['top']} style={styles.safeArea} testID="screen.home.today">
      <Image source={stadium} resizeMode="cover" style={StyleSheet.absoluteFill} accessible={false} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, localStyles.backdrop, theme.mode === 'light' && localStyles.backdropLight]} />
      {!hasList ? header : null}
      <QueryState
        isLoading={q.loading}
        error={q.hasData ? null : q.error ?? null}
        isEmpty={sortedEntries.length === 0}
        renderLoading={() => <LoadingState />}
        renderError={(error) => (
          <View style={styles.stateContainer}>
            <AppErrorState
              title={t('common.errorTitle', 'Errore')}
              subtitle={getTodayErrorMessage(error)}
              onRetry={() => {
                track(`${SCOPE}.Retry`);
                void onRefresh();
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
              title={selectedFilter === 'all' ? ht('empty.title', 'Nessuna partita prevista per questa data') : ht('empty.filtered', 'Nessuna partita per questo filtro')}
              accessibilityLabel={ht(
                'empty.accessibility',
                'Nessuna partita disponibile per questa data',
              )}
              testID="matches-empty"
            />
            {selectedFilter !== 'all' ? <TouchableRipple accessibilityRole="button" onPress={() => setSelectedFilter('all')} style={localStyles.returnToday} testID="today-show-all"><Text style={[localStyles.filterText, theme.mode === 'light' && localStyles.filterTextLight]}>{ht('filter.showAll', 'Mostra tutte')}</Text></TouchableRipple> : null}
          </View>
        )}
      >
        <View style={localStyles.list}>
          <TodayMatchesList model={model} header={header} />
        </View>
      </QueryState>
    </SafeAreaViewWithStyle>
  );
}

function formatDateLabel(date: Date, locale: string): string {
  return capitalize(
    new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'long', year: 'numeric' }).format(
      date,
    ),
  );
}

function capitalize(value: string): string {
  return value.length === 0 ? value : `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function getTodayErrorMessage(error: unknown): string {
  if (process.env.NODE_ENV === 'production')
    return t('common.error.generic', 'Si è verificato un errore. Riprova.');
  return error instanceof Error && error.message
    ? error.message
    : t('common.error.generic', 'Si è verificato un errore. Riprova.');
}

function getDebugMessage(error: unknown): string | undefined {
  return process.env.NODE_ENV === 'production' || !(error instanceof Error)
    ? undefined
    : error.message;
}
