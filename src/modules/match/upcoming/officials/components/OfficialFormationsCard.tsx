// File: src/modules/match/upcoming/officials/components/OfficialFormationsCard.tsx
// Descrizione: Card presentazionale delle formazioni con layout coerente al modulo completed formations.

import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { formatPlayerName } from '@/shared/utils/format';

import { of } from '../i18n/register';
import type { PlayerView } from '../types';

// Campo verde + linee bianche, coerente con i moduli formazioni (team/completed).
const PITCH_GREEN = '#0f3b2c';
const PITCH_LINE = 'rgba(255, 255, 255, 0.4)';

type MarkSet = Set<string> | undefined;

type Props = {
  isOfficialLineup: boolean;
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

const FIELD_LAYOUT = {
  centerCircle: 60,
  penaltyHeight: 80,
  smallBoxHeight: 40,
  penaltyWidth: '70%' as const,
  penaltyOffset: '15%' as const,
  smallBoxWidth: '40%' as const,
  smallBoxOffset: '30%' as const,
};

export function OfficialFormationsCard({
  isOfficialLineup: _isOfficialLineup,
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
  const { width: windowWidth } = useWindowDimensions();
  const fieldWidth = Math.max(240, Math.min(windowWidth - theme.spacing.lg * 2, 520));

  return (
    <View style={styles.container}>
      <View style={styles.body}>
        <View style={[styles.field, { width: fieldWidth }]}>
          <FieldMarkings />
          {homeTeamLogo || homeFormation ? (
            <View pointerEvents="none" style={[styles.fieldLogo, styles.fieldLogoHome]}>
              <View style={styles.logoWrap}>
                {homeTeamLogo ? (
                  <Image source={{ uri: homeTeamLogo }} style={styles.logo} contentFit="contain" />
                ) : null}
                {homeFormation ? (
                  <Text style={styles.logoModule}>{`(${homeFormation})`}</Text>
                ) : null}
              </View>
            </View>
          ) : null}
          {awayTeamLogo || awayFormation ? (
            <View pointerEvents="none" style={[styles.fieldLogo, styles.fieldLogoAway]}>
              <View style={styles.logoWrap}>
                {awayTeamLogo ? (
                  <Image source={{ uri: awayTeamLogo }} style={styles.logo} contentFit="contain" />
                ) : null}
                {awayFormation ? (
                  <Text style={styles.logoModule}>{`(${awayFormation})`}</Text>
                ) : null}
              </View>
            </View>
          ) : null}
          <View style={styles.fieldLayer}>
            <View style={styles.halves}>
              <View style={styles.half}>
                {renderFormation({
                  players: homePlayers,
                  isHome: true,
                  onPlayerPress,
                  theme,
                  unavailableIds: homeUnavailableIds,
                  replacedIds: homeReplacedIds,
                })}
              </View>
              <View style={styles.half}>
                {renderFormation({
                  players: awayPlayers,
                  isHome: false,
                  onPlayerPress,
                  theme,
                  unavailableIds: awayUnavailableIds,
                  replacedIds: awayReplacedIds,
                })}
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function FieldMarkings() {
  const theme = useAppTheme();
  const marks = useMemo(() => createFieldStyles(theme), [theme]);
  return (
    <View pointerEvents="none" style={marks.markings}>
      <View style={marks.penaltyTop} />
      <View style={marks.smallBoxTop} />
      <View style={marks.midline} />
      <View style={marks.penaltyBottom} />
      <View style={marks.smallBoxBottom} />
      <View style={marks.centerCircle} />
    </View>
  );
}

function renderFormation({
  players,
  isHome,
  onPlayerPress,
  theme,
  unavailableIds,
  replacedIds,
}: {
  players: PlayerView[];
  isHome: boolean;
  onPlayerPress: (id: string | number) => void;
  theme: ReturnType<typeof useAppTheme>;
  unavailableIds?: Set<string>;
  replacedIds?: Set<string>;
}) {
  if (!players || players.length === 0) {
    return (
      <View style={createStyles(theme).emptyFormation}>
        <Text style={createStyles(theme).emptyFormationText}>
          {of('noFormation', 'Formazione non disponibile')}
        </Text>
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

  const dotSize = Math.max(theme.spacing['3xl'], 32);
  const dotRadius = dotSize / 2;
  const nameWidth = Math.max(dotSize * 3, theme.spacing['8xl']);
  const dotColor = isHome ? theme.colors.info : theme.colors.danger;

  const styles = createStyles(theme, dotSize, dotRadius, nameWidth, dotColor);

  return (
    <View style={styles.rows}>
      {sortedRows.map((row) => {
        const rowPlayers = playersByRow[row] ?? [];
        return (
          <View key={row} style={styles.row}>
            {rowPlayers.map((player) => {
              const isOut = unavailableIds?.has(String(player.id)) ?? false;
              const isSub = replacedIds?.has(String(player.id)) ?? false;
              return (
                <View key={String(player.id)} style={styles.playerCell}>
                  <Pressable
                    style={styles.playerTouch}
                    onPress={() => onPlayerPress(player.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatPlayerName(player.name)} ${player.jersey}`}
                    testID={`official-player-${player.id}`}
                  >
                    <View style={styles.playerStack}>
                      <View style={styles.dotWrap}>
                        <View style={[styles.dot, isOut ? styles.dotOut : null]}>
                          {player.image ? (
                            <Image
                              source={{ uri: player.image }}
                              style={styles.dotPhoto}
                              contentFit="cover"
                            />
                          ) : (
                            <Text style={styles.dotText}>{player.jersey ?? '?'}</Text>
                          )}
                          {player.image ? (
                            <View style={styles.numberBadge}>
                              <Text style={styles.numberBadgeText}>{player.jersey ?? '?'}</Text>
                            </View>
                          ) : null}
                          {player.isCaptain ? (
                            <View style={styles.captainBadge}>
                              <Text style={styles.captainText}>{of('captain.short', 'C')}</Text>
                            </View>
                          ) : null}
                          {isOut ? (
                            <View style={styles.outBadge} />
                          ) : isSub ? (
                            <View style={styles.subBadge} />
                          ) : null}
                        </View>
                      </View>
                      <Text
                        style={[styles.playerName, isOut ? styles.playerNameOut : null]}
                        numberOfLines={1}
                      >
                        {formatPlayerName(player.name)}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

function createStyles(
  theme: ReturnType<typeof useAppTheme>,
  dotSize?: number,
  dotRadius?: number,
  nameWidth?: number,
  dotBorderColor?: string,
) {
  const borderStrong = theme.colors.borderStrong ?? theme.colors.border;
  const surface = theme.colors.surface ?? theme.colors.surfaceAlt ?? theme.colors.transparent;
  const resolvedDotSize = dotSize ?? Math.max(theme.spacing['3xl'], 32);
  const resolvedDotRadius = dotRadius ?? resolvedDotSize / 2;
  const resolvedNameWidth = nameWidth ?? Math.max(resolvedDotSize * 3, theme.spacing['8xl']);
  const borderColor = dotBorderColor ?? theme.colors.info;

  return {
    body: { flex: 1, paddingBottom: theme.spacing.lg },
    captainBadge: {
      alignItems: 'center',
      backgroundColor: surface,
      borderColor: theme.colors.warning,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      bottom: -2,
      paddingHorizontal: 3,
      paddingVertical: 1,
      position: 'absolute',
      right: -2,
    },
    captainText: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(8, Math.round(theme.fontSizes.xs * 0.7)),
      letterSpacing: 0.4,
    },
    container: { flex: 1 },
    dot: {
      alignItems: 'center',
      backgroundColor: surface,
      borderColor,
      borderRadius: resolvedDotRadius,
      borderWidth: 2,
      height: resolvedDotSize,
      justifyContent: 'center',
      width: resolvedDotSize,
    },
    dotText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
    },
    dotWrap: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
    emptyFormation: { alignItems: 'center', flex: 1, justifyContent: 'center' },
    emptyFormationText: { color: theme.colors.textPrimary },
    dotOut: { borderColor: theme.colors.danger, opacity: 0.5 },
    dotPhoto: {
      borderRadius: resolvedDotRadius,
      height: '100%',
      position: 'absolute',
      width: '100%',
    },
    field: {
      alignSelf: 'center',
      aspectRatio: 1 / 2.4,
      backgroundColor: PITCH_GREEN,
      borderColor: borderStrong,
      borderRadius: theme.borderRadii.lg,
      borderWidth: 1,
      overflow: 'hidden',
      position: 'relative',
    },
    numberBadge: {
      alignItems: 'center',
      backgroundColor: surface,
      borderColor,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      bottom: -6,
      minWidth: 16,
      paddingHorizontal: 3,
      position: 'absolute',
    },
    numberBadgeText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(8, Math.round(theme.fontSizes.xs * 0.8)),
      textAlign: 'center',
    },
    outBadge: {
      backgroundColor: theme.colors.danger,
      borderColor: theme.colors.white,
      borderRadius: 6,
      borderWidth: 1,
      height: 12,
      position: 'absolute',
      right: -3,
      top: -3,
      width: 12,
    },
    playerNameOut: { opacity: 0.5 },
    subBadge: {
      backgroundColor: theme.colors.accent,
      borderColor: theme.colors.white,
      borderRadius: 6,
      borderWidth: 1,
      height: 12,
      position: 'absolute',
      right: -3,
      top: -3,
      width: 12,
    },
    fieldLayer: { flex: 1, position: 'relative' },
    fieldLogo: {
      alignItems: 'center',
      opacity: 0.6,
      position: 'absolute',
      right: theme.spacing.sm,
    },
    fieldLogoAway: { bottom: theme.spacing.sm },
    fieldLogoHome: { top: theme.spacing.sm },
    half: { flex: 0.5, paddingBottom: theme.spacing.md, paddingTop: theme.spacing.lg },
    halves: { flex: 1, flexDirection: 'column' },
    invisibleText: { height: 0, opacity: 0, position: 'absolute' },
    logo: { height: theme.spacing['3xl'], width: theme.spacing['3xl'] },
    logoModule: {
      color: theme.colors.textMuted,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
    },
    logoWrap: { alignItems: 'center' },
    playerName: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      marginTop: 2,
      maxWidth: '100%',
      textAlign: 'center',
      width: resolvedNameWidth,
    },
    playerStack: { alignItems: 'center', width: '100%' },
    playerTouch: { alignItems: 'center', position: 'relative', width: '100%', zIndex: 1 },
    playerCell: { alignItems: 'center', flexBasis: 0, flexGrow: 1, minWidth: 0 },
    row: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginVertical: theme.spacing.xs,
      width: '100%',
    },
    rows: { flex: 1, justifyContent: 'space-evenly', paddingVertical: theme.spacing.xs },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
      textAlign: 'center',
    },
    titleWrap: { alignItems: 'center', marginBottom: theme.spacing.sm },
  } as const;
}

function createFieldStyles(_theme: ReturnType<typeof useAppTheme>): Record<string, ViewStyle> {
  const borderStrong = PITCH_LINE;
  return {
    centerCircle: {
      borderColor: borderStrong,
      borderRadius: FIELD_LAYOUT.centerCircle / 2,
      borderWidth: 1,
      height: FIELD_LAYOUT.centerCircle,
      left: '50%',
      marginLeft: -FIELD_LAYOUT.centerCircle / 2,
      marginTop: -FIELD_LAYOUT.centerCircle / 2,
      position: 'absolute',
      top: '50%',
      width: FIELD_LAYOUT.centerCircle,
    },
    markings: {
      alignItems: 'center',
      bottom: 0,
      justifyContent: 'center',
      left: 0,
      opacity: 0.7,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    midline: {
      backgroundColor: borderStrong,
      height: 1,
      position: 'absolute',
      top: '50%',
      width: '100%',
    },
    penaltyBottom: {
      alignSelf: 'center',
      borderColor: borderStrong,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderTopWidth: 1,
      bottom: 0,
      height: FIELD_LAYOUT.penaltyHeight,
      position: 'absolute',
      width: FIELD_LAYOUT.penaltyWidth,
    },
    penaltyTop: {
      alignSelf: 'center',
      borderBottomWidth: 1,
      borderColor: borderStrong,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      height: FIELD_LAYOUT.penaltyHeight,
      position: 'absolute',
      top: 0,
      width: FIELD_LAYOUT.penaltyWidth,
    },
    smallBoxBottom: {
      alignSelf: 'center',
      borderColor: borderStrong,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderTopWidth: 1,
      bottom: 0,
      height: FIELD_LAYOUT.smallBoxHeight,
      position: 'absolute',
      width: FIELD_LAYOUT.smallBoxWidth,
    },
    smallBoxTop: {
      alignSelf: 'center',
      borderBottomWidth: 1,
      borderColor: borderStrong,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      height: FIELD_LAYOUT.smallBoxHeight,
      position: 'absolute',
      top: 0,
      width: FIELD_LAYOUT.smallBoxWidth,
    },
  } as const;
}
