// File: src/modules/player/synopsis/components/SeasonSummaryCard.tsx
// Descrizione: Snapshot compatto delle statistiche principali della stagione.

import {
  CalendarDays,
  Clock3,
  Goal,
  Handshake,
  ShieldAlert,
  Star,
  ShieldCheck,
  Hand,
  UserCheck,
} from 'lucide-react-native';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { psy } from '../i18n/register';
import type { OverviewStats, SeasonStats } from '../services/schemas';

type Props = {
  stats: SeasonStats | null;
  overview?: OverviewStats | null;
  isGoalkeeper?: boolean;
  isLoading?: boolean;
  seasonName?: string | null;
  starts?: number | null;
};

type MiniStat = {
  key: string;
  label: string;
  value: string;
  icon: React.ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;
};

type MainStat = MiniStat;

const SCORE_FALLBACK = 'N/D';
const SCORE_LOADING = '-';

function formatInteger(value: number | null | undefined, fallback: string) {
  return value === null || value === undefined ? fallback : String(Math.round(value));
}

function formatDecimal(value: number | null | undefined, fallback: string) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return fallback;
  return new Intl.NumberFormat('it-IT', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(Number(value));
}

function MiniStatItem({
  iconColor,
  item,
  styles,
}: {
  iconColor: string;
  item: MiniStat;
  styles: Record<string, TextStyle | ViewStyle>;
}) {
  const Icon = item.icon;

  return (
    <View style={styles.detailItem as ViewStyle}>
      <View style={styles.detailIcon as ViewStyle}>
        <Icon color={iconColor} size={14} strokeWidth={2.2} />
      </View>
      <View style={styles.detailCopy as ViewStyle}>
        <Text style={styles.detailValue as TextStyle} numberOfLines={1} adjustsFontSizeToFit>
          {item.value}
        </Text>
        <Text style={styles.detailLabel as TextStyle} numberOfLines={1} adjustsFontSizeToFit>
          {item.label}
        </Text>
      </View>
    </View>
  );
}

export function SeasonSummaryCard({
  stats,
  overview = null,
  isGoalkeeper = false,
  isLoading = false,
  seasonName = null,
  starts: startsOverride = null,
}: Props) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.glassOverlay,
      borderColor: theme.colors.glassBorder,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      marginBottom: theme.spacing.xl,
      overflow: 'hidden',
    },
    detailCopy: {
      flex: 1,
      minWidth: 0,
    },
    detailIcon: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      height: 28,
      justifyContent: 'center',
      width: 28,
    },
    detailItem: {
      alignItems: 'center',
      flexBasis: '48%',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      minWidth: 0,
    },
    detailLabel: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      lineHeight: theme.fontSizes.xs + 4,
    },
    detailRow: {
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
    },
    detailValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      lineHeight: theme.fontSizes.sm + 5,
    },
    heroArea: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
    },
    heroLabel: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      textTransform: 'uppercase',
    },
    heroRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      minWidth: 0,
    },
    mainMetric: {
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: theme.spacing.lg,
    },
    mainMetricDivider: {
      borderLeftColor: theme.colors.border,
      borderLeftWidth: StyleSheet.hairlineWidth,
    },
    mainMetricLabel: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    mainMetricValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.display,
      lineHeight: theme.fontSizes.display + 7,
      textAlign: 'center',
    },
    mainRow: {
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.sm,
      paddingTop: theme.spacing.xs,
      width: '100%',
    },
  });

  const fallback = isLoading ? SCORE_LOADING : SCORE_FALLBACK;
  const matches = stats?.matches_played ?? overview?.matches_played ?? null;
  const goals = stats?.total_goals ?? overview?.total_goals ?? null;
  const assists = stats?.total_assists ?? overview?.total_assists ?? null;
  const saves = stats?.total_saves ?? overview?.total_saves ?? null;
  const cleanSheets = stats?.total_cleansheets ?? overview?.total_cleansheets ?? null;
  const starts = startsOverride ?? stats?.total_starts ?? overview?.total_starts ?? null;
  const yellow = stats?.total_yellow_cards ?? overview?.total_yellow_cards ?? null;
  const red = stats?.total_red_cards ?? overview?.total_red_cards ?? null;
  const cards =
    yellow === null || yellow === undefined || red === null || red === undefined
      ? fallback
      : `${formatInteger(yellow, fallback)}/${formatInteger(red, fallback)}`;
  const title = seasonName
    ? `${psy('season.title', 'Stagione')} ${seasonName}`
    : psy('season.title', 'Stagione');
  const mainStats: MainStat[] = isGoalkeeper
    ? [
        {
          icon: CalendarDays,
          key: 'matches',
          label: psy('season.matches', 'Partite'),
          value: formatInteger(matches, fallback),
        },
        {
          icon: Hand,
          key: 'saves',
          label: psy('season.saves', 'Parate'),
          value: formatInteger(saves, fallback),
        },
        {
          icon: ShieldCheck,
          key: 'cleanSheets',
          label: psy('season.cleanSheets', 'Clean sheet'),
          value: formatInteger(cleanSheets, fallback),
        },
      ]
    : [
        {
          icon: CalendarDays,
          key: 'matches',
          label: psy('season.matches', 'Partite'),
          value: formatInteger(matches, fallback),
        },
        {
          icon: Goal,
          key: 'goals',
          label: psy('season.goals', 'Gol'),
          value: formatInteger(goals, fallback),
        },
        {
          icon: Handshake,
          key: 'assists',
          label: psy('season.assists', 'Assist'),
          value: formatInteger(assists, fallback),
        },
      ];
  const details: MiniStat[] = [
    {
      icon: UserCheck,
      key: 'starts',
      label: psy('season.starts', 'Titolare'),
      value: formatInteger(starts, fallback),
    },
    {
      icon: Clock3,
      key: 'minutes',
      label: psy('season.minutesAvg', 'Minuti medi'),
      value: formatInteger(overview?.minutes_played_avg ?? null, fallback),
    },
    {
      icon: Star,
      key: 'rating',
      label: psy('season.rating', 'Valutazione'),
      value: formatDecimal(overview?.rating_avg ?? null, fallback),
    },
    {
      icon: ShieldAlert,
      key: 'cards',
      label: psy('season.cards', 'Cartellini'),
      value: cards,
    },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.heroArea}>
        <View style={styles.heroRow}>
          <Text style={styles.heroLabel} numberOfLines={1} adjustsFontSizeToFit>
            {title}
          </Text>
        </View>
      </View>
      <View style={styles.heroRow}>
        <View style={styles.mainRow}>
          {mainStats.map((item, index) => {
            const Icon = item.icon;
            return (
              <View
                key={item.key}
                style={[styles.mainMetric, index > 0 ? styles.mainMetricDivider : null]}
              >
                <Icon color={theme.colors.textMuted} size={15} strokeWidth={2.2} />
                <Text style={styles.mainMetricValue} numberOfLines={1} adjustsFontSizeToFit>
                  {item.value}
                </Text>
                <Text style={styles.mainMetricLabel} numberOfLines={1} adjustsFontSizeToFit>
                  {item.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
      <View style={styles.detailRow}>
        {details.map((item) => (
          <MiniStatItem
            key={item.key}
            iconColor={theme.colors.textSecondary}
            item={item}
            styles={styles}
          />
        ))}
      </View>
    </View>
  );
}
