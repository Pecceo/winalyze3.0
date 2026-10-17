// File: src/modules/player/synopsis/components/SeasonSummaryCard.tsx
// Descrizione: Hero stagione "scheda giocatore": anello del voto medio + tag qualitativo, tile principali e striscia secondaria.
// Responsabilità: Presentare in modo audace lo snapshot di stagione (outfield/portiere) con colore guidato dalla fascia voto.

import { Clock3, ShieldAlert, UserCheck } from 'lucide-react-native';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { psy } from '../i18n/register';
import type { OverviewStats, SeasonStats } from '../services/schemas';
import { withAlpha } from '../utils/color';
import { getRatingColor, type RatingPalette } from '../utils/field';
import { getRatingTier, getRatingTierFallback } from '../utils/rating';

import { RatingRing } from './RatingRing';

type Props = {
  stats: SeasonStats | null;
  overview?: OverviewStats | null;
  isGoalkeeper?: boolean;
  isLoading?: boolean;
  seasonName?: string | null;
  starts?: number | null;
};

type IconComponent = React.ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;

type StatTileData = {
  key: string;
  label: string;
  value: string;
  accent?: boolean;
};

type MiniStat = {
  key: string;
  label: string;
  value: string;
  icon: IconComponent;
};

const SCORE_FALLBACK = 'N/D';
const SCORE_LOADING = '-';

function formatInteger(value: number | null | undefined, fallback: string) {
  return value === null || value === undefined ? fallback : String(Math.round(value));
}

