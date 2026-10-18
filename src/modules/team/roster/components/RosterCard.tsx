// File: src/modules/team/roster/components/RosterCard.tsx
// Descrizione: Card roster bold: numero di maglia in evidenza, ruolo, accento reparto; striscia distinta per l'allenatore.
// Responsabilità: Mostrare info base; naviga al profilo giocatore quando pressable.
// Utilizzo: <RosterCard player={player} />

// Import librerie di base
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ImageStyle, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { translateDetailedPosition } from '@/app/player/utils';
import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { translateCountryName } from '@/shared/i18n/country';
import { formatPlayerName } from '@/shared/utils/format';

import { tr } from '../i18n/register';
import type { Coach, Player } from '../types';
import { getRoleAccent, getRoleI18nKey, type RoleAccentPalette } from '../utils/roster';

export type RosterCardProps = { player: Player | Coach; pressable?: boolean };

const ROLE_SINGULAR_FALLBACK: Record<string, string> = {
  goalkeeper: 'Portiere',
  defender: 'Difensore',
  midfielder: 'Centrocampista',
  attacker: 'Attaccante',
};

function getRosterCardMeta(player: Player | Coach, theme: ReturnType<typeof useAppTheme>) {
  const jerseyLabel = 'jersey' in player ? player.jersey : null;
  const playerRole = 'role' in player ? player.role : null;
  const rolePalette: RoleAccentPalette = {
    GK: theme.colors.warning,
    DEF: theme.colors.info,
    MID: theme.colors.success,
    ATT: theme.colors.danger,
  };
  const roleI18nKey = getRoleI18nKey(playerRole);
  const roleLabel = roleI18nKey
    ? tr(`roleSingular.${roleI18nKey}`, ROLE_SINGULAR_FALLBACK[roleI18nKey] ?? '')
    : null;
  const detailedRoleLabel =
    'detailed_position' in player && player.detailed_position?.name
      ? translateDetailedPosition(player.detailed_position.name)
      : null;

  return {
    accentColor: getRoleAccent(playerRole, rolePalette) ?? theme.colors.borderStrong,
    accessibilityLabel: [player.display_name, jerseyLabel]
      .filter((value) => value !== null && value !== undefined && value !== '')
      .join(' '),
    countryName: translateCountryName(player.country?.name ?? ''),
    displayedRoleLabel: detailedRoleLabel || roleLabel,
    hasCountry: Boolean(player.country?.name),
    hasJersey: jerseyLabel !== null && jerseyLabel !== undefined,
    isCoach: !('jersey' in player),
    jerseyLabel,
  };
}

function navigateToPlayer(player: Player | Coach) {
  if (!player.id) {
    track('Team.Roster.Navigate.Player.Unavailable', { reason: 'missing-id' });
    return;
  }
  track('Team.Roster.Navigate.Player', { playerId: player.id });
  router.push(`/player/${player.id}`);
}

function RosterCardInteraction({
  accessibilityLabel,
  children,
  isCoach,
  isPressable,
  onPress,
  playerId,
  touchStyle,
}: {
  accessibilityLabel: string;
  children: React.ReactNode;
  isCoach: boolean;
  isPressable: boolean;
  onPress: () => void;
  playerId: Player['id'] | Coach['id'];
  touchStyle: StyleProp<ViewStyle>;
}): React.JSX.Element {
  const testID = isCoach ? 'team.roster.coach' : `team.roster.player.${playerId}`;
  if (isPressable) {
    return (
      <TouchableRipple
        accessibilityRole="button"
        accessibilityHint={tr('hint.openProfile', 'Apri il profilo del giocatore')}
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={touchStyle}
        testID={testID}
      >
        {children}
      </TouchableRipple>
    );
  }
  return (
    <View accessibilityLabel={accessibilityLabel} testID={testID}>
      {children}
    </View>
  );
}

