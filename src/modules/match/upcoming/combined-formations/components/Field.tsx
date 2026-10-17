// File: src/modules/match/upcoming/combined-formations/components/Field.tsx
// Descrizione: Campo dei duelli: manto a fasce + linee identiche ai moduli formations,
//   dot giocatore stile PlayerDot (foto + chip numero) e linee di duello tratteggiate
//   dal selezionato verso gli avversari di zona (overlay SVG).
// Responsabilità: Presentare le formazioni interleavate e propagare la selezione.
// Utilizzo: Usato da CombinedFormationsScreen.

import React, { memo, useCallback, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ImageStyle, LayoutChangeEvent } from 'react-native';
import SvgBase, { Line } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { formatPlayerName } from '@/shared/utils/format';

import { cf } from '../i18n/register';
import type { PlayerView } from '../types';

// Verdi del manto erboso (fasce alternate), identici a formations/officials.
const PITCH_DARK = '#0b2c1e';
const PITCH_STRIPE = '#0f3b28';
const BANDS = 8;
const FIELD_ASPECT = 2.4;

export type FieldProps = {
  homeFormation: string;
  awayFormation: string;
  homePlayers: PlayerView[];
  awayPlayers: PlayerView[];
  homeTeamLogo?: string | null;
  awayTeamLogo?: string | null;
  selectedPlayer?: PlayerView | null;
  nearbyPlayers?: PlayerView[];
  // Posizione normalizzata [0..1] dal hook
  getPlayerPosition?: (p: PlayerView) => { x: number; y: number };
  onPlayerPress?: (p: PlayerView) => void;
};

