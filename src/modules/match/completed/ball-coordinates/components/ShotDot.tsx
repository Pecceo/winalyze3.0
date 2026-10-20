// File: src/modules/match/completed/ball-coordinates/components/ShotDot.tsx
// Descrizione: Pallino di un tiro — dimensione = xG, colore = esito, vuoto = fuori, anello = gol.
// Utilizzo: Condiviso da PitchShotMap e GoalView.

import React, { forwardRef } from 'react';
import { Pressable, Text, View, type TextStyle, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import type { EdgeDirection } from '../utils/field';
import {
  getOutcomeColor,
  isHollowOutcome,
  resolveShotOutcome,
  resolveShotRadius,
  translateShotOutcome,
  withAlpha,
} from '../utils/shots';

type Props = {
  shot: BallCoordinateShot;
  cx?: number;
  cy?: number;
  onSelect: (shot: BallCoordinateShot, accessibilityTarget?: { focus: () => void }) => void;
  positioned?: boolean;
  outside?: EdgeDirection[];
  accessibilityLabel?: string;
};

export const ShotDot = forwardRef<View, Props>(function ShotDot(
  { shot, cx, cy, onSelect, positioned = true, outside = [], accessibilityLabel },
  ref,
) {
  const theme = useAppTheme();
  const outcome = resolveShotOutcome(shot);
  const color = getOutcomeColor(outcome, theme);
  const radius = resolveShotRadius(shot.xg);
  const hollow = isHollowOutcome(outcome);
  const isGoal = outcome === 'goal';
  const size = radius * 2;
  const haloSize = size + 6;

  const a11yLabel = bc('a11y.marker', 'Tiro al minuto {m}, esito {o}')
    .replace('{m}', String(shot.time ?? '—'))
    .replace('{o}', translateShotOutcome(outcome));

  const pressStyle: ViewStyle = {
    alignItems: 'center',
    height: size,
    justifyContent: 'center',
    width: size,
    zIndex: isGoal ? 3 : hollow ? 1 : 2,
    ...(positioned && typeof cx === 'number' && typeof cy === 'number'
      ? { left: cx - radius, position: 'absolute', top: cy - radius }
      : {}),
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
  const horizontal = outside.find((item) => item === 'left' || item === 'right');
  const vertical = outside.find((item) => item === 'top' || item === 'bottom');
  const arrow =
    horizontal === 'left' && vertical === 'top'
      ? '↖'
      : horizontal === 'right' && vertical === 'top'
        ? '↗'
        : horizontal === 'left' && vertical === 'bottom'
          ? '↙'
          : horizontal === 'right' && vertical === 'bottom'
            ? '↘'
            : horizontal === 'left'
              ? '‹'
              : horizontal === 'right'
                ? '›'
                : vertical === 'top'
                  ? '⌃'
                  : vertical === 'bottom'
                    ? '⌄'
                    : null;
  const arrowStyle: TextStyle = {
    color: theme.colors.textPrimary,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.sm,
    lineHeight: theme.fontSizes.sm,
    position: 'absolute',
    textShadowColor: theme.colors.background,
    textShadowRadius: 3,
    ...(horizontal === 'left' ? { left: -8 } : {}),
    ...(horizontal === 'right' ? { right: -8 } : {}),
    ...(vertical === 'top' ? { top: -10 } : {}),
    ...(vertical === 'bottom' ? { bottom: -10 } : {}),
  };

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ??
        (shot.player?.display_name ? `${a11yLabel}, ${shot.player.display_name}` : a11yLabel)
      }
      onPress={(event) => onSelect(shot, event?.currentTarget)}
      hitSlop={{ top: 18, bottom: 18, left: 18, right: 18 }}
      style={pressStyle}
    >
      {isGoal ? <View pointerEvents="none" style={haloStyle} /> : null}
      <View style={dotStyle} />
      {arrow ? (
        <Text pointerEvents="none" style={arrowStyle}>
          {arrow}
        </Text>
      ) : null}
    </Pressable>
  );
});
