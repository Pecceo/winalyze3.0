// File: src/modules/team/statistics/components/Heatmap.tsx
// Descrizione: Shot map squadra sul terzo d'attacco (porta in alto), a due modalità:
//  - 'heatmap' : distribuzione tiri (isobande d3-contour)
//  - 'dots'    : ogni tiro un pallino (dimensione = xG), gol evidenziati
// Utilizzo: Tab Team Statistics.

import { contours as d3contours } from 'd3-contour';
import type { ContourMultiPolygon } from 'd3-contour';
import React, { useEffect, useMemo } from 'react';
import { View, type ViewStyle } from 'react-native';
import { Circle, Line, Path, Rect, Svg } from 'react-native-svg';

import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';

import {
  FIELD_PADDING,
  HEATMAP_CONFIG,
  METERS_PER_UNIT,
  PITCH_DEPTH,
  getDensityColor,
  type DensityPoint,
} from '../utils/heatmap';

export type ShotMapMode = 'heatmap' | 'dots';
export type ShotDot = { x: number; y: number; xg: number | null; isGoal: boolean };

const PITCH_GREEN = '#0b2c1e';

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
  if ([r, g, b].some((v) => Number.isNaN(v))) return hex;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const dotRadius = (xg: number | null) => 2.4 + Math.sqrt(clamp01(xg ?? 0)) * 4.2;

export function Heatmap({
  width,
  height,
  mode = 'heatmap',
  points,
  maxDensity,
  shotDots = [],
}: {
  width: number;
  height: number;
  mode?: ShotMapMode;
  points: DensityPoint[];
  maxDensity: number;
  shotDots?: ShotDot[];
}) {
  const theme = useAppTheme();
  useEffect(() => {
    track('Team.Stats.Heatmap.Rendered', { count: points.length, maxDensity, mode });
  }, [points.length, maxDensity, mode]);

  const padding = FIELD_PADDING;
  const usableWidth = Math.max(0, width - padding * 2);
  const usableHeight = Math.max(0, height - padding * 2);
  const x0 = padding;
  const y0 = padding;
  const y1 = height - padding;
  const midX = x0 + usableWidth / 2;

  // Geometria mezzo campo (porta in alto), derivata da PITCH_DEPTH (unità ≈ 1.05m).
  const depthFrac = (meters: number) => meters / METERS_PER_UNIT / PITCH_DEPTH;
  const paDepth = usableHeight * depthFrac(16.5);
  const gaDepth = usableHeight * depthFrac(5.5);
  const spotY = y0 + usableHeight * depthFrac(11);
  const paWidth = usableWidth * 0.593;
  const gaWidth = usableWidth * 0.269;

  const stroke = withAlpha(theme.colors.white, 0.5);
  const strokeSoft = withAlpha(theme.colors.white, 0.32);
  const dotFill = withAlpha(theme.colors.white, 0.34);
  const goalHalo = withAlpha(theme.colors.success, 0.28);

  const cellSize = HEATMAP_CONFIG.resolution;

  const { nx, ny, values } = useMemo(() => {
    const gx = Math.max(1, Math.ceil(width / cellSize));
    const gy = Math.max(1, Math.ceil(height / cellSize));
    const grid = new Float32Array(gx * gy).fill(0);
    if (mode === 'heatmap') {
      for (const p of points) {
        const i = Math.max(0, Math.min(gx - 1, Math.floor(p.x / cellSize)));
        const j = Math.max(0, Math.min(gy - 1, Math.floor(p.y / cellSize)));
        const idx = i + j * gx;
        const v = maxDensity > 0 ? Math.min(1, p.density / maxDensity) : 0;
        if (v > grid[idx]) grid[idx] = v;
      }
    }
    return { nx: gx, ny: gy, values: grid };
  }, [points, width, height, cellSize, maxDensity, mode]);

  const bands = useMemo<{ d: string; level: number }[]>(() => {
    if (mode !== 'heatmap' || !values.length) return [];
    const thresholds = Array.from(HEATMAP_CONFIG.thresholds);
    const cs = d3contours().size([nx, ny]).thresholds(thresholds)(
      Array.from(values),
    ) as ContourMultiPolygon[];
    const toPath = (coords: ContourMultiPolygon['coordinates']): string => {
      let d = '';
      for (const polygon of coords) {
        for (const ring of polygon) {
          if (!ring.length) continue;
          const [xStart, yStart] = ring[0] as [number, number];
          d += `M ${xStart * cellSize} ${yStart * cellSize}`;
          for (let k = 1; k < ring.length; k++) {
            const [xk, yk] = ring[k] as [number, number];
            d += ` L ${xk * cellSize} ${yk * cellSize}`;
          }
          d += ' Z';
        }
      }
      return d;
    };
    return cs.map((c) => ({ d: toPath(c.coordinates), level: Number(c.value) }));
  }, [values, nx, ny, cellSize, mode]);

  const wrapStyle: ViewStyle = { aspectRatio: width / height, width: '100%' };

  return (
    <View style={wrapStyle}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        <Rect x={0} y={0} width={width} height={height} fill={PITCH_GREEN} rx={12} />

        {/* Heatmap: isobande calde */}
        {mode === 'heatmap'
          ? bands.map((b, idx) => {
              const col = getDensityColor(b.level * maxDensity, maxDensity);
              return (
                <Path
                  key={`band-${idx}`}
                  d={b.d}
                  fill={`rgba(${col.r},${col.g},${col.b},${col.a})`}
                  fillRule="evenodd"
                />
              );
            })
          : null}

        {/* Linee campo (terzo d'attacco, porta in alto) */}
        <Rect
          x={x0}
          y={y0}
          width={usableWidth}
          height={usableHeight}
          fill="none"
          stroke={stroke}
          strokeWidth={1.2}
        />
        <Rect
          x={midX - paWidth / 2}
          y={y0}
          width={paWidth}
          height={paDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        <Rect
          x={midX - gaWidth / 2}
          y={y0}
          width={gaWidth}
          height={gaDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        <Line
          x1={midX - usableWidth * 0.06}
          y1={y0}
          x2={midX + usableWidth * 0.06}
          y2={y0}
          stroke={theme.colors.white}
          strokeWidth={3}
        />
        <Circle cx={midX} cy={spotY} r={2} fill={stroke} />
        <Line x1={x0} y1={y1} x2={width - padding} y2={y1} stroke={strokeSoft} strokeWidth={1} />

        {/* Pallini: ogni tiro (dimensione = xG); gol evidenziati */}
        {mode === 'dots'
          ? shotDots.map((s, idx) => {
              const r = dotRadius(s.xg);
              if (s.isGoal) {
                return (
                  <React.Fragment key={`dot-${idx}`}>
                    <Circle cx={s.x} cy={s.y} r={r + 3} fill={goalHalo} />
                    <Circle
                      cx={s.x}
                      cy={s.y}
                      r={r + 0.5}
                      fill={theme.colors.success}
                      stroke={theme.colors.white}
                      strokeWidth={1.4}
                    />
                  </React.Fragment>
                );
              }
              return <Circle key={`dot-${idx}`} cx={s.x} cy={s.y} r={r} fill={dotFill} />;
            })
          : null}
      </Svg>
    </View>
  );
}