function StatTile({
  item,
  styles,
  accentColor,
}: {
  item: StatTileData;
  styles: Record<string, TextStyle | ViewStyle>;
  accentColor: string;
}) {
  return (
    <View style={styles.tile as ViewStyle}>
      <Text
        style={[styles.tileValue as TextStyle, item.accent ? { color: accentColor } : null]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {item.value}
      </Text>
      <Text style={styles.tileLabel as TextStyle} numberOfLines={1} adjustsFontSizeToFit>
        {item.label}
      </Text>
    </View>
  );
}

function MiniStatItem({
  item,
  iconColor,
  styles,
}: {
  item: MiniStat;
  iconColor: string;
  styles: Record<string, TextStyle | ViewStyle>;
}) {
  const Icon = item.icon;
  return (
    <View style={styles.miniItem as ViewStyle}>
      <Icon color={iconColor} size={14} strokeWidth={2.2} />
      <Text style={styles.miniValue as TextStyle} numberOfLines={1} adjustsFontSizeToFit>
        {item.value}
      </Text>
      <Text style={styles.miniLabel as TextStyle} numberOfLines={1} adjustsFontSizeToFit>
        {item.label}
      </Text>
    </View>
  );
}

function buildSeasonSummaryData({
  stats,
  overview,
  isGoalkeeper,
  isLoading,
  startsOverride,
}: Pick<Props, 'stats' | 'overview' | 'isGoalkeeper' | 'isLoading'> & {
  startsOverride: number | null;
}) {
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
  const tiles: StatTileData[] = isGoalkeeper
    ? [
        {
          key: 'matches',
          label: psy('season.matches', 'Partite'),
          value: formatInteger(matches, fallback),
        },
        {
          key: 'saves',
          label: psy('season.saves', 'Parate'),
          value: formatInteger(saves, fallback),
          accent: true,
        },
        {
          key: 'cleanSheets',
          label: psy('season.cleanSheets', 'Clean sheet'),
          value: formatInteger(cleanSheets, fallback),
        },
      ]
    : [
        {
          key: 'matches',
          label: psy('season.matches', 'Partite'),
          value: formatInteger(matches, fallback),
        },
        {
          key: 'goals',
          label: psy('season.goals', 'Gol'),
          value: formatInteger(goals, fallback),
          accent: true,
        },
        {
          key: 'assists',
          label: psy('season.assists', 'Assist'),
          value: formatInteger(assists, fallback),
        },
      ];
  const miniStats: MiniStat[] = [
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
    { icon: ShieldAlert, key: 'cards', label: psy('season.cards', 'Cartellini'), value: cards },
  ];

  return { miniStats, ratingAvg: overview?.rating_avg ?? null, tiles };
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
  const ratingPalette: RatingPalette = {
    muted: theme.colors.textMuted,
    success: theme.colors.success,
    warning: theme.colors.warning,
    info: theme.colors.info,
    orange: theme.colors.tierBronze,
    danger: theme.colors.danger,
  };
  const { miniStats, ratingAvg, tiles } = buildSeasonSummaryData({
    isGoalkeeper,
    isLoading,
    overview,
    startsOverride,
    stats,
  });

  const ratingColor = getRatingColor(ratingAvg, ratingPalette);
  const tierKey = getRatingTier(ratingAvg);
  const showTier = !isLoading && tierKey !== 'none';
  const tierLabel = psy(`ratingTier.${tierKey}`, getRatingTierFallback(tierKey));

  const title = seasonName
    ? `${psy('season.title', 'Stagione')} ${seasonName}`
    : psy('season.title', 'Stagione');

  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      marginBottom: theme.spacing.lg,
      overflow: 'hidden',
      padding: theme.spacing.lg,
    },
    divider: {
      backgroundColor: theme.colors.border,
      height: StyleSheet.hairlineWidth,
      marginVertical: theme.spacing.md,
    },
    eyebrow: {
      color: theme.colors.textMuted,
      flexShrink: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
      marginBottom: theme.spacing.lg,
    },
    heroInfo: { flex: 1, justifyContent: 'center', minWidth: 0 },
    heroRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.lg,
      marginBottom: theme.spacing.lg,
    },
    miniItem: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'center',
      minWidth: 0,
    },
    miniLabel: {
      color: theme.colors.textMuted,
      flexShrink: 1,
      fontSize: theme.fontSizes.xs,
    },
    miniRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    miniValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    ratingDot: {
      borderRadius: theme.radius.pill,
      height: 8,
      width: 8,
    },
    ratingLabel: {
      color: theme.colors.textMuted,
      flexShrink: 1,
      fontSize: theme.fontSizes.xs,
    },
    ratingMetaRow: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    tier: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 5,
    },
    tierText: {
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    tile: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      flex: 1,
      paddingVertical: theme.spacing.md,
    },
    tileLabel: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
    },
    tileValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.display,
      lineHeight: theme.fontSizes.display + 4,
    },
    tilesRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.eyebrow} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
      </View>

      <View style={styles.heroRow}>
        <RatingRing rating={ratingAvg} color={ratingColor} isLoading={isLoading} />
        <View style={styles.heroInfo}>
          <View style={styles.ratingMetaRow}>
            <Text style={styles.ratingLabel} numberOfLines={1} adjustsFontSizeToFit>
              {psy('season.ratingLabel', 'Voto medio')}
            </Text>
            {showTier ? (
              <View
                style={[
                  styles.tier,
                  {
                    backgroundColor: withAlpha(ratingColor, 0.16),
                    borderColor: withAlpha(ratingColor, 0.34),
                  },
                ]}
              >
                <View style={[styles.ratingDot, { backgroundColor: ratingColor }]} />
                <Text style={[styles.tierText, { color: ratingColor }]} numberOfLines={1}>
                  {tierLabel}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <View style={styles.tilesRow}>
        {tiles.map((tile) => (
          <StatTile key={tile.key} item={tile} styles={styles} accentColor={theme.colors.accent} />
        ))}
      </View>

      <View style={styles.divider} />

      <View style={styles.miniRow}>
        {miniStats.map((item) => (
          <MiniStatItem
            key={item.key}
            item={item}
            iconColor={theme.colors.textMuted}
            styles={styles}
          />
        ))}
      </View>
    </View>
  );
}
