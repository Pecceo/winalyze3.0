// File: src/modules/match/upcoming/combined-formations/components/Field.tsx
// Descrizione: Campo semplificato che mostra moduli e lista giocatori casa/trasferta.
// Responsabilità: Presentare le formazioni e propagare l'evento di selezione giocatore.
// Utilizzo: Usato dalla CombinedFormationsScreen.

// Import librerie di base
import { Image } from 'expo-image';
import React, { memo, useCallback, useMemo } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';
import { formatPlayerName } from '@/shared/utils/format';

import { cf } from '../i18n/register';
import type { PlayerView } from '../types';

// Import componenti/moduli interni
// (PlayerBadge non usato in questa versione del campo)

const HIT_SLOP = { top: 2, right: 2, bottom: 2, left: 2 };
const FIELD_HEIGHT_RATIO = 1.8;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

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
  const dotSize = Math.max(theme.spacing['3xl'], 32);
  const ringSize = dotSize + 8;
  const styles = useMemo(() => createStyles(theme, dotSize, ringSize), [theme, dotSize, ringSize]);
  const { width: windowWidth } = useWindowDimensions();
  const maxWidth = Math.min(windowWidth - theme.spacing.md * 2, 600);
  const width = Math.max(300, Math.round(maxWidth));
  const height = Math.round(width * FIELD_HEIGHT_RATIO);

  const fieldPlayersHome = useMemo(() => homePlayers.filter((p) => p.row !== 1), [homePlayers]);
  const fieldPlayersAway = useMemo(() => awayPlayers.filter((p) => p.row !== 1), [awayPlayers]);

  const isNearby = useCallback(
    (p: PlayerView) => !!nearbyPlayers?.some((x) => String(x.id) === String(p.id)),
    [nearbyPlayers],
  );

  const renderDot = useCallback(
    (p: PlayerView, color: 'home' | 'away') => {
      const sel = selectedPlayer && String(selectedPlayer.id) === String(p.id);
      const near = isNearby(p);
      const pos = getPlayerPosition ? getPlayerPosition(p) : { x: 0.5, y: 0.5 };
      const y = pos.y * height;
      const x = pos.x * width;
      const top = clamp(y - ringSize / 2, 0, height - ringSize);
      const left = clamp(x - ringSize / 2, 0, width - ringSize);
      const teamLabel = color === 'home' ? cf('home', 'Casa') : cf('away', 'Ospiti');

      return (
        <View key={String(p.id)} style={[styles.playerWrapper, { top, left }]}>
          <TouchableRipple
            accessibilityRole="button"
            accessibilityState={{ selected: !!sel }}
            accessibilityLabel={`${p.name} ${teamLabel}`}
            hitSlop={HIT_SLOP}
            onPress={() => onPlayerPress?.(p)}
            style={styles.touchArea}
            testID={`combined-player-${p.id}`}
          >
            <View style={styles.dotWrap}>
              <View
                style={[
                  styles.dotRing,
                  sel ? styles.dotRingSelected : near ? styles.dotRingNearby : styles.dotRingIdle,
                ]}
              />
              <View style={[styles.dot, color === 'home' ? styles.dotHome : styles.dotAway]}>
                <Text style={styles.dorsal}>{p.number ?? ''}</Text>
              </View>
            </View>
          </TouchableRipple>
          <Text style={styles.nameText} numberOfLines={1} ellipsizeMode="tail">
            {formatPlayerName(p.name)}
          </Text>
        </View>
      );
    },
    [getPlayerPosition, height, isNearby, onPlayerPress, ringSize, selectedPlayer, styles, width],
  );

  return (
    <View style={styles.container}>
      <View style={[styles.field, { width, height }]}>
        {/* Marcature del campo */}
        <View style={styles.markings}>
          {/* Linee porta */}
          <View style={styles.topGoalLine} />
          <View style={styles.bottomGoalLine} />
          {/* Linea di centrocampo */}
          <View style={styles.centerLine} />
          {/* Cerchio di centrocampo */}
          <View style={styles.centerCircle} />
          {/* Aree rigore/porta semplificate */}
          <View style={styles.topPenalty} />
          <View style={styles.topGoalArea} />
          <View style={styles.topGoal} />
          <View style={styles.bottomPenalty} />
          <View style={styles.bottomGoalArea} />
          <View style={styles.bottomGoal} />
        </View>

        {homeTeamLogo ? (
          <View pointerEvents="none" style={[styles.fieldLogo, styles.fieldLogoHome]}>
            <View style={styles.logoWrap}>
              <Image source={{ uri: homeTeamLogo }} style={styles.logo} contentFit="contain" />
            </View>
          </View>
        ) : null}
        {awayTeamLogo ? (
          <View pointerEvents="none" style={[styles.fieldLogo, styles.fieldLogoAway]}>
            <View style={styles.logoWrap}>
              <Image source={{ uri: awayTeamLogo }} style={styles.logo} contentFit="contain" />
            </View>
          </View>
        ) : null}

        {/* Layer giocatori */}
        <View style={styles.playersLayer}>
          {fieldPlayersHome.map((p) => renderDot(p, 'home'))}
          {fieldPlayersAway.map((p) => renderDot(p, 'away'))}
        </View>
      </View>
    </View>
  );
});

