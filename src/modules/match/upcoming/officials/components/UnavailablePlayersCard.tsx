// File: src/modules/match/upcoming/officials/components/UnavailablePlayersCard.tsx
// Descrizione: Sezione "Indisponibili" con layout coerente al modulo completed formations.

import { router } from 'expo-router';
import { Ban, Plus } from 'lucide-react-native';
import React, { memo, useCallback, useMemo, useState } from 'react';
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

type CardStyles = ReturnType<typeof createStyles>;

function resolveActiveTeam(
  selected: FilterValue,
  homeCount: number,
  awayCount: number,
): FilterValue {
  if (selected === 'home' && homeCount === 0 && awayCount > 0) return 'away';
  if (selected === 'away' && awayCount === 0 && homeCount > 0) return 'home';
  return selected;
}

function resolveInitialTeam(homeCount: number, awayCount: number): FilterValue {
  if (homeCount > 0) return 'home';
  if (awayCount > 0) return 'away';
  return 'home';
}

function kindOf(player: UnavailablePlayer): UnavailabilityKind {
  return resolveUnavailabilityKind(
    player.category ?? null,
    player.type_id ?? null,
    player.type_name ?? null,
  );
}

function fallbackReason(kind: UnavailabilityKind): string {
  if (kind === 'injury') return of('unavailable.reason.injury', 'Infortunio');
  if (kind === 'suspended') return of('unavailable.reason.suspended', 'Squalificato');
  return of('unavailable.reason.unavailable', 'Indisponibile');
}

function resolveReason(player: UnavailablePlayer): string {
  const kind = kindOf(player);
  return translateUnavailabilityReason({
    typeName: player.type_name,
    category: player.category,
    kind,
    fallback: fallbackReason(kind === 'unknown' ? 'unavailable' : kind),
  });
}

const UnavailabilityBadge = memo(function UnavailabilityBadge({
  kind,
  player,
  styles,
}: {
  kind: UnavailabilityKind;
  player: UnavailablePlayer;
  styles: CardStyles;
}) {
  const theme = useAppTheme();
  if (kind === 'suspended') {
    return (
      <View
        style={[
          styles.cardBadge,
          suspensionCardColor(player.category ?? null) === 'yellow'
            ? styles.cardYellow
            : styles.cardRed,
        ]}
      />
    );
  }
  if (kind === 'injury') {
    return (
      <View style={styles.injuryBadge}>
        <Plus size={12} color={theme.colors.white} strokeWidth={3} />
      </View>
    );
  }
  return (
    <View style={styles.neutralBadge}>
      <Ban size={12} color={theme.colors.textMuted} />
    </View>
  );
});

const UnavailablePlayerRow = memo(function UnavailablePlayerRow({
  activeTeam,
  isLast,
  matchId,
  player,
  styles,
}: {
  activeTeam: FilterValue;
  isLast: boolean;
  matchId?: string | number;
  player: UnavailablePlayer;
  styles: CardStyles;
}) {
  const handlePress = useCallback(() => {
    track('Match.PreMatch.Officials.Unavailable.Player.Pressed', {
      matchId,
      playerId: player.player.id,
      team: activeTeam,
    });
    router.push(`/player/${player.player.id}`);
  }, [activeTeam, matchId, player.player.id]);
  const kind = kindOf(player);
  const dotStyle = activeTeam === 'home' ? styles.dotHome : styles.dotAway;

  return (
    <View style={[styles.playerRow, isLast && styles.playerRowLast]}>
      <View style={[styles.jersey, dotStyle]}>
        {player.player.image_path ? (
          <Image
            source={{ uri: player.player.image_path }}
            style={styles.playerThumb}
            contentFit="cover"
          />
        ) : null}
      </View>
      <TouchableRipple style={styles.playerBody} onPress={handlePress}>
        <View>
          <Text style={styles.playerName} numberOfLines={1}>
            {player.player.display_name
              ? formatPlayerName(player.player.display_name)
              : of('unavailable.unknownPlayer', 'Sconosciuto')}
          </Text>
          <Text style={styles.playerReason} numberOfLines={1}>
            {resolveReason(player)}
          </Text>
        </View>
      </TouchableRipple>
      <View style={styles.iconWrap}>
        <UnavailabilityBadge kind={kind} player={player} styles={styles} />
      </View>
    </View>
  );
});