export const Field = memo(function Field({
  homeFormation,
  awayFormation,
  homePlayers,
  awayPlayers,
  homeTeamLogo,
  awayTeamLogo,
  selectedPlayer,
  nearbyPlayers,
  getPlayerPosition,
  onPlayerPress,
}: FieldProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [fieldWidth, setFieldWidth] = useState(0);
  const fieldHeight = Math.round(fieldWidth * FIELD_ASPECT);

  const onFieldLayout = useCallback((event: LayoutChangeEvent) => {
    setFieldWidth(Math.round(event.nativeEvent.layout.width));
  }, []);

  const nearbyIds = useMemo(
    () => new Set((nearbyPlayers ?? []).map((p) => String(p.id))),
    [nearbyPlayers],
  );
  const selectedId = selectedPlayer ? String(selectedPlayer.id) : null;

  const positionOf = useCallback(
    (p: PlayerView) => (getPlayerPosition ? getPlayerPosition(p) : { x: 0.5, y: 0.5 }),
    [getPlayerPosition],
  );

  // Linee di duello: dal selezionato verso ogni avversario di zona.
  const duelLines = useMemo(() => {
    if (!selectedPlayer || fieldWidth <= 0 || nearbyIds.size === 0) return [];
    const from = positionOf(selectedPlayer);
    return (nearbyPlayers ?? []).map((opp) => {
      const to = positionOf(opp);
      return {
        key: `duel-${selectedPlayer.id}-${opp.id}`,
        x1: from.x * fieldWidth,
        y1: from.y * fieldHeight,
        x2: to.x * fieldWidth,
        y2: to.y * fieldHeight,
      };
    });
  }, [selectedPlayer, nearbyPlayers, nearbyIds.size, fieldWidth, fieldHeight, positionOf]);

  const renderDot = useCallback(
    (p: PlayerView, side: 'home' | 'away') => {
      if (fieldWidth <= 0) return null;
      const idStr = String(p.id);
      const isSelected = selectedId === idStr;
      const isNearby = nearbyIds.has(idStr);
      const dimmed = Boolean(selectedId) && !isSelected && !isNearby;
      const pos = positionOf(p);
      const dotStyles = side === 'home' ? styles.dotHome : styles.dotAway;
      const badgeStyles = side === 'home' ? styles.numberBadgeHome : styles.numberBadgeAway;
      const teamLabel = side === 'home' ? cf('home', 'Casa') : cf('away', 'Ospiti');
      const jersey = p.number !== null && p.number !== undefined ? String(p.number) : '?';
      const cellLeft = pos.x * fieldWidth - CELL_W / 2;
      const cellTop = pos.y * fieldHeight - DOT_ANCHOR_Y;

      return (
        <View
          key={idStr}
          style={[
            styles.playerCell,
            { left: cellLeft, top: cellTop },
            dimmed ? styles.playerCellDimmed : null,
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${formatPlayerName(p.name)} ${teamLabel}`}
            onPress={() => onPlayerPress?.(p)}
            style={styles.playerTouch}
            testID={`combined-player-${p.id}`}
          >
            <View style={styles.dotWrap}>
              {isSelected || isNearby ? (
                <View
                  style={[styles.focusRing, isSelected ? styles.ringSelected : styles.ringNearby]}
                />
              ) : null}
              <View style={[styles.dot, dotStyles]}>
                {p.photo ? (
                  <Image
                    source={{ uri: p.photo }}
                    style={styles.avatar}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <Text style={styles.number}>{jersey}</Text>
                )}
              </View>
              {p.photo ? (
                <View pointerEvents="none" style={[styles.numberBadge, badgeStyles]}>
                  <Text style={styles.numberBadgeText}>{jersey}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
              {formatPlayerName(p.name)}
            </Text>
          </Pressable>
        </View>
      );
    },
    [fieldWidth, fieldHeight, selectedId, nearbyIds, positionOf, styles, onPlayerPress],
  );

  return (
    <View style={styles.container}>
      <View style={styles.field} onLayout={onFieldLayout} testID="combined-field">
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

        {duelLines.length > 0 ? (
          <View pointerEvents="none" style={styles.linesLayer} testID="combined-duel-lines">
            <SvgBase width={fieldWidth} height={fieldHeight}>
              {duelLines.map((line) => (
                <Line
                  key={line.key}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={theme.colors.warning}
                  strokeWidth={1.6}
                  strokeDasharray="6 5"
                  strokeLinecap="round"
                  strokeOpacity={0.9}
                />
              ))}
            </SvgBase>
          </View>
        ) : null}

        <View style={styles.playersLayer}>
          {homePlayers.map((p) => renderDot(p, 'home'))}
          {awayPlayers.map((p) => renderDot(p, 'away'))}
        </View>
      </View>
    </View>
  );
});

Field.displayName = 'Field';

// Dimensioni cella: dot PlayerDot-style + nome sotto; l'ancora verticale è il centro del dot.
const CELL_W = 76;
const DOT_ANCHOR_Y = 22;

const createStyles = (theme: ReturnType<typeof useAppTheme>) => {
  const dotSize = Math.round(theme.spacing['3xl'] * 1.18);
  const dotRadius = dotSize / 2;
  const ringSize = dotSize + 8;
  const surface = theme.colors.surface ?? theme.colors.surfaceAlt;

  return {
    avatar: {
      borderRadius: (dotSize - 5) / 2,
      height: dotSize - 5,
      width: dotSize - 5,
    } satisfies ImageStyle,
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
    container: { alignItems: 'center', width: '100%' },
    dot: {
      alignItems: 'center',
      backgroundColor: surface,
      borderRadius: dotRadius,
      borderWidth: 2,
      height: dotSize,
      justifyContent: 'center',
      overflow: 'hidden',
      width: dotSize,
    },
    dotAway: { borderColor: theme.colors.danger },
    dotHome: { borderColor: theme.colors.info },
    dotWrap: {
      alignItems: 'center',
      height: dotSize,
      justifyContent: 'center',
      width: dotSize,
    },
    field: {
      alignSelf: 'center',
      aspectRatio: 1 / FIELD_ASPECT,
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
      zIndex: 1,
    },
    fieldLogoAway: { bottom: theme.spacing.sm },
    fieldLogoHome: { top: theme.spacing.sm },
    focusRing: {
      borderRadius: ringSize / 2,
      borderWidth: 2,
      height: ringSize,
      left: (dotSize - ringSize) / 2,
      position: 'absolute',
      top: (dotSize - ringSize) / 2,
      width: ringSize,
    },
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
    linesLayer: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0, zIndex: 2 },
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
    name: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      marginTop: 2,
      maxWidth: CELL_W,
      textAlign: 'center',
    },
    number: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
    },
    numberBadge: {
      alignItems: 'center',
      backgroundColor: theme.colors.background,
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
    numberBadgeAway: { borderColor: theme.colors.danger },
    numberBadgeHome: { borderColor: theme.colors.info },
    numberBadgeText: {
      color: theme.colors.white,
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(7, theme.fontSizes.xs - 4),
      lineHeight: Math.max(9, theme.fontSizes.xs - 2),
    },
    playerCell: {
      alignItems: 'center',
      position: 'absolute',
      width: CELL_W,
      zIndex: 3,
    },
    playerCellDimmed: { opacity: 0.35 },
    playerTouch: { alignItems: 'center', width: '100%' },
    playersLayer: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0, zIndex: 3 },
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
    ringNearby: { borderColor: theme.colors.warning },
    ringSelected: { borderColor: theme.colors.accent },
    turf: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  } as const;
};
