// File: src/modules/match/completed/ball-coordinates/utils/field.ts
// Geometria pura per Campo e Porta. Le coordinate sorgente non vengono mai mutate.

import type { BallCoordinateShot } from '../types';

export type Point = { x: number; y: number };
export type EdgeDirection = 'bottom' | 'left' | 'right' | 'top';
export type ProjectedMarker = { point: Point; outside: EdgeDirection[] };

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}

function finiteOr(value: number | null | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

// --- Mezzo campo -----------------------------------------------------------

export const PITCH_DEPTH = 58;
export const PITCH_MIN_DEPTH = 44;
export const PITCH_MAX_DEPTH = 68;
const DEFAULT_DISTANCE = 16;
const DEFAULT_WIDTH = 50;

export type ProjectToPitchParams = {
  x: number | null | undefined;
  y: number | null | undefined;
  width: number;
  height: number;
  padding?: number;
  depth?: number;
};

export function getPitchViewportDepth(shots: BallCoordinateShot[]): number {
  const farthest = shots.reduce((max, shot) => {
    const distance = finiteOr(shot.playercoordinates_x, 0);
    return Math.max(max, distance);
  }, 0);
  return clamp(Math.ceil(farthest * 1.08), PITCH_MIN_DEPTH, PITCH_MAX_DEPTH);
}

// Porta sempre in alto: la distanza cresce verso il basso. La larghezza del
// campo è già nella prospettiva del tiratore e non deve essere ribaltata.
export function projectToPitch({
  x,
  y,
  width,
  height,
  padding = 0,
  depth = PITCH_DEPTH,
}: ProjectToPitchParams): Point {
  const usableWidth = Math.max(width - padding * 2, 0);
  const usableHeight = Math.max(height - padding * 2, 0);
  const safeX = finiteOr(x, DEFAULT_DISTANCE);
  const safeY = finiteOr(y, DEFAULT_WIDTH);
  return {
    x: padding + (clamp(safeY, 0, 100) / 100) * usableWidth,
    y: padding + (clamp(safeX, 0, depth) / depth) * usableHeight,
  };
}

export function projectToPitchMarker(params: ProjectToPitchParams): ProjectedMarker {
  const depth = params.depth ?? PITCH_DEPTH;
  const safeX = finiteOr(params.x, DEFAULT_DISTANCE);
  const safeY = finiteOr(params.y, DEFAULT_WIDTH);
  const outside: EdgeDirection[] = [];
  if (safeY < 0) outside.push('left');
  if (safeY > 100) outside.push('right');
  if (safeX < 0) outside.push('top');
  if (safeX > depth) outside.push('bottom');
  return { point: projectToPitch({ ...params, depth }), outside };
}

// --- Porta -----------------------------------------------------------------

export const GOAL_POST_LEFT = 45.2;
export const GOAL_POST_RIGHT = 54.8;
export const GOAL_CROSSBAR_Z = 38;

// Median contact coordinates observed on real `shottype = post` events.
// They describe the centre of the ball at impact, which sits just outside the
// inner goal boundary above. Projection uses these values so post markers land
// on the photographed woodwork without outcome-specific snapping.
export const GOAL_POST_CONTACT_LEFT = 44.65;
export const GOAL_POST_CONTACT_RIGHT = 55.35;
export const GOAL_CROSSBAR_CONTACT_Z = 39.2;
export const GOAL_BACKGROUND_ASPECT_RATIO = 4 / 3;

// Pixel-calibrated against ball-coordinates-goal-v3.png (1448x1086). Bright
// neutral-pixel centroids place the posts at x=372.34/1073.75, the crossbar
// at y=471.00 and the ground line at y=748.48. The photograph already contains
// the exterior pitch/stadium space, so it can fill a 4:3 canvas without gutters.
export const GOAL_VISUAL_FRAME = {
  bottom: 0.689208,
  left: 0.257141,
  right: 0.74154,
  top: 0.433702,
} as const;

// SofaScore salva goalmouthcoordinates_y con l'asse opposto alla vista del
// tiratore: raw.draw.goal.x = 100 - goalmouthcoordinates_y.
export function goalMouthToShooterX(gy: number): number {
  return 100 - gy;
}

export type ProjectToGoalParams = {
  gy: number | null | undefined;
  gz: number | null | undefined;
  width: number;
  height: number;
  padding?: number;
  edgeInset?: number;
};

export function projectToGoal({ gy, gz, width, height, padding = 0 }: ProjectToGoalParams): Point {
  const usableWidth = Math.max(width - padding * 2, 0);
  const usableHeight = Math.max(height - padding * 2, 0);
  const rawY = finiteOr(gy, 50);
  const shooterX = goalMouthToShooterX(rawY);
  const safeZ = finiteOr(gz, 10);
  const frameLeft = padding + GOAL_VISUAL_FRAME.left * usableWidth;
  const frameRight = padding + GOAL_VISUAL_FRAME.right * usableWidth;
  const frameTop = padding + GOAL_VISUAL_FRAME.top * usableHeight;
  const frameBottom = padding + GOAL_VISUAL_FRAME.bottom * usableHeight;
  const rawX =
    frameLeft +
    ((shooterX - GOAL_POST_CONTACT_LEFT) / (GOAL_POST_CONTACT_RIGHT - GOAL_POST_CONTACT_LEFT)) *
      (frameRight - frameLeft);
  const rawPointY = frameBottom - (safeZ / GOAL_CROSSBAR_CONTACT_Z) * (frameBottom - frameTop);
  return {
    x: clamp(rawX, padding, padding + usableWidth),
    y: clamp(rawPointY, padding, padding + usableHeight),
  };
}

export function projectToGoalMarker(params: ProjectToGoalParams): ProjectedMarker {
  const shooterX = goalMouthToShooterX(finiteOr(params.gy, 50));
  const z = finiteOr(params.gz, 10);
  const usableWidth = Math.max(params.width - (params.padding ?? 0) * 2, 0);
  const usableHeight = Math.max(params.height - (params.padding ?? 0) * 2, 0);
  const frameWidth = GOAL_VISUAL_FRAME.right - GOAL_VISUAL_FRAME.left;
  const frameHeight = GOAL_VISUAL_FRAME.bottom - GOAL_VISUAL_FRAME.top;
  const relativeX =
    GOAL_VISUAL_FRAME.left +
    ((shooterX - GOAL_POST_CONTACT_LEFT) / (GOAL_POST_CONTACT_RIGHT - GOAL_POST_CONTACT_LEFT)) *
      frameWidth;
  const relativeY = GOAL_VISUAL_FRAME.bottom - (z / GOAL_CROSSBAR_CONTACT_Z) * frameHeight;
  const outside: EdgeDirection[] = [];
  if (relativeX < 0 || usableWidth === 0) outside.push('left');
  if (relativeX > 1) outside.push('right');
  if (relativeY < 0 || usableHeight === 0) outside.push('top');
  if (relativeY > 1) outside.push('bottom');
  const projected = projectToGoal(params);
  const edgeInset = clamp(
    params.edgeInset ?? params.padding ?? 0,
    params.padding ?? 0,
    Math.max(0, Math.min(params.width, params.height) / 2),
  );
  return {
    point: {
      x: outside.includes('left')
        ? edgeInset
        : outside.includes('right')
          ? params.width - edgeInset
          : projected.x,
      y: outside.includes('top')
        ? edgeInset
        : outside.includes('bottom')
          ? params.height - edgeInset
          : projected.y,
    },
    outside,
  };
}

export function isOnFrame(gy: number | null | undefined, gz: number | null | undefined): boolean {
  if (typeof gy !== 'number' || !Number.isFinite(gy)) return false;
  if (typeof gz !== 'number' || !Number.isFinite(gz)) return false;
  const shooterX = goalMouthToShooterX(gy);
  return shooterX >= GOAL_POST_LEFT && shooterX <= GOAL_POST_RIGHT && gz <= GOAL_CROSSBAR_Z;
}
