// File: src/modules/player/statistics/components/Heatmap.tsx
// Descrizione: Heatmap tiri giocatore con rendering identico alla heatmap team.
// Responsabilità: Disegnare densità KDE e overlay del campo.

import { contours as d3contours } from 'd3-contour';
import type { ContourMultiPolygon } from 'd3-contour';
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Circle, Line, Path, Rect, Svg } from 'react-native-svg';

import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';
import {
  HEATMAP_CONFIG,
  getDensityColor,
  type DensityPoint,
} from '@/modules/team/statistics/utils/heatmap';

function withAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith('#')) return hex;
  const cleaned = hex.replace('#', '');
  const parsed =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => `${c}${c}`)
          .join('')
      : cleaned;
  const r = parseInt(parsed.slice(0, 2), 16);
  const g = parseInt(parsed.slice(2, 4), 16);
  const b = parseInt(parsed.slice(4, 6), 16);
  if ([r, g, b].some((value) => Number.isNaN(value))) return hex;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function Heatmap({
  width,
  height,
  points,
  maxDensity,
}: {
  width: number;
  height: number;
  points: DensityPoint[];
  maxDensity: number;
}) {
  const theme = useAppTheme();
  useEffect(() => {
    track('Player.Statistics.Heatmap.Rendered', { count: points.length, maxDensity });
  }, [points.length, maxDensity]);

  const padding = 15;
  const usableWidth = Math.max(0, width - padding * 2);
  const usableHeight = Math.max(0, height - padding * 2);
  const x0 = padding;
  const x1 = width - padding;
  const y0 = padding;
  const y1 = height - padding;
  const midY = y0 + usableHeight / 2;
  const midX = x0 + usableWidth / 2;

  const PENALTY_DEPTH = 0.157;
  const PENALTY_WIDTH = 0.593;
  const GOAL_DEPTH = 0.052;
  const GOAL_WIDTH = 0.269;
  const SPOT_DIST = 0.105;
  const CENTER_CIRCLE_R = Math.min(usableWidth, usableHeight) * 0.12;

  const paDepth = usableHeight * PENALTY_DEPTH;
  const paWidth = usableWidth * PENALTY_WIDTH;
  const gaDepth = usableHeight * GOAL_DEPTH;
  const gaWidth = usableWidth * GOAL_WIDTH;

  const paLeftX = midX - paWidth / 2;
  const gaLeftX = midX - gaWidth / 2;

  const stroke = withAlpha(theme.colors.textPrimary, 0.35);
  const strokeBold = withAlpha(theme.colors.textPrimary, 0.5);
  const backgroundFill = theme.colors.transparent;
  const displayHeight = Math.round(height / 2);
  const styles = StyleSheet.create({
    clip: { height: displayHeight, overflow: 'hidden', width },
  });

  const cellSize = HEATMAP_CONFIG.resolution;

  const { nx, ny, values } = useMemo(() => {
    const nx = Math.max(1, Math.ceil(width / cellSize));
    const ny = Math.max(1, Math.ceil(height / cellSize));
    const values = new Float32Array(nx * ny).fill(0);

    for (const point of points) {
      const i = Math.max(0, Math.min(nx - 1, Math.floor(point.x / cellSize)));
      const j = Math.max(0, Math.min(ny - 1, Math.floor(point.y / cellSize)));
      const idx = i + j * nx;
      const value = maxDensity > 0 ? Math.min(1, point.density / maxDensity) : 0;
      if (value > (values[idx] ?? 0)) values[idx] = value;
    }
    return { nx, ny, values };
  }, [points, width, height, cellSize, maxDensity]);

  const bands = useMemo<{ d: string; level: number }[]>(() => {
    if (!values.length) return [];
    const thresholds = Array.from(HEATMAP_CONFIG.thresholds);
    const contours = d3contours().size([nx, ny]).thresholds(thresholds)(
      Array.from(values),
    ) as ContourMultiPolygon[];

    const toPath = (coords: ContourMultiPolygon['coordinates']): string => {
      let d = '';
      for (const polygon of coords) {
        for (const ring of polygon) {
          if (!ring.length) continue;
          const [xStart, yStart] = ring[0] as [number, number];
          d += `M ${xStart * cellSize} ${yStart * cellSize}`;
          for (let i = 1; i < ring.length; i++) {
            const [x, y] = ring[i] as [number, number];
            d += ` L ${x * cellSize} ${y * cellSize}`;
          }
          d += ' Z';
        }
      }
      return d;
    };

    return contours.map((contour) => ({
      d: toPath(contour.coordinates),
      level: Number(contour.value),
    }));
  }, [values, nx, ny, cellSize]);

  return (
    <View style={styles.clip}>
      <Svg width={width} height={height}>
        <Rect x={0} y={0} width={width} height={height} fill={backgroundFill} />
        <Rect
          x={0}
          y={0}
          width={width}
          height={height}
          fill="transparent"
          onPress={() => track('Player.Statistics.Heatmap.Tap', { width, height })}
        />

        {bands.map((band, index) => {
          const color = getDensityColor(band.level * maxDensity, maxDensity);
          const opacity = Math.max(0.4, Math.min(0.85, color.a));
          return (
            <Path
              key={`band-${index}`}
              d={band.d}
              fill={`rgba(${color.r},${color.g},${color.b},${opacity})`}
              fillRule="evenodd"
            />
          );
        })}

        <Rect
          x={x0}
          y={y0}
          width={usableWidth}
          height={usableHeight}
          fill="none"
          stroke={strokeBold}
          strokeWidth={1}
        />
        <Line x1={x0} y1={midY} x2={x1} y2={midY} stroke={stroke} strokeWidth={1} />
        <Circle
          cx={midX}
          cy={midY}
          r={CENTER_CIRCLE_R}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        <Circle cx={midX} cy={midY} r={2} fill={strokeBold} />

        <Rect
          x={paLeftX}
          y={y0}
          width={paWidth}
          height={paDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        <Rect
          x={gaLeftX}
          y={y0}
          width={gaWidth}
          height={gaDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        <Circle cx={midX} cy={y0 + usableHeight * SPOT_DIST} r={2} fill={strokeBold} />

        <Rect
          x={paLeftX}
          y={y1 - paDepth}
          width={paWidth}
          height={paDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        <Rect
          x={gaLeftX}
          y={y1 - gaDepth}
          width={gaWidth}
          height={gaDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        <Circle cx={midX} cy={y1 - usableHeight * SPOT_DIST} r={2} fill={strokeBold} />
      </Svg>
    </View>
  );
}
