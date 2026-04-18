/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { hw } from '../i18n/register';
import {
  formatWinAiCompact,
  formatWinAiDayLabel,
  formatWinAiMonthLabel,
  resolveWinAiFixtureLabel,
  resolveWinAiMarketLabel,
  resolveWinAiOutcomeLabel,
  resolveWinAiOutcomeTone,
  resolveWinAiSelectionBaseLabel,
} from '../services/display';
import type { WinAiBankrollBetRow } from '../services/schemas';

type BankrollBetsListProps = {
  items: WinAiBankrollBetRow[];
  canLoadMore?: boolean;
  errorMessage?: string | null;
  loadingMore?: boolean;
  onLoadMore?: () => void;
};

type MonthGroup = {
  days: Array<{
    items: WinAiBankrollBetRow[];
    key: string;
    label: string;
  }>;
  key: string;
  label: string;
};

function resolveRowDate(row: Pick<WinAiBankrollBetRow, 'createdAt' | 'settledAt'>): string | null {
  return row.settledAt ?? row.createdAt ?? null;
}

function resolveMonthKey(value: string | null): string {
  const parsed = Date.parse(value ?? '');
  if (!Number.isFinite(parsed)) return 'unknown-month';
  return new Date(parsed).toISOString().slice(0, 7);
}

function resolveDayKey(value: string | null): string {
  const parsed = Date.parse(value ?? '');
  if (!Number.isFinite(parsed)) return 'unknown-day';
  return new Date(parsed).toISOString().slice(0, 10);
}

export function BankrollBetsList({
  items,
  canLoadMore = false,
  errorMessage = null,
  loadingMore = false,
  onLoadMore,
}: BankrollBetsListProps): React.ReactElement {
  const theme = useAppTheme();

  const monthGroups = useMemo<MonthGroup[]>(() => {
    const months = new Map<string, MonthGroup>();

    items.forEach((row) => {
      const rowDate = resolveRowDate(row);
      const monthKey = resolveMonthKey(rowDate);
      const dayKey = resolveDayKey(rowDate);

      const month =
        months.get(monthKey) ??
        ({
          key: monthKey,
          label: formatWinAiMonthLabel(rowDate),
          days: [],
        } satisfies MonthGroup);

      let day = month.days.find((entry) => entry.key === dayKey);
      if (!day) {
        day = {
          key: dayKey,
          label: formatWinAiDayLabel(rowDate),
          items: [],
        };
        month.days.push(day);
      }

      day.items.push(row);
      months.set(monthKey, month);
    });

    return Array.from(months.values());
  }, [items]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        daySection: {
          gap: theme.spacing.sm,
        },
        historySection: {
          gap: theme.spacing.lg,
        },
        loadMore: {
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          opacity: loadingMore ? 0.6 : 1,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
        },
        monthBlock: {
          gap: theme.spacing.md,
        },
        row: {
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.md,
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
        },
        rowMeta: {
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
          marginTop: theme.spacing.sm,
        },
        rowMetaPill: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 4,
        },
        rowText: {
          flex: 1,
          minWidth: 0,
        },
        sectionHeader: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
        },
        statusPill: {
          alignItems: 'center',
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          minWidth: 72,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
        },
      }),
    [loadingMore, theme],
  );

  if (errorMessage && items.length === 0) {
    return (
      <AppErrorState
        title={hw('bankroll.history.errorTitle', 'Storico non disponibile')}
        subtitle={errorMessage}
      />
    );
  }

  if (items.length === 0) {
    return (
      <AppEmptyState
        title={hw('bankroll.history.emptyTitle', 'Nessuna scommessa settle')}
        subtitle={hw(
          'bankroll.history.emptySubtitle',
          'Lo storico bankroll comparirà qui appena saranno presenti esiti chiusi.',
        )}
      />
    );
  }

  return (
    <View style={styles.historySection}>
      <View style={styles.sectionHeader}>
        <AppText variant="sectionTitle">
          {hw('bankroll.history.title', 'Storico scommesse')}
        </AppText>
        <AppText variant="caption">{`${items.length}`}</AppText>
      </View>

      {monthGroups.map((month) => (
        <View key={month.key} style={styles.monthBlock}>
          <AppText variant="label">{month.label}</AppText>

          {month.days.map((day) => (
            <View key={day.key} style={styles.daySection}>
              <AppText variant="caption">{day.label}</AppText>

              {day.items.map((row) => {
                const tone = resolveWinAiOutcomeTone(row.outcome);
                const toneColor =
                  tone === 'success'
                    ? theme.colors.success
                    : tone === 'danger'
                      ? theme.colors.danger
                      : theme.colors.warning;

                return (
                  <View key={row.id} style={styles.row}>
                    <View style={styles.rowText}>
                      <AppText variant="label" numberOfLines={1}>
                        {resolveWinAiFixtureLabel(row)}
                      </AppText>
                      <AppText
                        variant="caption"
                        numberOfLines={1}
                        style={{ marginTop: theme.spacing.xs }}
                      >
                        {resolveWinAiMarketLabel(row)}
                      </AppText>

                      <View style={styles.rowMeta}>
                        <View style={styles.rowMetaPill}>
                          <AppText variant="caption">
                            {resolveWinAiSelectionBaseLabel(row.selectionKey)}
                          </AppText>
                        </View>
                        {row.total !== null && row.total !== undefined ? (
                          <View style={styles.rowMetaPill}>
                            <AppText variant="caption">
                              {`${hw('bankroll.history.line', 'Linea')} ${formatWinAiCompact(row.total, 1)}`}
                            </AppText>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    <View
                      style={[
                        styles.statusPill,
                        {
                          borderColor: toneColor,
                        },
                      ]}
                    >
                      <AppText variant="caption" style={{ color: toneColor }}>
                        {resolveWinAiOutcomeLabel(row.outcome)}
                      </AppText>
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      ))}

      {canLoadMore && onLoadMore ? (
        <Pressable
          accessibilityRole="button"
          disabled={loadingMore}
          onPress={onLoadMore}
          style={styles.loadMore}
          testID="winai-bankroll-load-more"
        >
          <AppText variant="label">
            {loadingMore
              ? hw('bankroll.history.loadingMore', 'Caricamento...')
              : hw('bankroll.history.loadMore', 'Carica altre scommesse')}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}
