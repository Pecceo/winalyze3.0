import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { Text as AppText } from '@/core/theme';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { SCOPE } from '../constants';
import { ht } from '../i18n/register';

import { TodayMatchesList } from './TodayMatchesList';
import type { useTodayScreenModel } from './TodayScreen';

const SafeAreaViewWithStyle = SafeAreaView as unknown as React.ComponentType<
  React.ComponentProps<typeof SafeAreaView> & { style?: React.ComponentProps<typeof View>['style'] }
>;

type TodayScreenModel = ReturnType<typeof useTodayScreenModel>;

export function TodayScreenContent({ model }: { model: TodayScreenModel }) {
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
  } = model;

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
              {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((label, index) => (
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
        <TodayMatchesList model={model} />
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
