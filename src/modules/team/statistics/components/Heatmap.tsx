// File: src/modules/team/statistics/components/Heatmap.tsx
// Descrizione: Heatmap lisciata (isobande) per visualizzare densità di tiri su campo.
// Responsabilità: Convertire punti densità in bande SVG e disegnare overlay del campo.
// Utilizzo: Componente visuale nel tab Team Statistics.

// Import librerie di base
import { contours as d3contours } from 'd3-contour';
import type { ContourMultiPolygon } from 'd3-contour';
import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { Rect, Svg, Line, Circle, Path } from 'react-native-svg';

// Import helper/utilità
import { track } from '@/core/analytics';

// Import componenti/moduli interni
import { UI } from '../constants/ui';
import type { DensityPoint } from '../utils/heatmap';
import { getDensityColor } from '../utils/heatmap';

export function Heatmap({
  width,
  height,
  points,
  maxDensity,
  showLegend = UI.heatmap.showLegend,
}: {
  width: number;
  height: number;
  points: DensityPoint[];
  maxDensity: number;
  showLegend?: boolean;
}) {
  useEffect(() => {
    track('Team.Stats.Heatmap.Rendered', { count: points.length, maxDensity });
  }, [points.length, maxDensity]);

  // Draw soccer pitch overlay lines
  const padding = 15; // must match utils/heatmap convertCoordinates()
  const usableWidth = Math.max(0, width - padding * 2);
  const usableHeight = Math.max(0, height - padding * 2);
  const x0 = padding;
  const x1 = width - padding;
  const y0 = padding;
  const y1 = height - padding;
  const midY = y0 + usableHeight / 2;
  const midX = x0 + usableWidth / 2;

  // Proportions based on standard field dimensions (relative ratios)
  const PENALTY_DEPTH = 0.157; // ~16.5m / 105m
  const PENALTY_WIDTH = 0.593; // ~40.3m / 68m
  const GOAL_DEPTH = 0.052; // ~5.5m / 105m
  const GOAL_WIDTH = 0.269; // ~18.3m / 68m
  const SPOT_DIST = 0.105; // ~11m / 105m
  const CENTER_CIRCLE_R = Math.min(usableWidth, usableHeight) * 0.12;

  const paDepth = usableHeight * PENALTY_DEPTH;
  const paWidth = usableWidth * PENALTY_WIDTH;
  const gaDepth = usableHeight * GOAL_DEPTH;
  const gaWidth = usableWidth * GOAL_WIDTH;

  const paLeftX = midX - paWidth / 2;
  const gaLeftX = midX - gaWidth / 2;

  const stroke = 'rgba(224,224,224,0.35)';
  const strokeBold = 'rgba(224,224,224,0.5)';

  const cellSize = UI.heatmap.resolution;

  // Build a normalized grid (0..1) from density points at the current resolution
  const { nx, ny, values } = useMemo(() => {
    const nx = Math.max(1, Math.ceil(width / cellSize));
    const ny = Math.max(1, Math.ceil(height / cellSize));
    const values = new Float32Array(nx * ny).fill(0);

    for (const p of points) {
      const i = Math.max(0, Math.min(nx - 1, Math.floor(p.x / cellSize)));
      const j = Math.max(0, Math.min(ny - 1, Math.floor(p.y / cellSize)));
      const idx = i + j * nx;
      const v = maxDensity > 0 ? Math.min(1, p.density / maxDensity) : 0;
      // take the maximum contribution for this cell
      if (v > values[idx]) values[idx] = v;
    }
    return { nx, ny, values };
  }, [points, width, height, cellSize, maxDensity]);

  // Compute smooth isobands (classic heatmap zones)
  const bands = useMemo<{ d: string; level: number }[]>(() => {
    if (!values.length) return [];
    // Discrete normalized thresholds for banding (TS-003)
    const thresholds = Array.from(UI.heatmap.thresholds);
    const cs = d3contours().size([nx, ny]).thresholds(thresholds)(
      Array.from(values),
    ) as ContourMultiPolygon[];

    const toPath = (coords: ContourMultiPolygon['coordinates']): string => {
      // coords: number[][][] -> MultiPolygon: [ [ring1[], ring2(hole)[], ...], ... ]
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
  }, [values, nx, ny, cellSize]);

  return (
    <View>
      <Svg width={width} height={height}>
        {/* Background */}
        <Rect x={0} y={0} width={width} height={height} fill={UI.colors.surface} />
        {/* TS-005: layer per intercettare tap e tracciare interazioni */}
        <Rect
          x={0}
          y={0}
          width={width}
          height={height}
          fill="transparent"
          onPress={() => track('Team.Stats.Heatmap.Tap', { width, height })}
        />

        {/* Smooth heatmap zones */}
        {bands.map((b, idx) => {
          const col = getDensityColor(b.level * maxDensity, maxDensity);
          const opacity = Math.max(0.4, Math.min(0.85, col.a));
          return (
            <Path
              key={`band-${idx}`}
              d={b.d}
              fill={`rgba(${col.r},${col.g},${col.b},${opacity})`}
              fillRule="evenodd"
            />
          );
        })}

        {/* Pitch outline */}
        <Rect
          x={x0}
          y={y0}
          width={usableWidth}
          height={usableHeight}
          fill="none"
          stroke={strokeBold}
          strokeWidth={1}
        />

        {/* Halfway line */}
        <Line x1={x0} y1={midY} x2={x1} y2={midY} stroke={stroke} strokeWidth={1} />

        {/* Center circle */}
        <Circle
          cx={midX}
          cy={midY}
          r={CENTER_CIRCLE_R}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        {/* Center spot */}
        <Circle cx={midX} cy={midY} r={2} fill={strokeBold} />

        {/* Top penalty area */}
        <Rect
          x={paLeftX}
          y={y0}
          width={paWidth}
          height={paDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        {/* Top goal area */}
        <Rect
          x={gaLeftX}
          y={y0}
          width={gaWidth}
          height={gaDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        {/* Top penalty spot */}
        <Circle cx={midX} cy={y0 + usableHeight * SPOT_DIST} r={2} fill={strokeBold} />

        {/* Bottom penalty area */}
        <Rect
          x={paLeftX}
          y={y1 - paDepth}
          width={paWidth}
          height={paDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        {/* Bottom goal area */}
        <Rect
          x={gaLeftX}
          y={y1 - gaDepth}
          width={gaWidth}
          height={gaDepth}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
        />
        {/* Bottom penalty spot */}
        <Circle cx={midX} cy={y1 - usableHeight * SPOT_DIST} r={2} fill={strokeBold} />
        {/* Legend discreta opzionale (TS-003): inline nello stesso SVG per ridurre overdraw */}
        {showLegend && (
          <>
            {UI.heatmap.thresholds.map((t, i) => {
              const c = getDensityColor(t * maxDensity, maxDensity);
              const swOpacity = Math.max(0.4, Math.min(0.85, c.a));
              const swColor = `rgba(${c.r},${c.g},${c.b},${swOpacity})`;
              const swW = 16;
              const swH = 10;
              const gap = 4;
              const margin = 8;
              const lx = width - margin - swW;
              const ly = height - margin - (i + 1) * (swH + gap);
              return (
                <Rect
                  key={`legend-${i}`}
                  x={lx}
                  y={ly}
                  width={swW}
                  height={swH}
                  fill={swColor}
                  rx={2}
                  ry={2}
                />
              );
            })}
          </>
        )}
      </Svg>
    </View>
  );
}
