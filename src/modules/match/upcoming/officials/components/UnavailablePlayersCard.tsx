// File: src/modules/match/upcoming/officials/components/UnavailablePlayersCard.tsx
// Descrizione: Sezione "Indisponibili" con layout coerente al modulo completed formations.

import { router } from 'expo-router';
import { Ban, Plus } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button, TouchableRipple } from 'react-native-paper';

import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { formatPlayerName } from '@/shared/utils/format';

import { of } from '../i18n/register';
import type { UnavailablePlayer } from '../types';
import {
  resolveUnavailabilityKind,
  suspensionCardColor,
  type UnavailabilityKind,
} from '../utils/icons';
import { translateUnavailabilityReason } from '../utils/unavailabilityReason';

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

type FilterValue = 'home' | 'away';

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
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const total = (home?.length ?? 0) + (away?.length ?? 0);
  const hasContent = total > 0;
  const initialTeam: FilterValue =
    (home?.length ?? 0) > 0 ? 'home' : (away?.length ?? 0) > 0 ? 'away' : 'home';
  const [selectedTeam, setSelectedTeam] = useState<FilterValue>(initialTeam);

  useEffect(() => {
    if (selectedTeam === 'home' && home.length === 0 && away.length > 0) {
      setSelectedTeam('away');
      return;
    }
    if (selectedTeam === 'away' && away.length === 0 && home.length > 0) {
      setSelectedTeam('home');
    }
  }, [away.length, home.length, selectedTeam]);

  const unknownPlayer = of('unavailable.unknownPlayer', 'Sconosciuto');
  const unknownReason = of('unavailable.defaultReason', 'Indisponibile');
  const selectedPlayers = selectedTeam === 'home' ? home : away;
  const dotStyle = selectedTeam === 'home' ? styles.dotHome : styles.dotAway;

  const fallbackReason = (kind: UnavailabilityKind) => {
    switch (kind) {
      case 'injury':
        return of('unavailable.reason.injury', 'Infortunio');
      case 'suspended':
        return of('unavailable.reason.suspended', 'Squalificato');
      case 'unavailable':
        return of('unavailable.reason.unavailable', 'Indisponibile');
      default:
        return unknownReason;
    }
  };

  const kindOf = (player: UnavailablePlayer): UnavailabilityKind =>
    resolveUnavailabilityKind(
      player.category ?? null,
      player.type_id ?? null,
      player.type_name ?? null,
    );

  const resolveReason = (player: UnavailablePlayer) => {
    const kind = kindOf(player);
    const fallback = fallbackReason(kind === 'unknown' ? 'unavailable' : kind);
    return translateUnavailabilityReason({
      typeName: player.type_name,
      category: player.category,
      kind,
      fallback,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{of('unavailable.title', 'Indisponibili').toUpperCase()}</Text>
      </View>
      <Text style={styles.invisible}>{of('unavailable.countTitle', 'Indisponibili')}</Text>

      <View style={styles.filterRow}>
        <TouchableRipple
          accessibilityRole="button"
          accessibilityLabel={of('unavailable.filter.home', 'Casa')}
          onPress={() => setSelectedTeam('home')}
          style={[styles.filterChip, selectedTeam === 'home' && styles.filterChipActive]}
        >
          {homeTeamLogo ? (
            <Image source={{ uri: homeTeamLogo }} style={styles.filterLogo} contentFit="contain" />
          ) : (
            <View style={styles.filterEmpty} />
          )}
        </TouchableRipple>
        <TouchableRipple
          accessibilityRole="button"
          accessibilityLabel={of('unavailable.filter.away', 'Trasferta')}
          onPress={() => setSelectedTeam('away')}
          style={[styles.filterChip, selectedTeam === 'away' && styles.filterChipActive]}
        >
          {awayTeamLogo ? (
            <Image source={{ uri: awayTeamLogo }} style={styles.filterLogo} contentFit="contain" />
          ) : (
            <View style={styles.filterEmpty} />
          )}
        </TouchableRipple>
      </View>

      <View style={styles.list}>
        {selectedPlayers.map((player, index) => (
          <View
            key={
              player.player?.id ? String(player.player.id) : `unavailable-${selectedTeam}-${index}`
            }
            style={[styles.playerRow, index === selectedPlayers.length - 1 && styles.playerRowLast]}
          >
            <View style={[styles.jersey, dotStyle]}>
              {player.player.image_path ? (
                <Image
                  source={{ uri: player.player.image_path }}
                  style={styles.playerThumb}
                  contentFit="cover"
                />
              ) : null}
            </View>

            <TouchableRipple
              style={styles.playerBody}
              onPress={() => {
                track('Match.PreMatch.Officials.Unavailable.Player.Pressed', {
                  matchId,
                  playerId: player.player.id,
                  team: selectedTeam,
                });
                router.push(`/player/${player.player.id}`);
              }}
            >
              <View>
                <Text style={styles.playerName} numberOfLines={1}>
                  {player.player.display_name
                    ? formatPlayerName(player.player.display_name)
                    : unknownPlayer}
                </Text>
                <Text style={styles.playerReason} numberOfLines={1}>
                  {resolveReason(player)}
                </Text>
              </View>
            </TouchableRipple>

            <View style={styles.iconWrap}>
              {kindOf(player) === 'suspended' ? (
                <View
                  style={[
                    styles.cardBadge,
                    suspensionCardColor(player.category ?? null) === 'yellow'
                      ? styles.cardYellow
                      : styles.cardRed,
                  ]}
                />
              ) : kindOf(player) === 'injury' ? (
                <View style={styles.injuryBadge}>
                  <Plus size={12} color={theme.colors.white} strokeWidth={3} />
                </View>
              ) : (
                <View style={styles.neutralBadge}>
                  <Ban size={12} color={theme.colors.textMuted} />
                </View>
              )}
            </View>
          </View>
        ))}

        {selectedPlayers.length === 0 && !loading && !error ? (
          <Text style={styles.emptyText}>
            {of('unavailable.none', 'Nessun giocatore indisponibile')}
          </Text>
        ) : null}
      </View>

      {loading && !hasContent ? (
        <View style={styles.stateRow}>
          <ActivityIndicator color={theme.colors.accent} size="small" />
          <Text style={styles.stateText}>
            {of('unavailable.loading', 'Caricamento indisponibili...')}
          </Text>
        </View>
      ) : null}

      {error && !hasContent ? (
        <View style={styles.stateRow}>
          <Text style={styles.stateText}>{of('error.generic', 'Si è verificato un errore')}</Text>
          {onRetry ? (
            <Button
              mode="contained"
              onPress={onRetry}
              style={styles.retryBtn}
              contentStyle={styles.retryContent}
              labelStyle={styles.retryText}
              buttonColor={theme.colors.accent}
              textColor={theme.colors.black}
            >
              {t('common.retry', 'Riprova')}
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) => {
  const dotSize = Math.max(theme.spacing['3xl'], 32);
  const baseSize = theme.spacing['5xl'] ?? theme.spacing.xl * 2;
  const buttonSize = Math.round(baseSize + theme.spacing.xl);
  const logoSize = Math.round(baseSize * 0.85);
  const surface = theme.colors.surface ?? theme.colors.surfaceAlt ?? theme.colors.transparent;
  return {
    container: { backgroundColor: theme.colors.transparent, padding: theme.spacing.lg },
    emptyText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    filterChip: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      height: buttonSize,
      justifyContent: 'center',
      padding: 0,
      width: buttonSize,
    },
    filterChipActive: { borderColor: theme.colors.success, borderWidth: 2 },
    filterEmpty: { height: 0, width: 0 },
    filterLogo: { height: logoSize, width: logoSize },
    filterRow: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      justifyContent: 'center',
      marginBottom: theme.spacing.md,
    },
    iconWrap: { marginLeft: theme.spacing.sm },
    invisible: { height: 0, opacity: 0, position: 'absolute' },
    jersey: {
      alignItems: 'center',
      backgroundColor: surface,
      borderRadius: dotSize / 2,
      borderWidth: 2,
      height: dotSize,
      justifyContent: 'center',
      marginRight: theme.spacing.sm,
      width: dotSize,
    },
    dotAway: { borderColor: theme.colors.danger },
    dotHome: { borderColor: theme.colors.info },
    list: { gap: theme.spacing.xs },
    playerBody: { flex: 1 },
    playerName: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    playerReason: {
      color: theme.colors.textSecondary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
    },
    playerRow: {
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      paddingVertical: theme.spacing.sm,
    },
    playerRowLast: {
      borderBottomWidth: 0,
    },
    playerThumb: {
      borderRadius: dotSize / 2,
      height: '100%',
      width: '100%',
    },
    retryBtn: {
      borderRadius: theme.radius.md,
      marginLeft: theme.spacing.sm,
    },
    retryContent: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    retryText: { color: theme.colors.black, fontFamily: theme.fonts.bold },
    stateRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: theme.spacing.md,
    },
    cardBadge: { borderRadius: 3, height: 22, width: 15 },
    cardRed: { backgroundColor: theme.colors.danger },
    cardYellow: { backgroundColor: theme.colors.warning },
    injuryBadge: {
      alignItems: 'center',
      backgroundColor: theme.colors.danger,
      borderRadius: 11,
      height: 22,
      justifyContent: 'center',
      width: 22,
    },
    neutralBadge: {
      alignItems: 'center',
      backgroundColor: surface,
      borderColor: theme.colors.border,
      borderRadius: 11,
      borderWidth: 1,
      height: 22,
      justifyContent: 'center',
      width: 22,
    },
    stateText: { color: theme.colors.textSecondary, marginLeft: theme.spacing.xs },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      textAlign: 'center',
    },
    titleRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'center',
      marginBottom: theme.spacing.md,
    },
  } as const;
};
