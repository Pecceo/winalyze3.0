// File: src/modules/match/upcoming/officials/components/OfficialFormationsCard.tsx
// Descrizione: Lavagna formazioni pre-partita, graficamente coerente con il modulo completed formations
//   (campo a fasce d'erba + linee, PlayerDot con foto/numero/capitano identici).
// Responsabilità: Componente presentazionale interattivo (nessuna logica dati).

import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ImageStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { formatPlayerName } from '@/shared/utils/format';

import { of } from '../i18n/register';
import type { PlayerView } from '../types';

// Verdi del manto erboso (fasce alternate), identici a completed/formations/FormationField.
const PITCH_DARK = '#0b2c1e';
const PITCH_STRIPE = '#0f3b28';
const BANDS = 8;

type MarkSet = Set<string> | undefined;

type Props = {
  isOfficialLineup?: boolean;
  title?: string;
  homePlayers: PlayerView[];
  awayPlayers: PlayerView[];
  homeFormation: string;
  awayFormation: string;
  homeTeamLogo?: string | null;
  awayTeamLogo?: string | null;
  onPlayerPress: (playerId: string | number) => void;
  homeUnavailableIds?: MarkSet;
  awayUnavailableIds?: MarkSet;
  homeReplacedIds?: MarkSet;
  awayReplacedIds?: MarkSet;
};