function RosterAvatar({
  player,
  styles,
}: {
  player: Player | Coach;
  styles: {
    avatar: StyleProp<ViewStyle>;
    avatarImage: StyleProp<ImageStyle>;
    avatarWrap: StyleProp<ViewStyle>;
    captainBadge: StyleProp<ViewStyle>;
    captainText: StyleProp<TextStyle>;
  };
}): React.JSX.Element {
  return (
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
      {'captain' in player && player.captain ? (
        <View style={styles.captainBadge}>
          <Text style={styles.captainText}>{tr('captain.short', 'C')}</Text>
        </View>
      ) : null}
    </View>
  );
}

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
  const {
    accentColor,
    accessibilityLabel,
    countryName,
    displayedRoleLabel,
    hasCountry,
    hasJersey,
    isCoach,
    jerseyLabel,
  } = getRosterCardMeta(player, theme);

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
      backgroundColor: theme.colors.background,
      borderColor: theme.colors.warning,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      height: 22,
      justifyContent: 'center',
      position: 'absolute',
      right: -theme.spacing.xs,
      top: -theme.spacing.xs / 2,
      width: 22,
    },
    captainText: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.sm,
    },
    cardContent: {
      alignItems: 'center',
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.md,
      paddingLeft: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      position: 'relative',
    },
    cardInner: { borderRadius: theme.radius.md, overflow: 'hidden' },
    coachContent: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.md,
      paddingLeft: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    coachLabel: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
      marginBottom: 2,
    },
    country: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.regular,
      fontSize: theme.fontSizes.xs,
    },
    flag: {
      borderRadius: theme.radius.sm,
      height: flagSize,
      marginRight: theme.spacing.xs,
      width: flagSize,
    },
    info: { flex: 1, marginLeft: theme.spacing.md },
    jersey: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
      fontVariant: ['tabular-nums'],
      marginLeft: theme.spacing.sm,
      minWidth: theme.spacing['2xl'],
      textAlign: 'right',
    },
    metaRow: { alignItems: 'center', flexDirection: 'row', marginTop: theme.spacing.xs },
    metaSep: { color: theme.colors.textMuted, marginHorizontal: theme.spacing.xs },
    name: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    resultBorder: {
      borderRadius: 3,
      bottom: theme.spacing.sm,
      left: 0,
      position: 'absolute',
      top: theme.spacing.sm,
      width: 3,
    },
    roleLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    touch: { borderRadius: theme.radius.md },
  });

  const onPress = () => navigateToPlayer(player);

  const avatar = <RosterAvatar player={player} styles={styles} />;

  const countryNode = hasCountry ? (
    <>
      {player.country?.flag_image ? (
        <Image
          source={{ uri: player.country.flag_image }}
          style={styles.flag}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      ) : null}
      <Text style={styles.country}>{countryName}</Text>
    </>
  ) : null;

  const coachContent = (
    <View style={styles.coachContent}>
      {avatar}
      <View style={styles.info}>
        <Text style={styles.coachLabel}>{tr('coach.label', 'Allenatore').toUpperCase()}</Text>
        <Text style={styles.name}>{formatPlayerName(player.display_name)}</Text>
      </View>
      {countryNode ? <View style={styles.metaRow}>{countryNode}</View> : null}
    </View>
  );

  const playerContent = (
    <View style={styles.cardContent}>
      <View style={[styles.resultBorder, { backgroundColor: accentColor }]} />
      {avatar}
      <View style={styles.info}>
        <Text style={styles.name}>{formatPlayerName(player.display_name)}</Text>
        {displayedRoleLabel || countryNode ? (
          <View style={styles.metaRow}>
            {displayedRoleLabel ? <Text style={styles.roleLabel}>{displayedRoleLabel}</Text> : null}
            {displayedRoleLabel && countryNode ? <Text style={styles.metaSep}>·</Text> : null}
            {countryNode}
          </View>
        ) : null}
      </View>
      {hasJersey ? (
        <Text style={[styles.jersey, { color: accentColor }]}>{`${jerseyLabel}`}</Text>
      ) : null}
    </View>
  );

  const content = isCoach ? coachContent : playerContent;

  // Render JSX
  return (
    <Surface style={styles.card} elevation={0}>
      <View style={styles.cardInner}>
        <RosterCardInteraction
          accessibilityLabel={accessibilityLabel}
          isCoach={isCoach}
          isPressable={isPressable}
          onPress={onPress}
          playerId={player.id}
          touchStyle={styles.touch}
        >
          {content}
        </RosterCardInteraction>
      </View>
    </Surface>
  );
}
