// File: src/modules/match/completed/ball-coordinates/utils/field.ts
// Descrizione: Utility per il campo di gioco (coordinate, clamp, dimensioni).
// Responsabilità: Convertire coordinate half-field in coordinate schermo e fornire helper matematici.
// Utilizzo: Usato dal componente ShotField per posizionare i marker.
const DEFAULT_FIELD_FALLBACK_X = 25; // percentuale longitudinale (0-50)
const DEFAULT_FIELD_FALLBACK_Y = 50; // percentuale trasversale (0-100)

export type ConvertCoordinatesParams = {
  x: number | null | undefined;
  y: number | null | undefined;
  width: number;
  height: number;
  padding: number;
  heightScale?: number;
  heightOffsetRatio?: number;
};

export type Point = { x: number; y: number };

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}

export function convertCoordinates({
  x,
  y,
  width,
  height,
  padding,
  heightScale = 1,
  heightOffsetRatio = 0,
}: ConvertCoordinatesParams): Point {
  const usableWidth = Math.max(width - padding * 2, 0);
  const usableHeight = Math.max(height - padding * 2, 0);

  const safeX = typeof x === 'number' && Number.isFinite(x) ? x : DEFAULT_FIELD_FALLBACK_X;
  const safeY = typeof y === 'number' && Number.isFinite(y) ? y : DEFAULT_FIELD_FALLBACK_Y;

  const effectiveHeight = usableHeight * Math.max(0, Math.min(1, heightScale));
  const offset = usableHeight * Math.max(0, Math.min(1, heightOffsetRatio));
  const screenY = padding + offset + (safeX / 50) * effectiveHeight;
  const screenX = padding + (safeY / 100) * usableWidth;

  return {
    x: clamp(screenX, padding, width - padding),
    y: clamp(screenY, padding, height - padding),
  };
}
