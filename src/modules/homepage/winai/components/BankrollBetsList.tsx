/* eslint-disable react-native/no-unused-styles, react-native/no-raw-text */
import {
  ChevronDown,
  ChevronRight,
  CircleCheckBig,
  CircleSlash,
  CircleX,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { hw } from '../i18n/register';
import {
  formatWinAiCompact,
  formatWinAiDayLabel,
  formatWinAiMonthLabel,
  formatWinAiWeekLabel,
  resolveWinAiFixtureLabel,
  resolveWinAiOutcomeLabel,
  resolveWinAiOutcomeTone,
  resolveWinAiPickLabel,
} from '../services/display';
import type { WinAiBankrollBetRow, WinAiOutcome } from '../services/schemas';

type BankrollBetsListProps = {
  items: WinAiBankrollBetRow[];
  canLoadMore?: boolean;
  errorMessage?: string | null;
  loadingMore?: boolean;
  onLoadMore?: () => void;
};

type DayGroup = {
  items: WinAiBankrollBetRow[];
  key: string;
  label: string;
  profit: number;
};

type WeekGroup = {
  days: DayGroup[];
  key: string;
  label: string;
  profit: number;
};

type MonthGroup = {
  key: string;
  label: string;
  profit: number;
  weeks: WeekGroup[];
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

function resolveWeekKey(value: string | null): string {
  const parsed = Date.parse(value ?? '');
  if (!Number.isFinite(parsed)) return 'unknown-week';

  const date = new Date(parsed);
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-${String(week).padStart(2, '0')}`;
}

function resolveUnitProfit(row: WinAiBankrollBetRow): number {
  if (row.outcome === 'win') {
    return row.odd !== null && row.odd !== undefined && row.odd > 1 ? row.odd - 1 : 0;
  }

  if (row.outcome === 'loss') return -1;
  return 0;
}

function formatSignedUnits(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${formatWinAiCompact(value, Math.abs(value) < 10 ? 2 : 1)}u`;
}

function toggleSetValue(current: Set<string>, key: string): Set<string> {
  const next = new Set(current);
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  return next;
}

function OutcomeIcon({
  color,
  outcome,
}: {
  color: string;
  outcome: WinAiOutcome;
}): React.ReactElement {
  const label = resolveWinAiOutcomeLabel(outcome);
  if (outcome === 'win') {
    return <CircleCheckBig accessibilityLabel={label} color={color} size={22} />;
  }
  if (outcome === 'loss') {
    return <CircleX accessibilityLabel={label} color={color} size={22} />;
  }
  return <CircleSlash accessibilityLabel={label} color={color} size={22} />;
}

function GroupHeader({
  collapsed,
  label,
  onPress,
  profit,
}: {
  collapsed: boolean;
  label: string;
  onPress: () => void;
  profit: number;
}): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        left: {
          alignItems: 'center',
          flexDirection: 'row',
          flex: 1,
          gap: theme.spacing.sm,
          minWidth: 0,
        },
      }),
    [theme],
  );
  const Icon = collapsed ? ChevronRight : ChevronDown;
  const profitColor =
    profit > 0 ? theme.colors.success : profit < 0 ? theme.colors.danger : theme.colors.textMuted;

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.header}>
      <View style={styles.left}>
        <Icon color={theme.colors.textSecondary} size={16} />
        <AppText numberOfLines={1} variant="label">
          {label}
        </AppText>
      </View>
      <AppText variant="label" style={{ color: profitColor }}>
        {formatSignedUnits(profit)}
      </AppText>
    </Pressable>
  );
}