Field.displayName = 'Field';

const createStyles = (theme: ReturnType<typeof useAppTheme>, dotSize: number, ringSize: number) => {
  const lineColor = theme.colors.borderStrong ?? theme.colors.border;
  const dotRadius = dotSize / 2;
  const ringRadius = ringSize / 2;
  const nameWidth = Math.max(dotSize * 2.2, theme.spacing['6xl']);
  const nameTop = ringSize + 1;
  const nameLeft = (ringSize - nameWidth) / 2;
  const surface = theme.colors.surface ?? theme.colors.surfaceAlt ?? theme.colors.transparent;
  return {
    container: {
      alignItems: 'center',
      width: '100%',
    },
    bottomGoal: {
      backgroundColor: lineColor,
      bottom: -2,
      height: 4,
      left: '42%',
      position: 'absolute',
      width: '16%',
    },
    bottomGoalArea: {
      borderColor: lineColor,
      borderLeftWidth: 2,
      borderRightWidth: 2,
      borderTopWidth: 2,
      bottom: 0,
      height: 25,
      left: '30%',
      position: 'absolute',
      width: '40%',
    },
    bottomGoalLine: {
      backgroundColor: lineColor,
      bottom: 0,
      height: 2,
      position: 'absolute',
      width: '100%',
    },
    bottomPenalty: {
      borderColor: lineColor,
      borderLeftWidth: 2,
      borderRightWidth: 2,
      borderTopWidth: 2,
      bottom: 0,
      height: 62,
      left: '12%',
      position: 'absolute',
      width: '76%',
    },
    centerCircle: {
      borderColor: lineColor,
      borderRadius: 30,
      borderWidth: 2,
      height: 60,
      left: '50%',
      marginLeft: -30,
      marginTop: -30,
      position: 'absolute',
      top: '50%',
      width: 60,
    },
    centerLine: {
      backgroundColor: lineColor,
      height: 2,
      marginTop: -1,
      position: 'absolute',
      top: '50%',
      width: '100%',
    },
    dorsal: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: Math.max(theme.fontSizes.xs - 1, 10),
    },
    dot: {
      alignItems: 'center',
      backgroundColor: surface,
      borderColor: lineColor,
      borderWidth: 2,
      borderRadius: dotRadius,
      height: dotSize,
      justifyContent: 'center',
      width: dotSize,
    },
    dotAway: {
      borderColor: theme.colors.danger,
    },
    dotHome: {
      borderColor: theme.colors.info,
    },
    dotRing: {
      borderRadius: ringRadius,
      borderWidth: 2,
      height: ringSize,
      position: 'absolute',
      width: ringSize,
    },
    dotRingIdle: {
      borderColor: 'transparent',
    },
    dotRingNearby: {
      borderColor: theme.colors.warning ?? theme.colors.borderStrong ?? theme.colors.border,
    },
    dotRingSelected: {
      borderColor: theme.colors.accent,
    },
    dotWrap: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
    field: {
      alignSelf: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: lineColor,
      borderRadius: theme.borderRadii.lg,
      borderWidth: 1,
      marginTop: theme.spacing.xs,
      overflow: 'hidden',
      position: 'relative',
    },
    fieldLogo: {
      alignItems: 'center',
      opacity: 0.6,
      position: 'absolute',
      right: theme.spacing.sm,
    },
    fieldLogoAway: { bottom: theme.spacing.sm },
    fieldLogoHome: { top: theme.spacing.sm },
    logo: { height: theme.spacing['3xl'], width: theme.spacing['3xl'] },
    logoWrap: { alignItems: 'center' },
    markings: {
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    nameText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      left: nameLeft,
      position: 'absolute',
      textAlign: 'center',
      top: nameTop,
      width: nameWidth,
    },
    playerWrapper: {
      alignItems: 'center',
      height: ringSize,
      position: 'absolute',
      width: ringSize,
    },
    touchArea: {
      alignItems: 'center',
      borderRadius: ringRadius,
      height: ringSize,
      justifyContent: 'center',
      width: ringSize,
    },
    playersLayer: {
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    topGoal: {
      backgroundColor: lineColor,
      height: 4,
      left: '42%',
      position: 'absolute',
      top: -2,
      width: '16%',
    },
    topGoalArea: {
      borderBottomWidth: 2,
      borderColor: lineColor,
      borderLeftWidth: 2,
      borderRightWidth: 2,
      height: 25,
      left: '30%',
      position: 'absolute',
      top: 0,
      width: '40%',
    },
    topGoalLine: {
      backgroundColor: lineColor,
      height: 3,
      position: 'absolute',
      top: 0,
      width: '100%',
    },
    topPenalty: {
      borderBottomWidth: 2,
      borderColor: lineColor,
      borderLeftWidth: 2,
      borderRightWidth: 2,
      height: 62,
      left: '12%',
      position: 'absolute',
      top: 0,
      width: '76%',
    },
  } as const;
};
