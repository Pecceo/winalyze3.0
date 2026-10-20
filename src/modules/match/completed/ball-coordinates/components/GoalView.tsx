// File: src/modules/match/completed/ball-coordinates/components/GoalView.tsx
// Descrizione: Vista porta — cornice reale (pali/traversa) con il placement dei tiri (goalmouth y/z).
// Utilizzo: Vista "Porta" della tab Ball Coordinates.

import React, { useMemo } from 'react';
import { View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { BALL_COORDINATES_GOAL_BACKGROUND } from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';

import type { BallCoordinateShot } from '../types';
import { projectToGoalMarker } from '../utils/field';
import { resolveShotRadius, withAlpha } from '../utils/shots';

import { ShotMarkerLayer } from './ShotMarkerLayer';

const BEHIND_GOAL = '#06101c';

export function GoalView({
  width,
  height,
  shots,
  onSelect,
  resetKey,
  detailsVisible,
  testID,
}: {
  width: number;
  height: number;
  shots: BallCoordinateShot[];
  onSelect: (shot: BallCoordinateShot) => void;
  resetKey: string;
  detailsVisible: boolean;
  testID?: string;
}) {
  const theme = useAppTheme();
  const padding = 0;
  const markers = useMemo(
    () =>
      shots.map((shot) => {
        const projected = projectToGoalMarker({
          gy: shot.goalmouthcoordinates_y ?? null,
          gz: shot.goalmouthcoordinates_z ?? null,
          width,
          height,
          padding,
          edgeInset: resolveShotRadius(shot.xg) + 12,
        });
        return { shot, point: projected.point, outside: projected.outside };
      }),
    [height, padding, shots, width],
  );

  const styles = useMemo(
    () =>
      ({
        container: {
          backgroundColor: BEHIND_GOAL,
          borderColor: withAlpha(theme.colors.info, 0.4),
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          overflow: 'hidden',
          position: 'relative',
        },
        background: { height: '100%', width: '100%' },
        scrim: {
          backgroundColor: withAlpha(BEHIND_GOAL, 0.14),
          bottom: 0,
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        },
      }) as const,
    [theme],
  );

  return (
    <View style={[styles.container, { width, height }]} testID={testID}>
      <Image
        contentFit="fill"
        pointerEvents="none"
        source={BALL_COORDINATES_GOAL_BACKGROUND}
        style={styles.background}
        testID="goal-background"
      />
      <View pointerEvents="none" style={styles.scrim} />

      <ShotMarkerLayer
        width={width}
        height={height}
        markers={markers}
        onSelect={onSelect}
        resetKey={resetKey}
        detailsVisible={detailsVisible}
      />
    </View>
  );
}
