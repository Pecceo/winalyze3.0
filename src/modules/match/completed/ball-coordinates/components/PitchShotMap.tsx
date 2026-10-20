// File: src/modules/match/completed/ball-coordinates/components/PitchShotMap.tsx
// Descrizione: Mezzo campo verde (porta in alto) con i tiri della squadra selezionata.
// Utilizzo: Vista "Campo" della tab Ball Coordinates.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import { getPitchViewportDepth, projectToPitchMarker } from '../utils/field';
import { withAlpha } from '../utils/shots';

import { ShotMarkerLayer } from './ShotMarkerLayer';

const PITCH_DARK = '#0b2c1e';
const PITCH_STRIPE = '#0f3b28';
const BANDS = 7;

export function PitchShotMap({
  width,
  height,
  shots,
  onSelect,
  resetKey,
  detailsVisible,
}: {
  width: number;
  height: number;
  shots: BallCoordinateShot[];
  onSelect: (shot: BallCoordinateShot) => void;
  resetKey: string;
  detailsVisible: boolean;
}) {
  const theme = useAppTheme();
  const padding = theme.spacing.lg;
  const depth = useMemo(() => getPitchViewportDepth(shots), [shots]);
  const markers = useMemo(
    () =>
      shots.map((shot) => {
        const projected = projectToPitchMarker({
          x: shot.playercoordinates_x ?? null,
          y: shot.playercoordinates_y ?? null,
          width,
          height,
          padding,
          depth,
        });
        return { shot, point: projected.point, outside: projected.outside };
      }),
    [depth, height, padding, shots, width],
  );
  const styles = useMemo(
    () =>
      ({
        band: { height: `${100 / BANDS}%`, left: 0, position: 'absolute', right: 0 },
        container: {
          backgroundColor: PITCH_DARK,
          borderColor: withAlpha(theme.colors.accent, 0.35),
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          overflow: 'hidden',
          position: 'relative',
        },
        direction: {
          color: withAlpha(theme.colors.white, 0.62),
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xs,
          left: theme.spacing.sm,
          position: 'absolute',
          top: theme.spacing.sm,
        },
        goalArea: {
          alignSelf: 'center',
          borderColor: theme.colors.white,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderBottomWidth: 1,
          height: '9%',
          position: 'absolute',
          top: 0,
          width: '34%',
        },
        goalLine: {
          alignSelf: 'center',
          backgroundColor: theme.colors.white,
          height: 3,
          position: 'absolute',
          top: 0,
          width: '20%',
        },
        markings: { bottom: 0, left: 0, opacity: 0.4, position: 'absolute', right: 0, top: 0 },
        penaltyBox: {
          alignSelf: 'center',
          borderColor: theme.colors.white,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderBottomWidth: 1,
          height: '26%',
          position: 'absolute',
          top: 0,
          width: '62%',
        },
        penaltySpot: {
          alignSelf: 'center',
          backgroundColor: theme.colors.white,
          borderRadius: 2,
          height: 4,
          position: 'absolute',
          top: '17%',
          width: 4,
        },
        turf: { position: 'absolute' },
      }) as const,
    [theme],
  );

  return (
    <View style={[styles.container, { width, height }]}>
      <View pointerEvents="none" style={[styles.turf, { height, width }]}>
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
        <View style={styles.penaltyBox} />
        <View style={styles.goalArea} />
        <View style={styles.goalLine} />
        <View style={styles.penaltySpot} />
        <Text style={styles.direction}>↑ {bc('view.goal', 'Porta')}</Text>
      </View>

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
