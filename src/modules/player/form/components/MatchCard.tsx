// File: src/modules/player/form/components/MatchCard.tsx
// Descrizione: Card UI per una singola partita nel form del giocatore, stile team-matches.
// Responsabilità: Mostrare info match + rating + stato presenze.

import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';
import { AWAY_ICON_WHITE, HOME_ICON_WHITE } from '@/shared/assets/images';

import { pf } from '../i18n/register';
import type { TPlayerFormMatch } from '../services/schemas';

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

function getRatingColor(theme: ReturnType<typeof useAppTheme>, rating?: number | null) {
  if (rating === null || rating === undefined) return theme.colors.textMuted;
  if (rating >= 8.5) return theme.colors.success;
  if (rating >= 7.0) return theme.colors.warning;
  if (rating >= 6.0) return theme.colors.info;
  if (rating > 0) return theme.colors.danger;
  return theme.colors.textMuted;
}

export function MatchCard({ item, teamId, onPress }: Props) {
  const theme = useAppTheme();
  const isHome = item.home_team_id === Number(teamId);
  const opponent = isHome ? item.away_team : item.home_team;
  const venueIcon = isHome ? HOME_ICON_WHITE : AWAY_ICON_WHITE;
  const ratingColor = getRatingColor(theme, item.rating ?? null);
  const ratingLabel =
    item.rating !== null && item.rating !== undefined ? item.rating.toFixed(1) : '-';
  const appearanceLabel = getAppearanceLabel(item);
  const isRed = item.appearance?.isRedCard;
  const handlePress = onPress ?? (() => undefined);

  const styles = StyleSheet.create({
    badge: {
      alignSelf: 'flex-start',
      borderRadius: theme.radius.sm,
      marginTop: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    badgeNegative: { backgroundColor: theme.colors.danger },
    badgeNeutral: { backgroundColor: theme.colors.border },
    badgeText: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.xs },
    card: {
      backgroundColor: theme.colors.transparent,
      marginBottom: theme.spacing.sm,
    },
    cardContent: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      position: 'relative',
    },
    date: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm, fontWeight: '700' },
    dateRow: { alignItems: 'center', flexDirection: 'row' },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xs,
    },
    headerLeft: { flex: 1, marginRight: theme.spacing.sm },
    headerRight: { alignItems: 'flex-end', justifyContent: 'center' },
    logo: { height: 24, marginRight: theme.spacing.sm, width: 24 },
    logoFallback: {
      alignItems: 'center',
      backgroundColor: theme.colors.border,
      height: 24,
      justifyContent: 'center',
      marginRight: theme.spacing.sm,
      width: 24,
    },
    logoFallbackText: { color: theme.colors.textPrimary, fontWeight: '700' },
    mainRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    opponentInfo: { flex: 1 },
    opponentName: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.md,
      fontWeight: '600',
    },
    opponentNameRow: { alignItems: 'center', flexDirection: 'row' },
    opponentRow: { alignItems: 'center', flexDirection: 'row', flex: 1 },
    rating: { color: ratingColor, fontSize: theme.fontSizes.lg, fontWeight: '700' },
    round: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    time: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs, marginLeft: 8 },
    touchable: { borderRadius: 0 },
    venueIcon: { height: 14, marginLeft: theme.spacing.md, width: 14 },
  });

  const content = (
    <View style={styles.cardContent}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.dateRow}>
            <Text style={styles.date}>{formatDate(item.date)}</Text>
            <Text style={styles.time}>{formatTime(item.date)}</Text>
          </View>
        </View>
        {item.round ? (
          <View style={styles.headerRight}>
            <Text style={styles.round}>
              {pf('round.label', 'Round')} {item.round}
            </Text>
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
        <Text style={styles.rating}>{ratingLabel}</Text>
      </View>

      {appearanceLabel ? (
        <View style={[styles.badge, isRed ? styles.badgeNegative : styles.badgeNeutral]}>
          <Text style={styles.badgeText}>{appearanceLabel}</Text>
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
        accessibilityLabel={`${opponent.name ?? pf('unknownTeam', 'Sconosciuto')} ${ratingLabel}`}
        style={styles.touchable}
        testID={`player.form.match.${item.id}`}
      >
        {content}
      </TouchableRipple>
    </View>
  );
}
