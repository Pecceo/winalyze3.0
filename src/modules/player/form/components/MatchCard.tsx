// File: src/modules/player/form/components/MatchCard.tsx
// Descrizione: Card UI per una singola partita nel form del giocatore, con esito V/N/P, rating e stato presenze.
// Responsabilità: Mostrare info match + esito + rating (colore per fascia) + presenza.

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';
import { AWAY_ICON_WHITE, HOME_ICON_WHITE } from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';

import { pf } from '../i18n/register';
import type { TPlayerFormMatch } from '../services/schemas';
import { withAlpha } from '../utils/color';
import { getMatchOutcome, type MatchOutcome } from '../utils/outcome';
import { getRatingTierColor, type RatingTierPalette } from '../utils/rating';

type Props = {
  item: TPlayerFormMatch;
  teamId: string | number;
  onPress?: () => void;
};

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function getAppearanceLabel(item: TPlayerFormMatch) {
  const status = item.appearance?.status;
  if (status === 'sidelined') {
    return item.appearance?.label ?? pf('appearance.sidelined', 'Infortunio/Squalifica');
  }
  if (status === 'starter') return pf('appearance.starter', 'Titolare');
  if (status === 'substitute') return pf('appearance.substitute', 'Subentrato');
  if (status === 'bench') return pf('appearance.bench', 'Non utilizzato');
  if (status === 'upcoming') return pf('appearance.upcoming', 'Da giocare');
  return null;
}

function getScoreLabel(item: TPlayerFormMatch) {
  if (item.status === 'FT') return `${item.score_home ?? '-'}-${item.score_away ?? '-'}`;
  return item.status;
}

function getMinutesLabel(item: TPlayerFormMatch) {
  if (typeof item.minutes_played !== 'number' || item.minutes_played <= 0) return null;
  return `${item.minutes_played}'`;
}

function outcomeColor(theme: ReturnType<typeof useAppTheme>, outcome: MatchOutcome) {
  if (outcome === 'win') return theme.colors.success;
  if (outcome === 'loss') return theme.colors.danger;
  return theme.colors.textSecondary;
}

function outcomeShort(outcome: MatchOutcome) {
  if (outcome === 'win') return pf('outcome.winShort', 'V');
  if (outcome === 'loss') return pf('outcome.lossShort', 'P');
  return pf('outcome.drawShort', 'N');
}

function outcomeLabel(outcome: MatchOutcome) {
  if (outcome === 'win') return pf('outcome.win', 'Vittoria');
  if (outcome === 'loss') return pf('outcome.loss', 'Sconfitta');
  return pf('outcome.draw', 'Pareggio');
}

function getBadgeBackground(theme: ReturnType<typeof useAppTheme>, item: TPlayerFormMatch) {
  if (item.appearance?.isRedCard) return theme.colors.danger;
  switch (item.appearance?.status) {
    case 'starter':
      return theme.colors.accentSoft;
    case 'substitute':
      return theme.colors.glassOverlay;
    case 'sidelined':
      return theme.colors.danger;
    case 'upcoming':
      return theme.colors.warning;
    case 'bench':
    default:
      return theme.colors.border;
  }
}

function getBadgeTextColor(theme: ReturnType<typeof useAppTheme>, item: TPlayerFormMatch) {
  if (item.appearance?.isRedCard || item.appearance?.status === 'sidelined') {
    return theme.colors.white;
  }
  if (item.appearance?.status === 'upcoming') return theme.colors.black;
  return theme.colors.textPrimary;
}

function resolveMatchCardPresentation(
  item: TPlayerFormMatch,
  teamId: string | number,
  theme: ReturnType<typeof useAppTheme>,
) {
  const palette: RatingTierPalette = {
    muted: theme.colors.textMuted,
    success: theme.colors.success,
    warning: theme.colors.warning,
    info: theme.colors.info,
    danger: theme.colors.danger,
  };
  const perspectiveTeamId = item.player_team_id ?? teamId;
  const perspectiveTeamIdNum = Number(perspectiveTeamId);
  const isHome = item.home_team_id === perspectiveTeamIdNum;
  const isAway = item.away_team_id === perspectiveTeamIdNum;
  const opponent = isHome ? item.away_team : isAway ? item.home_team : item.away_team;
  const ratingColor = getRatingTierColor(item.rating ?? null, palette);
  const appearanceLabel = getAppearanceLabel(item);
  const minutesLabel = getMinutesLabel(item);
  const outcome = getMatchOutcome(item, perspectiveTeamId);
  return {
    accentColor: outcome ? outcomeColor(theme, outcome) : ratingColor,
    appearanceLabel,
    appearanceText: [appearanceLabel, minutesLabel].filter(Boolean).join(' · '),
    minutesLabel,
    opponent,
    outcome,
    ratingColor,
    ratingLabel: item.rating !== null && item.rating !== undefined ? item.rating.toFixed(1) : '-',
    scoreLabel: getScoreLabel(item),
    venueIcon: isHome ? HOME_ICON_WHITE : AWAY_ICON_WHITE,
  };
}

const noop = () => undefined;

