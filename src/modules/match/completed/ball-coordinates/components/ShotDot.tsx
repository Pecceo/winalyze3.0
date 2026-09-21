// File: src/modules/match/completed/ball-coordinates/components/ShotDot.tsx
// Descrizione: Pallino di un tiro — dimensione = xG, colore = esito, vuoto = fuori, anello = gol.
// Utilizzo: Condiviso da PitchShotMap e GoalView.

import React from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import {
  getOutcomeColor,
  isHollowOutcome,
  resolveShotOutcome,
  resolveShotRadius,
  translateShotOutcome,
  withAlpha,
} from '../utils/shots';

export function ShotDot({
  shot,
  cx,
  cy,
  onSelect,
}: {
  shot: BallCoordinateShot;
  cx: number;
  cy: number;
  onSelect: (shot: BallCoordinateShot) => void;
}) {
  const theme = useAppTheme();
  const outcome = resolveShotOutcome(shot);
  const color = getOutcomeColor(outcome, theme);
  const radius = resolveShotRadius(shot.xg);
  const hollow = isHollowOutcome(outcome);
  const isGoal = outcome === 'goal';
  const size = radius * 2;
  const haloSize = size + 8;

  const a11yLabel = bc('a11y.marker', 'Tiro al minuto {m}, esito {o}')
    .replace('{m}', String(shot.time ?? '—'))
    .replace('{o}', translateShotOutcome(outcome));

  const pressStyle: ViewStyle = {
    alignItems: 'center',
    height: size,
    justifyContent: 'center',
    left: cx - radius,
    position: 'absolute',
    top: cy - radius,
    width: size,
    zIndex: isGoal ? 3 : hollow ? 1 : 2,
  };
  const haloStyle: ViewStyle = {
    borderColor: withAlpha(color, 0.45),
    borderRadius: haloSize / 2,
    borderWidth: 2,
    height: haloSize,
    position: 'absolute',
    width: haloSize,
  };
  const dotStyle: ViewStyle = {
    backgroundColor: hollow ? theme.colors.transparent : color,
    borderColor: hollow ? color : theme.colors.white,
    borderRadius: radius,
    borderWidth: hollow ? 2 : isGoal ? 2 : 0,
    height: size,
    width: size,
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        shot.player?.display_name ? `${a11yLabel}, ${shot.player.display_name}` : a11yLabel
      }
      onPress={() => onSelect(shot)}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={pressStyle}
    >
      {isGoal ? <View pointerEvents="none" style={haloStyle} /> : null}
      <View style={dotStyle} />
    </Pressable>
  );
}