export function OfficialFormationsCard({
  title,
  homePlayers,
  awayPlayers,
  homeFormation,
  awayFormation,
  homeTeamLogo,
  awayTeamLogo,
  onPlayerPress,
  homeUnavailableIds,
  awayUnavailableIds,
  homeReplacedIds,
  awayReplacedIds,
}: Props) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      <View style={styles.field}>
        <View pointerEvents="none" style={styles.turf}>
          {Array.from({ length: BANDS }).map((_, index) => (
            <View
              key={`band-${index}`}
              style={[
                styles.band,
                {
                  top: `${(index * 100) / BANDS}%`,
                  backgroundColor: index % 2 === 0 ? PITCH_DARK : PITCH_STRIPE,
                },
              ]}
            />
          ))}
        </View>

        <View pointerEvents="none" style={styles.markings}>
          <View style={styles.penalty} />
          <View style={styles.goalArea} />
          <View style={styles.midline} />
          <View style={styles.penaltyBottom} />
          <View style={styles.goalAreaBottom} />
          <View style={styles.centerCircle} />
        </View>

        {homeTeamLogo || homeFormation ? (
          <View pointerEvents="none" style={[styles.fieldLogo, styles.fieldLogoHome]}>
            <View style={styles.logoWrap}>
              {homeTeamLogo ? (
                <Image source={{ uri: homeTeamLogo }} style={styles.logo} contentFit="contain" />
              ) : null}
              {homeFormation ? <Text style={styles.logoModule}>{`(${homeFormation})`}</Text> : null}
            </View>
          </View>
        ) : null}
        {awayTeamLogo || awayFormation ? (
          <View pointerEvents="none" style={[styles.fieldLogo, styles.fieldLogoAway]}>
            <View style={styles.logoWrap}>
              {awayTeamLogo ? (
                <Image source={{ uri: awayTeamLogo }} style={styles.logo} contentFit="contain" />
              ) : null}
              {awayFormation ? <Text style={styles.logoModule}>{`(${awayFormation})`}</Text> : null}
            </View>
          </View>
        ) : null}

        <View style={styles.content}>
          <View style={styles.half}>
            <FormationHalf
              players={homePlayers}
              isHome
              theme={theme}
              onPlayerPress={onPlayerPress}
              unavailableIds={homeUnavailableIds}
              replacedIds={homeReplacedIds}
            />
          </View>
          <View style={styles.half}>
            <FormationHalf
              players={awayPlayers}
              isHome={false}
              theme={theme}
              onPlayerPress={onPlayerPress}
              unavailableIds={awayUnavailableIds}
              replacedIds={awayReplacedIds}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function FormationHalf({
  players,
  isHome,
  theme,
  onPlayerPress,
  unavailableIds,
  replacedIds,
}: {
  players: PlayerView[];
  isHome: boolean;
  theme: ReturnType<typeof useAppTheme>;
  onPlayerPress: (id: string | number) => void;
  unavailableIds?: Set<string>;
  replacedIds?: Set<string>;
}) {
  const dotColor = isHome ? theme.colors.info : theme.colors.danger;
  const styles = useMemo(() => createDotStyles(theme, dotColor), [theme, dotColor]);

  if (!players || players.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>{of('noFormation', 'Formazione non disponibile')}</Text>
      </View>
    );
  }

  const playersByRow: Record<number, PlayerView[]> = {};
  players.forEach((p) => {
    playersByRow[p.row] = playersByRow[p.row] ? [...playersByRow[p.row], p] : [p];
  });
  Object.keys(playersByRow).forEach((r) => {
    const n = Number(r);
    playersByRow[n].sort((a, b) => a.col - b.col);
  });
  const sortedRows = Object.keys(playersByRow)
    .map(Number)
    .sort((a, b) => (isHome ? a - b : b - a));

  return (
    <View style={styles.rows}>
      {sortedRows.map((row) => (
        <View key={row} style={styles.row}>
          {(playersByRow[row] ?? []).map((player) => {
            const isOut = unavailableIds?.has(String(player.id)) ?? false;
            const isSub = !isOut && (replacedIds?.has(String(player.id)) ?? false);
            const jersey = player.jersey || '?';
            return (
              <View key={String(player.id)} style={styles.cell}>
                <Pressable
                  style={styles.touch}
                  onPress={() => onPlayerPress(player.id)}
                  accessibilityRole="button"
                  accessibilityLabel={formatPlayerName(player.name)}
                  testID={`official-player-${player.id}`}
                >
                  <View style={styles.dotWrap}>
                    <View style={[styles.dot, isOut ? styles.dotOut : null]}>
                      {player.image ? (
                        <Image
                          source={{ uri: player.image }}
                          style={styles.avatar}
                          contentFit="cover"
                          cachePolicy="memory-disk"
                        />
                      ) : (
                        <Text style={styles.number}>{jersey}</Text>
                      )}
                    </View>
                    {player.image ? (
                      <View pointerEvents="none" style={styles.numberBadge}>
                        <Text style={styles.numberBadgeText}>{jersey}</Text>
                      </View>
                    ) : null}
                    {player.isCaptain ? (
                      <View pointerEvents="none" style={styles.captainBadge}>
                        <Text style={styles.captainText}>{of('captain.short', 'C')}</Text>
                      </View>
                    ) : null}
                    {isOut ? (
                      <View pointerEvents="none" style={[styles.statusBadge, styles.outBadge]} />
                    ) : isSub ? (
                      <View pointerEvents="none" style={[styles.statusBadge, styles.subBadge]} />
                    ) : null}
                  </View>
                  <Text
                    style={[styles.name, isOut ? styles.nameOut : null]}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {formatPlayerName(player.name)}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>) {
  return {
    band: { height: `${100 / BANDS}%`, left: 0, position: 'absolute', right: 0 },
    centerCircle: {
      borderColor: theme.colors.white,
      borderRadius: 30,
      borderWidth: 1,
      height: 60,
      left: '50%',
      position: 'absolute',
      top: '50%',
      transform: [{ translateX: -30 }, { translateY: -30 }],
      width: 60,
    },
    container: { flex: 1 },
    content: { flex: 1, flexDirection: 'column', position: 'relative' },
    field: {
      alignSelf: 'center',
      aspectRatio: 1 / 2.4,
      borderColor: theme.colors.borderStrong ?? theme.colors.border,
      borderRadius: theme.borderRadii.lg,
      borderWidth: 1,
      maxWidth: 520,
      overflow: 'hidden',
      position: 'relative',
      width: '100%',
    },
    fieldLogo: {
      alignItems: 'center',
      opacity: 0.6,
      position: 'absolute',
      right: theme.spacing.sm,
    },
    fieldLogoAway: { bottom: theme.spacing.sm },
    fieldLogoHome: { top: theme.spacing.sm },
    goalArea: {
      alignSelf: 'center',
      borderBottomWidth: 1,
      borderColor: theme.colors.white,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      height: '10%',
      position: 'absolute',
      top: 0,
      width: '40%',
    },
    goalAreaBottom: {
      alignSelf: 'center',
      borderColor: theme.colors.white,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderTopWidth: 1,
      bottom: 0,
      height: '10%',
      position: 'absolute',
      width: '40%',
    },
    half: { flex: 0.5, paddingBottom: theme.spacing.md, paddingTop: theme.spacing.lg },
    logo: { height: theme.spacing['3xl'], width: theme.spacing['3xl'] },
    logoModule: {
      color: theme.colors.textMuted,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
    },
    logoWrap: { alignItems: 'center' },
    markings: {
      alignItems: 'center',
      bottom: 0,
      justifyContent: 'center',
      left: 0,
      opacity: 0.4,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    midline: {
      backgroundColor: theme.colors.white,
      height: 1,
      position: 'absolute',
      top: '50%',
      width: '100%',
    },
    penalty: {
      alignSelf: 'center',
      borderBottomWidth: 1,
      borderColor: theme.colors.white,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      height: '22%',
      position: 'absolute',
      top: 0,
      width: '70%',
    },
    penaltyBottom: {
      alignSelf: 'center',
      borderColor: theme.colors.white,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderTopWidth: 1,
      bottom: 0,
      height: '22%',
      position: 'absolute',
      width: '70%',
    },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      letterSpacing: 0.5,
      marginBottom: theme.spacing.md,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    turf: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  } as const;
}

function createDotStyles(theme: ReturnType<typeof useAppTheme>, dotColor: string) {
  const dotSize = Math.round(theme.spacing['3xl'] * 1.18);
  const dotRadius = dotSize / 2;
  const nameWidth = Math.max(dotSize * 3, theme.spacing['8xl']);
  const surface = theme.colors.surface ?? theme.colors.surfaceAlt;

  return {
    avatar: {
      borderRadius: (dotSize - 5) / 2,
      height: dotSize - 5,
      width: dotSize - 5,
    } satisfies ImageStyle,
    captainBadge: {
      alignItems: 'center',
      backgroundColor: surface,
      borderColor: theme.colors.warning,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      paddingHorizontal: 3,
      paddingVertical: 1,
      position: 'absolute',
      right: -2,
      top: -2,
    },
    captainText: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(8, Math.round(theme.fontSizes.xs * 0.7)),
      letterSpacing: 0.4,
    },
    cell: { alignItems: 'center', flexBasis: 0, flexGrow: 1, minWidth: 0 },
    dot: {
      alignItems: 'center',
      backgroundColor: surface,
      borderColor: dotColor,
      borderRadius: dotRadius,
      borderWidth: 2,
      height: dotSize,
      justifyContent: 'center',
      overflow: 'hidden',
      width: dotSize,
    },
    dotOut: { borderColor: theme.colors.danger, opacity: 0.45 },
    dotWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
      position: 'relative',
    },
    empty: { alignItems: 'center', flex: 1, justifyContent: 'center' },
    emptyText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
    },
    name: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      marginTop: 2,
      textAlign: 'center',
      width: nameWidth,
    },
    nameOut: { opacity: 0.45 },
    number: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
    },
    numberBadge: {
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      borderColor: dotColor,
      borderRadius: 999,
      borderWidth: 1,
      bottom: -5,
      height: 16,
      justifyContent: 'center',
      minWidth: 16,
      paddingHorizontal: 3,
      position: 'absolute',
      right: -4,
    },
    numberBadgeText: {
      color: theme.colors.white,
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(7, theme.fontSizes.xs - 4),
      lineHeight: Math.max(9, theme.fontSizes.xs - 2),
    },
    outBadge: { backgroundColor: theme.colors.danger },
    row: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginVertical: theme.spacing.xs,
      width: '100%',
    },
    rows: { flex: 1, justifyContent: 'space-evenly', paddingVertical: theme.spacing.xs },
    statusBadge: {
      borderColor: theme.colors.white,
      borderRadius: 7,
      borderWidth: 1,
      height: 14,
      left: -4,
      position: 'absolute',
      top: -4,
      width: 14,
    },
    subBadge: { backgroundColor: theme.colors.accent },
    touch: { alignItems: 'center', width: '100%' },
  } as const;
}
