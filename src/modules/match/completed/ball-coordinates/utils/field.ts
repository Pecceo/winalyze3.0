// File: src/modules/match/completed/ball-coordinates/utils/field.ts
// Descrizione: Geometria pura per proiettare i tiri sul mezzo campo e nella cornice porta.
// Responsabilità: Convertire le coordinate del DB (origine tiro + porta) in pixel schermo.
// Utilizzo: Usato da PitchShotMap e GoalView per posizionare i pallini.
//
// Sistema coordinate DB (verificato su `ballcoordinates`):
//  - playercoordinates_x = distanza dalla porta (0 = linea di porta), ~0..90 (i tiri stanno a 0..40)
//  - playercoordinates_y = larghezza campo 0..100 (50 = centro)
//  - goalmouthcoordinates_y = larghezza allo specchio: pali reali a ~45.2 / 54.8
//  - goalmouthcoordinates_z = altezza allo specchio: 0 = terra, traversa ~38

export type Point = { x: number; y: number };

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}

// --- Mezzo campo (mappa tiri) ---------------------------------------------

// Profondità mostrata (distanza dalla porta). Copre l'area tiro; oltre viene clampato.
export const PITCH_DEPTH = 58;
const DEFAULT_DISTANCE = 16;
const DEFAULT_WIDTH = 50;

export type ProjectToPitchParams = {
  x: number | null | undefined; // distanza dalla porta
  y: number | null | undefined; // larghezza 0..100
  width: number;
  height: number;
  padding?: number;
};

// Porta in ALTO: x (distanza) → verticale (0 = alto), y (larghezza) → orizzontale.
export function projectToPitch({ x, y, width, height, padding = 0 }: ProjectToPitchParams): Point {
  const usableWidth = Math.max(width - padding * 2, 0);
  const usableHeight = Math.max(height - padding * 2, 0);
  const safeX = typeof x === 'number' && Number.isFinite(x) ? x : DEFAULT_DISTANCE;
  const safeY = typeof y === 'number' && Number.isFinite(y) ? y : DEFAULT_WIDTH;
  const screenY = padding + (clamp(safeX, 0, PITCH_DEPTH) / PITCH_DEPTH) * usableHeight;
  const screenX = padding + (clamp(safeY, 0, 100) / 100) * usableWidth;
  return { x: screenX, y: screenY };
}

// --- Cornice porta (vista placement) --------------------------------------

export const GOAL_POST_LEFT = 45.2;
export const GOAL_POST_RIGHT = 54.8;
export const GOAL_CROSSBAR_Z = 38;

const GOAL_WIDTH = GOAL_POST_RIGHT - GOAL_POST_LEFT;
// Finestra di visualizzazione: un margine (≈ larghezza porta) attorno ai pali/traversa
// così i tiri larghi/alti compaiono appena FUORI dalla cornice.
const DISPLAY_Y_MIN = GOAL_POST_LEFT - GOAL_WIDTH;
const DISPLAY_Y_MAX = GOAL_POST_RIGHT + GOAL_WIDTH;
const DISPLAY_Z_MAX = GOAL_CROSSBAR_Z * 1.55;

// Rettangolo della cornice (pali+traversa) come frazioni 0..1 della finestra, per disegnarla.
export const GOAL_FRAME = {
  left: (GOAL_POST_LEFT - DISPLAY_Y_MIN) / (DISPLAY_Y_MAX - DISPLAY_Y_MIN),
  right: (GOAL_POST_RIGHT - DISPLAY_Y_MIN) / (DISPLAY_Y_MAX - DISPLAY_Y_MIN),
  top: 1 - GOAL_CROSSBAR_Z / DISPLAY_Z_MAX,
} as const;

export type ProjectToGoalParams = {
  gy: number | null | undefined; // goalmouth y (larghezza)
  gz: number | null | undefined; // goalmouth z (altezza)
  width: number;
  height: number;
  padding?: number;
};

// Un tiro dentro [pali]×[0..traversa] cade dentro la cornice; largo/alto cade fuori.
export function projectToGoal({ gy, gz, width, height, padding = 0 }: ProjectToGoalParams): Point {
  const usableWidth = Math.max(width - padding * 2, 0);
  const usableHeight = Math.max(height - padding * 2, 0);
  const safeY =
    typeof gy === 'number' && Number.isFinite(gy) ? gy : (GOAL_POST_LEFT + GOAL_POST_RIGHT) / 2;
  const safeZ = typeof gz === 'number' && Number.isFinite(gz) ? gz : 10;
  const fx =
    (clamp(safeY, DISPLAY_Y_MIN, DISPLAY_Y_MAX) - DISPLAY_Y_MIN) / (DISPLAY_Y_MAX - DISPLAY_Y_MIN);
  const fz = clamp(safeZ, 0, DISPLAY_Z_MAX) / DISPLAY_Z_MAX;
  const screenX = padding + fx * usableWidth;
  const screenY = padding + (1 - fz) * usableHeight; // z=0 → terra (in basso)
  return { x: screenX, y: screenY };
}

// True se il tiro è nello specchio (dentro i pali e sotto la traversa).
export function isOnFrame(gy: number | null | undefined, gz: number | null | undefined): boolean {
  if (typeof gy !== 'number' || !Number.isFinite(gy)) return false;
  if (typeof gz !== 'number' || !Number.isFinite(gz)) return false;
  return gy >= GOAL_POST_LEFT && gy <= GOAL_POST_RIGHT && gz <= GOAL_CROSSBAR_Z;
}
