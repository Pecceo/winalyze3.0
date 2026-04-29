// File: src/modules/team/roster/components/RosterCard.tsx
// Descrizione: Card roster per giocatori/allenatore con foto, nome, badge capitano e paese.
// Responsabilità: Mostrare info base; naviga al profilo giocatore quando pressable.
// Utilizzo: <RosterCard player={player} />

// Import librerie di base
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';
import { translateCountryName } from '@/shared/i18n/country';
import { formatPlayerName } from '@/shared/utils/format';

import { tr } from '../i18n/register';
import type { Coach, Player } from '../types';

export type RosterCardProps = { player: Player | Coach; pressable?: boolean };

// Nome e ruolo: RosterCard — card presentazionale per giocatore o allenatore.
// Quando viene usata: nelle liste del roster.
// Note tecniche: usa router per navigare; traccia evento analytics.
export function RosterCard({ player, pressable = true }: RosterCardProps) {
  const theme = useAppTheme();
  const avatarSize = theme.spacing['6xl'] + theme.spacing.xs;
  const ringPadding = Math.max(2, Math.round(theme.spacing.xs / 2));
  const avatarInnerSize = avatarSize - ringPadding * 2;
  const flagSize = theme.spacing.md + theme.spacing.xs;
  const isPressable = pressable === true;
  const jerseyLabel = 'jersey' in player ? player.jersey : null;
  const hasJersey = jerseyLabel !== null && jerseyLabel !== undefined;
  const isCoach = !('jersey' in player);
  const accessibilityLabel = [player.display_name, jerseyLabel]
    .filter((value) => value !== null && value !== undefined && value !== '')
    .join(' ');

  const styles = StyleSheet.create({
    avatar: {
      alignItems: 'center',
      backgroundColor: theme.colors.white,
      borderRadius: avatarSize / 2,
      height: avatarSize,
      justifyContent: 'center',
      overflow: 'hidden',
      padding: ringPadding,
      width: avatarSize,
    },
    avatarImage: {
      borderRadius: avatarInnerSize / 2,
      height: avatarInnerSize,
      width: avatarInnerSize,
    },
    avatarWrap: { position: 'relative' },
    captainBadge: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.warning,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      bottom: -theme.spacing.xs,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: 2,
      position: 'absolute',
      right: -theme.spacing.xs,
    },
    captainText: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
    },
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.md,
    },
    cardContent: {
      alignItems: 'center',
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    cardInner: {
      borderRadius: theme.radius.md,
      overflow: 'hidden',
    },
    coachLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
      marginBottom: theme.spacing.xs,
    },
    country: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.regular,
      fontSize: theme.fontSizes.xs,
    },
    countryRow: { alignItems: 'center', flexDirection: 'row', marginTop: theme.spacing.xs },
    flag: {
      borderRadius: theme.radius.sm,
      height: flagSize,
      marginRight: theme.spacing.xs,
      width: flagSize,
    },
    info: { flex: 1, marginLeft: theme.spacing.md },
    jersey: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginLeft: theme.spacing.sm,
    },
    name: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    rowCenter: { alignItems: 'center', flexDirection: 'row' },
    touch: { borderRadius: theme.radius.md },
  });

  // Handlers
  function onPress() {
    if (!isPressable) return;
    if (!player.id) {
      track('Team.Roster.Navigate.Player.Unavailable', { reason: 'missing-id' });
      return;
    }
    track('Team.Roster.Navigate.Player', { playerId: player.id });
    router.push(`/player/${player.id}`);
  }

  const content = (
    <View style={styles.cardContent}>
      <View style={styles.avatarWrap}>
        <View style={styles.avatar}>
          {player.image_path ? (
            <Image
              source={{ uri: player.image_path }}
              style={styles.avatarImage}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : null}
        </View>
        {'captain' in player && player.captain && (
          <View style={styles.captainBadge}>
            <Text style={styles.captainText}>{tr('captain.short', 'C')}</Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        {isCoach ? (
          <Text style={styles.coachLabel}>{tr('coach.label', 'Allenatore').toUpperCase()}</Text>
        ) : null}
        <View style={styles.rowCenter}>
          <Text style={styles.name}>{formatPlayerName(player.display_name)}</Text>
          {hasJersey ? <Text style={styles.jersey}>{`#${jerseyLabel}`}</Text> : null}
        </View>
        <View style={styles.countryRow}>
          {player.country?.flag_image ? (
            <Image
              source={{ uri: player.country.flag_image }}
              style={styles.flag}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : null}
          <Text style={styles.country}>{translateCountryName(player.country?.name ?? '')}</Text>
        </View>
      </View>
    </View>
  );

  const inner = isPressable ? (
    <TouchableRipple
      accessibilityRole="button"
      accessibilityHint={tr('hint.openProfile', 'Apri il profilo del giocatore')}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.touch}
      testID={isCoach ? 'team.roster.coach' : `team.roster.player.${player.id}`}
    >
      {content}
    </TouchableRipple>
  ) : (
    <View
      accessibilityLabel={accessibilityLabel}
      testID={isCoach ? 'team.roster.coach' : `team.roster.player.${player.id}`}
    >
      {content}
    </View>
  );

  // Render JSX
  return (
    <Surface style={styles.card} elevation={0}>
      <View style={styles.cardInner}>{inner}</View>
    </Surface>
  );
}
