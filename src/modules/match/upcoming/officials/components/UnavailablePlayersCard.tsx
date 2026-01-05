/* eslint-disable react-native/no-inline-styles, react-native/no-color-literals */
// File: src/modules/match/upcoming/officials/components/UnavailablePlayersCard.tsx
// Descrizione: Sezione "INDISPONIBILI" con layout identico al legacy upcoming.

import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Button, Surface, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { EventIcon } from '@/shared/components/EventIcon';

// Import stili o tema
import {
  OFFICIALS_COLORS,
  OFFICIALS_DIMENSIONS,
  OFFICIALS_SPACING,
  OFFICIALS_TYPO,
} from '../constants/ui';
import { of } from '../i18n/register';
import type { UnavailablePlayer } from '../types';
import { getUnavailabilityIcon } from '../utils/icons';

type Props = {
  matchId?: string | number;
  homeTeamLogo?: string | null;
  awayTeamLogo?: string | null;
  home: UnavailablePlayer[];
  away: UnavailablePlayer[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
};

// Nome e ruolo: UnavailablePlayersCard — lista assenti (casa/trasferta) pre-match.
// Quando viene usata: tab Officials del pre-match.
// Note tecniche: layout legacy, token UI centralizzati, icone EventIcon.
export function UnavailablePlayersCard({
  matchId,
  homeTeamLogo,
  awayTeamLogo,
  home,
  away,
  loading,
  error,
  onRetry,
}: Props) {
  const total = (home?.length ?? 0) + (away?.length ?? 0);
  const hasContent = total > 0;
  if (!hasContent && !loading && !error) return null;

  const unknownPlayer = of('unavailable.unknownPlayer', 'Sconosciuto');
  const unknownReason = of('unavailable.defaultReason', 'Indisponibile');
  const unknownJersey = of('unavailable.unknownJersey', '?');

  return (
    <Surface style={styles.container} elevation={1}>
      <Text style={styles.title}>
        {of('unavailable.title', 'Indisponibili').toUpperCase()}
      </Text>
      <Text style={styles.invisible}>
        {of('unavailable.countTitle', 'Assenti')} ({total})
      </Text>

      <View style={styles.columns}>
        <View style={[styles.column, styles.columnHome]}>
          <View style={styles.logoWrap}>
            <Image
              source={{ uri: homeTeamLogo ?? undefined }}
              style={styles.logo}
              contentFit="contain"
            />
          </View>

          {home.map((player, index) => (
            <View
              key={String(player.player.id)}
              style={[
                styles.playerRow,
                { borderBottomWidth: index < home.length - 1 ? OFFICIALS_DIMENSIONS.dividerWidth : 0 },
              ]}
            >
              <View style={[styles.jersey, styles.jerseyHome]}>
                <Text style={styles.jerseyText}>{player.player.jersey ?? unknownJersey}</Text>
              </View>

              <TouchableRipple
                style={styles.playerBody}
                onPress={() => {
                  track('Match.PreMatch.Officials.Unavailable.Player.Pressed', {
                    matchId,
                    playerId: player.player.id,
                    team: 'home',
                  });
                  router.push(`/player/${player.player.id}`);
                }}
              >
                <View>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {player.player.display_name ?? unknownPlayer}
                  </Text>
                  <Text style={styles.playerReason} numberOfLines={1}>
                    {player.type_name ?? unknownReason}
                  </Text>
                </View>
              </TouchableRipple>

              <View style={styles.iconWrap}>
                <EventIcon
                  typeId={getUnavailabilityIcon(player.type_id ?? undefined) ?? 23}
                  size="small"
                />
              </View>
            </View>
          ))}

          {home.length === 0 && !loading && !error && (
            <Text style={styles.emptyText}>
              {of('unavailable.none', 'Nessun giocatore indisponibile')}
            </Text>
          )}
        </View>

        <View style={styles.divider} />

        <View style={[styles.column, styles.columnAway]}>
          <View style={styles.logoWrap}>
            <Image
              source={{ uri: awayTeamLogo ?? undefined }}
              style={styles.logo}
              contentFit="contain"
            />
          </View>

          {away.map((player, index) => (
            <View
              key={String(player.player.id)}
              style={[
                styles.playerRow,
                { borderBottomWidth: index < away.length - 1 ? OFFICIALS_DIMENSIONS.dividerWidth : 0 },
              ]}
            >
              <View style={[styles.jersey, styles.jerseyAway]}>
                <Text style={styles.jerseyText}>{player.player.jersey ?? unknownJersey}</Text>
              </View>

              <TouchableRipple
                style={styles.playerBody}
                onPress={() => {
                  track('Match.PreMatch.Officials.Unavailable.Player.Pressed', {
                    matchId,
                    playerId: player.player.id,
                    team: 'away',
                  });
                  router.push(`/player/${player.player.id}`);
                }}
              >
                <View>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {player.player.display_name ?? unknownPlayer}
                  </Text>
                  <Text style={styles.playerReason} numberOfLines={1}>
                    {player.type_name ?? unknownReason}
                  </Text>
                </View>
              </TouchableRipple>

              <View style={styles.iconWrap}>
                <EventIcon
                  typeId={getUnavailabilityIcon(player.type_id ?? undefined) ?? 23}
                  size="small"
                />
              </View>
            </View>
          ))}

          {away.length === 0 && !loading && !error && (
            <Text style={styles.emptyText}>
              {of('unavailable.none', 'Nessun giocatore indisponibile')}
            </Text>
          )}
        </View>
      </View>

      {loading && !hasContent ? (
        <View style={styles.stateRow}>
          <ActivityIndicator color={OFFICIALS_COLORS.accent} size="small" />
          <Text style={styles.stateText}>
            {of('unavailable.loading', 'Caricamento indisponibili...')}
          </Text>
        </View>
      ) : null}

      {error && !hasContent ? (
        <View style={styles.stateRow}>
          <Text style={styles.stateText}>
            {of('error.generic', 'Si è verificato un errore')}
          </Text>
          {onRetry ? (
            <Button
              mode="contained"
              onPress={onRetry}
              style={styles.retryBtn}
              contentStyle={styles.retryContent}
              labelStyle={styles.retryText}
              buttonColor={OFFICIALS_COLORS.accent}
              textColor={OFFICIALS_COLORS.shadow}
            >
              {t('common.retry', 'Riprova')}
            </Button>
          ) : null}
        </View>
      ) : null}
    </Surface>
  );
}

const styles = StyleSheet.create({
  column: { flex: 1 },
  columnAway: { paddingLeft: OFFICIALS_SPACING.sm },
  columnHome: { paddingRight: OFFICIALS_SPACING.sm },
  columns: { flex: 1, flexDirection: 'row' },
  container: { backgroundColor: OFFICIALS_COLORS.background, padding: OFFICIALS_SPACING.lg },
  divider: {
    backgroundColor: OFFICIALS_COLORS.divider,
    marginHorizontal: OFFICIALS_SPACING.sm,
    width: OFFICIALS_DIMENSIONS.dividerWidth,
  },
  emptyText: {
    color: OFFICIALS_COLORS.textSecondary,
    fontSize: OFFICIALS_TYPO.player,
    textAlign: 'center',
  },
  iconWrap: { marginLeft: OFFICIALS_SPACING.sm },
  invisible: { height: 0, opacity: 0, position: 'absolute' },
  jersey: {
    alignItems: 'center',
    borderRadius: OFFICIALS_DIMENSIONS.unavailableJerseyRadius,
    height: OFFICIALS_DIMENSIONS.unavailableJerseySize,
    justifyContent: 'center',
    marginRight: OFFICIALS_SPACING.sm,
    width: OFFICIALS_DIMENSIONS.unavailableJerseySize,
  },
  jerseyAway: { backgroundColor: OFFICIALS_COLORS.away },
  jerseyHome: { backgroundColor: OFFICIALS_COLORS.home },
  jerseyText: { color: OFFICIALS_COLORS.badgeText, fontSize: OFFICIALS_TYPO.jersey, fontWeight: 'bold' },
  logo: {
    backgroundColor: 'transparent',
    borderRadius: OFFICIALS_DIMENSIONS.teamLogoRadius,
    height: OFFICIALS_DIMENSIONS.teamLogo,
    width: OFFICIALS_DIMENSIONS.teamLogo,
  },
  logoWrap: { alignItems: 'center', marginBottom: OFFICIALS_SPACING.md },
  playerBody: { flex: 1 },
  playerName: { color: OFFICIALS_COLORS.textPrimary, fontSize: OFFICIALS_TYPO.value, fontWeight: '500' },
  playerReason: {
    color: OFFICIALS_COLORS.textSecondary,
    fontSize: OFFICIALS_TYPO.micro,
    marginTop: OFFICIALS_SPACING.xs,
  },
  playerRow: {
    alignItems: 'center',
    borderBottomColor: OFFICIALS_COLORS.divider,
    flexDirection: 'row',
    paddingVertical: OFFICIALS_SPACING.sm,
  },
  retryBtn: {
    borderRadius: OFFICIALS_DIMENSIONS.buttonRadius,
    marginLeft: OFFICIALS_SPACING.sm,
  },
  retryContent: {
    paddingHorizontal: OFFICIALS_SPACING.md,
    paddingVertical: OFFICIALS_SPACING.xs,
  },
  retryText: { color: OFFICIALS_COLORS.shadow, fontWeight: '700' },
  stateRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: OFFICIALS_SPACING.md,
  },
  stateText: { color: OFFICIALS_COLORS.textSecondary, marginLeft: OFFICIALS_SPACING.xs },
  title: {
    color: OFFICIALS_COLORS.textPrimary,
    fontSize: OFFICIALS_TYPO.heading,
    fontWeight: 'bold',
    marginBottom: OFFICIALS_SPACING.lg,
    textAlign: 'center',
  },
});