export function MatchCard({ item, teamId, onPress }: Props) {
  const theme = useAppTheme();
  const {
    accentColor,
    appearanceLabel,
    appearanceText,
    minutesLabel,
    opponent,
    outcome,
    ratingColor,
    ratingLabel,
    scoreLabel,
    venueIcon,
  } = resolveMatchCardPresentation(item, teamId, theme);
  const handlePress = onPress ?? noop;

  const styles = StyleSheet.create({
    accentBar: {
      backgroundColor: accentColor,
      borderRadius: 3,
      bottom: theme.spacing.lg,
      left: 0,
      opacity: item.rating === null || item.rating === undefined ? 0.4 : 0.9,
      position: 'absolute',
      top: theme.spacing.lg,
      width: 3,
    },
    badge: {
      alignSelf: 'flex-start',
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      marginTop: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 3,
    },
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      marginBottom: theme.spacing.md,
      overflow: 'hidden',
    },
    cardContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      position: 'relative',
    },
    date: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.xs, fontWeight: '700' },
    datePill: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
      paddingLeft: theme.spacing.sm,
    },
    headerLeft: { alignItems: 'center', flexDirection: 'row', flex: 1, gap: theme.spacing.sm },
    headerRight: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
    logo: { height: 30, marginRight: theme.spacing.sm, width: 30 },
    logoFallback: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.md,
      height: 30,
      justifyContent: 'center',
      marginRight: theme.spacing.sm,
      width: 30,
    },
    logoFallbackText: { color: theme.colors.textPrimary, fontWeight: '700' },
    mainRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingLeft: theme.spacing.sm,
    },
    opponentInfo: { flex: 1 },
    opponentName: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.md,
      fontWeight: '600',
    },
    opponentNameRow: { alignItems: 'center', flexDirection: 'row' },
    opponentRow: { alignItems: 'center', flexDirection: 'row', flex: 1 },
    outcomeChip: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      height: 22,
      justifyContent: 'center',
      width: 22,
    },
    outcomeChipText: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xs },
    rating: { color: ratingColor, fontSize: theme.fontSizes.lg, fontWeight: '700' },
    ratingBox: {
      alignItems: 'center',
      backgroundColor: withAlpha(ratingColor, 0.14),
      borderColor: withAlpha(ratingColor, 0.32),
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      minWidth: 52,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
    },
    round: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    score: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs, fontWeight: '600' },
    time: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
    touchable: { borderRadius: theme.radius.lg },
    venueIcon: { height: 14, marginLeft: theme.spacing.md, opacity: 0.75, width: 14 },
  });

  const badgeStyle = useMemo(
    () => ({
      backgroundColor: getBadgeBackground(theme, item),
      borderColor: withAlpha(getBadgeTextColor(theme, item), 0.22),
    }),
    [item, theme],
  );
  const badgeTextStyle = useMemo(
    () => ({ color: getBadgeTextColor(theme, item), fontSize: theme.fontSizes.xs }),
    [item, theme],
  );
  const content = (
    <View style={styles.cardContent}>
      <View pointerEvents="none" style={styles.accentBar} />
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.datePill}>
            <Text style={styles.date}>{formatDate(item.date)}</Text>
            <Text style={styles.time}>{formatTime(item.date)}</Text>
          </View>
          {item.round ? (
            <Text style={styles.round} numberOfLines={1}>
              {`${pf('round.label', 'Giornata')} ${item.round}`}
            </Text>
          ) : null}
        </View>
        {outcome ? (
          <View style={styles.headerRight}>
            <View
              style={[
                styles.outcomeChip,
                { backgroundColor: withAlpha(outcomeColor(theme, outcome), 0.18) },
              ]}
              accessibilityLabel={outcomeLabel(outcome)}
            >
              <Text style={[styles.outcomeChipText, { color: outcomeColor(theme, outcome) }]}>
                {outcomeShort(outcome)}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.mainRow}>
        <View style={styles.opponentRow}>
          {opponent.logo ? (
            <Image
              source={{ uri: opponent.logo }}
              style={styles.logo}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          ) : (
            <View style={styles.logoFallback}>
              <Text style={styles.logoFallbackText}>
                {(opponent.name ?? '-').slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.opponentInfo}>
            <View style={styles.opponentNameRow}>
              <Text numberOfLines={1} style={styles.opponentName}>
                {opponent.name ?? pf('unknownTeam', 'Sconosciuto')}
              </Text>
              <Image source={venueIcon} style={styles.venueIcon} contentFit="contain" />
            </View>
          </View>
        </View>
        <View style={styles.ratingBox}>
          <Text style={styles.rating}>{ratingLabel}</Text>
          <Text style={styles.score}>{scoreLabel}</Text>
        </View>
      </View>

      {appearanceText ? (
        <View style={[styles.badge, badgeStyle]}>
          {appearanceLabel ? <Text style={badgeTextStyle}>{appearanceLabel}</Text> : null}
          {minutesLabel ? <Text style={badgeTextStyle}> · {minutesLabel}</Text> : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.card}>
      <TouchableRipple
        onPress={handlePress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityLabel={`${opponent.name ?? pf('unknownTeam', 'Sconosciuto')} ${scoreLabel} ${ratingLabel} ${appearanceText}`}
        style={styles.touchable}
        testID={`player.form.match.${item.id}`}
      >
        {content}
      </TouchableRipple>
    </View>
  );
}
