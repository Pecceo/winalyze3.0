// File: src/modules/team/statistics/utils/heatmap.ts
// Descrizione: Utilità per conversione coordinate e calcolo KDE heatmap.
// Responsabilità: Incapsulare logica pesante e memorizzabile per rendering Heatmap.
// Utilizzo: import { convertCoordinates, calculateKDEHeatmap } from '@/modules/team/statistics/utils/heatmap';

export type HeatmapConfig = {
  resolution: number;
  kernelRadius: number;
  intensity: number;
  alphaFloor: number;
  colorBrightness: number;
  discrete: boolean;
  thresholds: readonly number[];
  showLegend: boolean;
};

export const HEATMAP_CONFIG: HeatmapConfig = {
  resolution: 8, // base grid step in px
  kernelRadius: 10, // base Gaussian kernel radius in px
  intensity: 0.9, // global alpha multiplier (0-1)
  alphaFloor: 0.08, // min alpha to keep low-density visible
  colorBrightness: 0.85, // global color brightness multiplier (0-1) to soften colors
  // TS-003: opzioni discrete/legend
  discrete: true,
  thresholds: [0.12, 0.24, 0.38, 0.52, 0.68, 0.82, 0.92],
  showLegend: true,
};

// Helpers per device scale (TS-004)
export function scaleHeatmap(base: HeatmapConfig, scale: number): HeatmapConfig {
  const s = Math.max(0.75, Math.min(scale, 1.5));
  return {
    ...base,
    resolution: Math.max(4, Math.round(base.resolution * s)),
    kernelRadius: Math.max(6, Math.round(base.kernelRadius * s)),
  };
}

export function convertCoordinates(
  x: number | null | undefined,
  y: number | null | undefined,
  fieldWidth = 350,
  fieldHeight = 300,
) {
  const padding = 15;
  const usableWidth = fieldWidth - padding * 2;
  const usableHeight = fieldHeight - padding * 2;

  const safeX = x !== null && x !== undefined && !Number.isNaN(x) ? x : 25;
  const safeY = y !== null && y !== undefined && !Number.isNaN(y) ? y : 50;

  // Clamp source coordinates to [0,100]
  const nx = Math.max(0, Math.min(100, safeX));
  const ny = Math.max(0, Math.min(100, safeY));

  // Map: X = lunghezza (verticale), Y = larghezza (orizzontale), scala 0..100
  const screenY = padding + (nx / 100) * usableHeight; // FIX: 50 -> 100
  const screenX = padding + (ny / 100) * usableWidth;

  return {
    x: Math.max(padding, Math.min(fieldWidth - padding, screenX)),
    y: Math.max(padding, Math.min(fieldHeight - padding, screenY)),
  };
}

export type DensityPoint = { x: number; y: number; density: number };

export function calculateKDEHeatmap(
  points: Array<{ x: number; y: number; intensity?: number }>,
  configOverride?: Partial<HeatmapConfig>,
) {
  const fieldWidth = 350;
  const fieldHeight = 300;
  // Permette di adattare dinamicamente la risoluzione e il kernel
  const base = HEATMAP_CONFIG;
  const merged: HeatmapConfig = { ...base, ...(configOverride ?? {}) } as HeatmapConfig;
  const { resolution, kernelRadius } = merged;

  if (points.length === 0)
    return { densityPoints: [] as DensityPoint[], maxDensity: 0, fieldWidth, fieldHeight };

  const densityPoints: DensityPoint[] = [];
  let maxDensity = 0;

  for (let x = 0; x < fieldWidth; x += resolution) {
    for (let y = 0; y < fieldHeight; y += resolution) {
      let density = 0;

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (!p) continue;
        const dx = x - p.x;
        const dy = y - p.y;
        const distance2 = dx * dx + dy * dy;
        const kernelValue = Math.exp(-distance2 / (2 * kernelRadius * kernelRadius));
        density += kernelValue * (p.intensity ?? 1);
      }

      if (density > 0.01) {
        densityPoints.push({ x, y, density });
        if (density > maxDensity) maxDensity = density;
      }
    }
  }

  return { densityPoints, maxDensity, fieldWidth, fieldHeight };
}

export function getDensityColor(density: number, maxDensity: number) {
  if (maxDensity === 0) return { r: 0, g: 0, b: 0, a: 0 };

  const normalized = Math.min(1, Math.max(0, density / maxDensity));
  const intensity = Math.max(HEATMAP_CONFIG.alphaFloor, normalized * HEATMAP_CONFIG.intensity);

  // Muted gradient: low -> high = soft green -> soft yellow -> soft orange -> soft red
  // Stops (approx):
  //  - soft green:  rgb(0, 210, 120)
  //  - soft yellow: rgb(230, 210, 0)
  //  - soft orange: rgb(230, 140, 0)
  //  - soft red:    rgb(220, 40, 30)
  let r = 0;
  let g = 0;
  let b = 0;

  if (normalized < 0.33) {
    // soft green -> soft yellow
    const t = normalized / 0.33;
    r = Math.round(0 + (230 - 0) * t); // 0 -> 230
    g = Math.round(210); // keep green capped
    b = 0; // keep warm, avoid cyan
  } else if (normalized < 0.66) {
    // soft yellow -> soft orange
    const t = (normalized - 0.33) / 0.33;
    r = 230; // constant
    g = Math.round(210 + (140 - 210) * t); // 210 -> 140
    b = 0;
  } else {
    // soft orange -> soft red
    const t = (normalized - 0.66) / 0.34;
    r = Math.round(230 + (220 - 230) * t); // 230 -> 220
    g = Math.round(140 + (40 - 140) * t); // 140 -> 40
    b = Math.round(0 + (30 - 0) * t); // 0 -> 30 (tiny blue to calm the red)
  }

  // Apply global brightness multiplier
  const brightness = HEATMAP_CONFIG.colorBrightness ?? 1;
  r = Math.min(255, Math.max(0, Math.round(r * brightness)));
  g = Math.min(255, Math.max(0, Math.round(g * brightness)));
  b = Math.min(255, Math.max(0, Math.round(b * brightness)));

  return { r, g, b, a: intensity };
}