export function BankrollBetsList({
  items,
  canLoadMore = false,
  errorMessage = null,
  loadingMore = false,
  onLoadMore,
}: BankrollBetsListProps): React.ReactElement {
  const theme = useAppTheme();
  const [collapsedMonths, setCollapsedMonths] = useState<Set<string>>(() => new Set());
  const [collapsedWeeks, setCollapsedWeeks] = useState<Set<string>>(() => new Set());
  const [collapsedDays, setCollapsedDays] = useState<Set<string>>(() => new Set());

  const monthGroups = useMemo<MonthGroup[]>(() => {
    const months = new Map<string, MonthGroup>();

    items.forEach((row) => {
      const rowDate = resolveRowDate(row);
      const monthKey = resolveMonthKey(rowDate);
      const weekKey = `${monthKey}:${resolveWeekKey(rowDate)}`;
      const dayKey = `${weekKey}:${resolveDayKey(rowDate)}`;
      const rowProfit = resolveUnitProfit(row);

      const month =
        months.get(monthKey) ??
        ({
          key: monthKey,
          label: formatWinAiMonthLabel(rowDate),
          profit: 0,
          weeks: [],
        } satisfies MonthGroup);

      let week = month.weeks.find((entry) => entry.key === weekKey);
      if (!week) {
        week = {
          key: weekKey,
          label: formatWinAiWeekLabel(rowDate),
          profit: 0,
          days: [],
        };
        month.weeks.push(week);
      }

      let day = week.days.find((entry) => entry.key === dayKey);
      if (!day) {
        day = {
          key: dayKey,
          label: formatWinAiDayLabel(rowDate),
          profit: 0,
          items: [],
        };
        week.days.push(day);
      }

      day.items.push(row);
      day.profit += rowProfit;
      week.profit += rowProfit;
      month.profit += rowProfit;
      months.set(monthKey, month);
    });

    return Array.from(months.values());
  }, [items]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        betHeadline: { color: theme.colors.textPrimary, fontFamily: theme.fonts.semibold },
        dayBlock: {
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
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          flexDirection: 'row',
          overflow: 'hidden',
        },
        rowBody: {
          flex: 1,
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
        },
        rowHeader: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.md,
          justifyContent: 'space-between',
        },
        rowOutcome: {
          alignItems: 'flex-end',
          minWidth: 28,
        },
        rowStripe: {
          width: 5,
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
        weekBlock: {
          gap: theme.spacing.sm,
          paddingLeft: theme.spacing.sm,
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
        title={hw('bankroll.history.emptyTitle', 'Nessuna scommessa chiusa')}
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
      </View>

      {monthGroups.map((month) => {
        const monthCollapsed = collapsedMonths.has(month.key);

        return (
          <View key={month.key} style={styles.monthBlock}>
            <GroupHeader
              collapsed={monthCollapsed}
              label={month.label}
              onPress={() => setCollapsedMonths((current) => toggleSetValue(current, month.key))}
              profit={month.profit}
            />

            {!monthCollapsed
              ? month.weeks.map((week) => {
                  const weekCollapsed = collapsedWeeks.has(week.key);

                  return (
                    <View key={week.key} style={styles.weekBlock}>
                      <GroupHeader
                        collapsed={weekCollapsed}
                        label={week.label}
                        onPress={() =>
                          setCollapsedWeeks((current) => toggleSetValue(current, week.key))
                        }
                        profit={week.profit}
                      />

                      {!weekCollapsed
                        ? week.days.map((day) => {
                            const dayCollapsed = collapsedDays.has(day.key);

                            return (
                              <View key={day.key} style={styles.dayBlock}>
                                <GroupHeader
                                  collapsed={dayCollapsed}
                                  label={day.label}
                                  onPress={() =>
                                    setCollapsedDays((current) => toggleSetValue(current, day.key))
                                  }
                                  profit={day.profit}
                                />

                                {!dayCollapsed
                                  ? day.items.map((row) => {
                                      const tone = resolveWinAiOutcomeTone(row.outcome);
                                      const toneColor =
                                        tone === 'success'
                                          ? theme.colors.success
                                          : tone === 'danger'
                                            ? theme.colors.danger
                                            : theme.colors.warning;
                                      const pick = resolveWinAiPickLabel(row);

                                      return (
                                        <View key={row.id} style={styles.row}>
                                          <View
                                            style={[
                                              styles.rowStripe,
                                              { backgroundColor: toneColor },
                                            ]}
                                          />
                                          <View style={styles.rowBody}>
                                            <View style={styles.rowHeader}>
                                              <View style={styles.rowText}>
                                                <AppText variant="label" numberOfLines={1}>
                                                  {resolveWinAiFixtureLabel(row)}
                                                </AppText>
                                              </View>

                                              <View style={styles.rowOutcome}>
                                                <OutcomeIcon
                                                  color={toneColor}
                                                  outcome={row.outcome}
                                                />
                                              </View>
                                            </View>

                                            <AppText variant="caption" numberOfLines={1}>
                                              <AppText variant="caption" style={styles.betHeadline}>
                                                {pick.headline}
                                              </AppText>
                                              {`  ·  ${pick.context}`}
                                            </AppText>
                                          </View>
                                        </View>
                                      );
                                    })
                                  : null}
                              </View>
                            );
                          })
                        : null}
                    </View>
                  );
                })
              : null}
          </View>
        );
      })}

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
