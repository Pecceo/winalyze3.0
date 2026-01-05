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
import { translateCountryName } from '@/shared/i18n/country';
import { formatPlayerName } from '@/shared/utils/format';

import { rosterTokens as tokens } from '../constants/ui';
import { tr } from '../i18n/register';
import type { Coach, Player } from '../types';

export type RosterCardProps = { player: Player | Coach; pressable?: boolean };

// Nome e ruolo: RosterCard — card presentazionale per giocatore o allenatore.
// Quando viene usata: nelle liste del roster.
// Note tecniche: usa router per navigare; traccia evento analytics.
export function RosterCard({ player, pressable = true }: RosterCardProps) {
  const isPressable = pressable === true;
  const jerseyLabel = 'jersey' in player ? player.jersey : null;
  const accessibilityLabel = [player.display_name, jerseyLabel]
    .filter((value) => value !== null && value !== undefined && value !== '')
    .join(' ');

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

  // Render JSX
  return (
    <Surface style={styles.card} elevation={2}>
      <View style={styles.cardInner}>
        {isPressable ? (
          <TouchableRipple
            accessibilityRole="button"
            accessibilityHint={tr('hint.openProfile', 'Apri il profilo del giocatore')}
            accessibilityLabel={accessibilityLabel}
            onPress={onPress}
            style={styles.touch}
          >
            <View style={styles.cardContent}>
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

              <View style={styles.info}>
                <View style={styles.rowCenter}>
                  <Text style={styles.name}>{formatPlayerName(player.display_name)}</Text>
                  {'captain' in player && player.captain && (
                    <View style={styles.captainBadge}>
                      <Text style={styles.captainText}>{'C'}</Text>
                    </View>
                  )}
                </View>
                <View style={[styles.rowCenter, { marginTop: tokens.spacing.xs }]}>
                  {player.country?.flag_image ? (
                    <Image
                      source={{ uri: player.country.flag_image }}
                      style={styles.flag}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  ) : null}
                  <Text style={styles.country}>
                    {translateCountryName(player.country?.name ?? '')}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableRipple>
        ) : (
          <View style={styles.cardContent}>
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

            <View style={styles.info}>
              <View style={styles.rowCenter}>
                <Text style={styles.name}>{formatPlayerName(player.display_name)}</Text>
                {'captain' in player && player.captain && (
                  <View style={styles.captainBadge}>
                    <Text style={styles.captainText}>{'C'}</Text>
                  </View>
                )}
              </View>
              <View style={[styles.rowCenter, { marginTop: tokens.spacing.xs }]}>
                {player.country?.flag_image ? (
                  <Image
                    source={{ uri: player.country.flag_image }}
                    style={styles.flag}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : null}
                <Text style={styles.country}>
                  {translateCountryName(player.country?.name ?? '')}
                </Text>
              </View>
            </View>
          </View>
        )}
      </View>
    </Surface>
  );
}

// Stili
const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    backgroundColor: tokens.colors.avatarBg,
    borderRadius: tokens.sizes.radius,
    height: tokens.sizes.avatar,
    justifyContent: 'center',
    overflow: 'hidden',
    width: tokens.sizes.avatar,
  },
  avatarImage: { height: '100%', width: '100%' },
  captainBadge: {
    backgroundColor: tokens.colors.badgeBg,
    borderRadius: 4,
    marginLeft: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  captainText: { color: tokens.colors.badgeText, fontSize: 12, fontWeight: 'bold' },
  card: {
    backgroundColor: tokens.colors.cardBg,
    borderRadius: tokens.sizes.radius,
    elevation: 2,
    marginBottom: tokens.spacing.md,
  },
  cardInner: {
    borderRadius: tokens.sizes.radius,
    overflow: 'hidden',
  },
  cardContent: {
    alignItems: 'center',
    flexDirection: 'row',
    padding: tokens.spacing.md,
  },
  country: { color: tokens.colors.textMuted, fontSize: 12 },
  flag: { borderRadius: 8, height: tokens.sizes.flag, marginRight: 6, width: tokens.sizes.flag },
  info: { flex: 1, marginLeft: tokens.spacing.md },
  name: { color: tokens.colors.textPrimary, fontSize: 16, fontWeight: 'bold' },
  rowCenter: { alignItems: 'center', flexDirection: 'row' },
  touch: { borderRadius: tokens.sizes.radius },
});