const TeamFilterChip = memo(function TeamFilterChip({
  activeTeam,
  label,
  logo,
  onSelect,
  styles,
  team,
}: {
  activeTeam: FilterValue;
  label: string;
  logo: string | null | undefined;
  onSelect: (team: FilterValue) => void;
  styles: CardStyles;
  team: FilterValue;
}) {
  const handlePress = useCallback(() => onSelect(team), [onSelect, team]);

  return (
    <TouchableRipple
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={handlePress}
      style={[styles.filterChip, activeTeam === team && styles.filterChipActive]}
    >
      {logo ? (
        <Image source={{ uri: logo }} style={styles.filterLogo} contentFit="contain" />
      ) : (
        <View style={styles.filterEmpty} />
      )}
    </TouchableRipple>
  );
});

const UnavailablePlayersList = memo(function UnavailablePlayersList({
  activeTeam,
  error,
  loading,
  matchId,
  players,
  styles,
}: {
  activeTeam: FilterValue;
  error: string | null | undefined;
  loading: boolean | undefined;
  matchId: string | number | undefined;
  players: UnavailablePlayer[];
  styles: CardStyles;
}) {
  if (players.length === 0 && !loading && !error) {
    return (
      <View style={styles.list}>
        <Text style={styles.emptyText}>
          {of('unavailable.none', 'Nessun giocatore indisponibile')}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {players.map((player, index) => (
        <UnavailablePlayerRow
          key={String(player.player.id)}
          activeTeam={activeTeam}
          isLast={index === players.length - 1}
          matchId={matchId}
          player={player}
          styles={styles}
        />
      ))}
    </View>
  );
});

const LoadingState = memo(function LoadingState({
  hasContent,
  loading,
  styles,
}: {
  hasContent: boolean;
  loading: boolean | undefined;
  styles: CardStyles;
}) {
  const theme = useAppTheme();
  if (!loading || hasContent) return null;

  return (
    <View style={styles.stateRow}>
      <ActivityIndicator color={theme.colors.accent} size="small" />
      <Text style={styles.stateText}>
        {of('unavailable.loading', 'Caricamento indisponibili...')}
      </Text>
    </View>
  );
});

const ErrorState = memo(function ErrorState({
  error,
  hasContent,
  onRetry,
  styles,
}: {
  error: string | null | undefined;
  hasContent: boolean;
  onRetry: (() => void) | undefined;
  styles: CardStyles;
}) {
  const theme = useAppTheme();
  if (!error || hasContent) return null;

  return (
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
  );
});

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
  const initialTeam = resolveInitialTeam(home.length, away.length);
  const [selectedTeam, setSelectedTeam] = useState<FilterValue>(initialTeam);
  const activeTeam = resolveActiveTeam(selectedTeam, home.length, away.length);

  const selectedPlayers = activeTeam === 'home' ? home : away;
  const handleSelectTeam = useCallback((team: FilterValue) => setSelectedTeam(team), []);

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{of('unavailable.title', 'Indisponibili').toUpperCase()}</Text>
      </View>
      <Text style={styles.invisible}>{of('unavailable.countTitle', 'Indisponibili')}</Text>

      <View style={styles.filterRow}>
        <TeamFilterChip
          activeTeam={activeTeam}
          label={of('unavailable.filter.home', 'Casa')}
          logo={homeTeamLogo}
          onSelect={handleSelectTeam}
          styles={styles}
          team="home"
        />
        <TeamFilterChip
          activeTeam={activeTeam}
          label={of('unavailable.filter.away', 'Trasferta')}
          logo={awayTeamLogo}
          onSelect={handleSelectTeam}
          styles={styles}
          team="away"
        />
      </View>

      <UnavailablePlayersList
        activeTeam={activeTeam}
        error={error}
        loading={loading}
        matchId={matchId}
        players={selectedPlayers}
        styles={styles}
      />
      <LoadingState hasContent={hasContent} loading={loading} styles={styles} />
      <ErrorState error={error} hasContent={hasContent} onRetry={onRetry} styles={styles} />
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
