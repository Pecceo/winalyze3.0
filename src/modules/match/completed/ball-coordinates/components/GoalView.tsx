// File: src/modules/match/completed/ball-coordinates/components/GoalView.tsx
// Descrizione: Vista porta — cornice reale (pali/traversa) con il placement dei tiri (goalmouth y/z).
// Utilizzo: Vista "Porta" della tab Ball Coordinates.

import React, { useMemo } from 'react';
import { View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { BallCoordinateShot } from '../types';
import { GOAL_FRAME, projectToGoal } from '../utils/field';

import { ShotDot } from './ShotDot';

const BEHIND_GOAL = '#0b2c1e';
const NET_LINES_V = 5;
const NET_LINES_H = 4;

export function GoalView({
  width,
  height,
  shots,
  onSelect,
}: {
  width: number;
  height: number;
  shots: BallCoordinateShot[];
  onSelect: (shot: BallCoordinateShot) => void;
}) {
  const theme = useAppTheme();
  const padding = theme.spacing.md;
  const usableW = Math.max(width - padding * 2, 0);
  const usableH = Math.max(height - padding * 2, 0);
  const frameLeft = padding + GOAL_FRAME.left * usableW;
  const frameRight = padding + GOAL_FRAME.right * usableW;
  const frameTop = padding + GOAL_FRAME.top * usableH;
  const frameBottom = padding + usableH;
  const frameW = Math.max(frameRight - frameLeft, 0);
  const frameH = Math.max(frameBottom - frameTop, 0);

  const styles = useMemo(
    () =>
      ({
        container: {
          backgroundColor: BEHIND_GOAL,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.borderRadii.lg,
          overflow: 'hidden',
          position: 'relative',
        },
        crossbar: { backgroundColor: theme.colors.white, height: 3, position: 'absolute' },
        groundLine: {
          backgroundColor: theme.colors.white,
          height: 1,
          left: padding / 2,
          opacity: 0.3,
          position: 'absolute',
          right: padding / 2,
        },
        net: {
          backgroundColor: 'rgba(255,255,255,0.04)',
          overflow: 'hidden',
          position: 'absolute',
        },
        netLineH: {
          backgroundColor: 'rgba(255,255,255,0.10)',
          height: 1,
          left: 0,
          position: 'absolute',
          right: 0,
        },
        netLineV: {
          backgroundColor: 'rgba(255,255,255,0.10)',
          bottom: 0,
          position: 'absolute',
          top: 0,
          width: 1,
        },
        post: { backgroundColor: theme.colors.white, position: 'absolute', width: 3 },
      }) as const,
    [padding, theme],
  );

  return (
    <View style={[styles.container, { width, height }]}>
      {/* net */}
      <View
        pointerEvents="none"
        style={[styles.net, { left: frameLeft, top: frameTop, width: frameW, height: frameH }]}
      >
        {Array.from({ length: NET_LINES_V - 1 }).map((_, index) => (
          <View
            key={`nv-${index}`}
            style={[styles.netLineV, { left: (frameW * (index + 1)) / NET_LINES_V }]}
          />
        ))}
        {Array.from({ length: NET_LINES_H - 1 }).map((_, index) => (
          <View
            key={`nh-${index}`}
            style={[styles.netLineH, { top: (frameH * (index + 1)) / NET_LINES_H }]}
          />
        ))}
      </View>

      {/* frame */}
      <View pointerEvents="none" style={[styles.groundLine, { top: frameBottom }]} />
      <View
        pointerEvents="none"
        style={[styles.crossbar, { left: frameLeft - 1, top: frameTop, width: frameW + 2 }]}
      />
      <View
        pointerEvents="none"
        style={[styles.post, { left: frameLeft - 1, top: frameTop, height: frameH }]}
      />
      <View
        pointerEvents="none"
        style={[styles.post, { left: frameRight - 2, top: frameTop, height: frameH }]}
      />

      {/* shots */}
      {shots.map((shot) => {
        const { x, y } = projectToGoal({
          gy: shot.goalmouthcoordinates_y ?? null,
          gz: shot.goalmouthcoordinates_z ?? null,
          width,
          height,
          padding,
        });
        return <ShotDot key={String(shot.id)} shot={shot} cx={x} cy={y} onSelect={onSelect} />;
      })}
    </View>
  );
}
