// File: src/modules/match/completed/ball-coordinates/utils/shots.ts
// Descrizione: Logica di dominio dei tiri: esito, colore, raggio da xG, sintesi squadra, traduzioni.
// Responsabilità: Mapping consistenti per UI e i18n della tab Ball Coordinates.
// Utilizzo: Componenti e hook del modulo.

import type { AppTheme } from '@/core/theme';

import {
  bc,
  BODY_PART_KEY_MAP,
  OUTCOME_KEY_MAP,
  PLACEMENT_KEY_MAP,
  SITUATION_KEY_MAP,
} from '../i18n/register';
import type { BallCoordinateShot } from '../types';

export type ShotOutcome = 'goal' | 'save' | 'miss' | 'block' | 'post';

// Grigio "murato" (non è un token del tema): valore dinamico, applicato inline.
const BLOCK_COLOR = '#6B7280';

// Applica un alpha a un colore hex (#RRGGBB); ritorna il colore invariato se non riconosciuto.
export function withAlpha(hex: string, alpha: number): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = m[1] ?? '00';
  const g = m[2] ?? '00';
  const b = m[3] ?? '00';
  return `rgba(${parseInt(r, 16)}, ${parseInt(g, 16)}, ${parseInt(b, 16)}, ${alpha})`;
}

function normalizeKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.toString().trim();
  if (!trimmed) return null;
  return trimmed.replace(/_/g, '-').toLowerCase();
}

type OutcomeSource = Pick<BallCoordinateShot, 'shottype' | 'is_goal'>;

// is_goal è la fonte di verità per il gol (coincide con shottype='goal' nel DB, 0 discrepanze).
export function resolveShotOutcome(shot: OutcomeSource | null | undefined): ShotOutcome {
  if (shot?.is_goal === true) return 'goal';
  const key = normalizeKey(shot?.shottype);
  if (key === 'goal') return 'goal';
  if (key === 'save') return 'save';
  if (key === 'block') return 'block';
  if (key === 'post') return 'post';
  return 'miss';
}

export function getOutcomeColor(outcome: ShotOutcome, theme: AppTheme): string {
  switch (outcome) {
    case 'goal':
      return theme.colors.success;
    case 'save':
      return theme.colors.info;
    case 'post':
      return theme.colors.warning;
    case 'block':
      return BLOCK_COLOR;
    case 'miss':
    default:
      return theme.colors.textMuted;
  }
}

export function getShotColor(shot: OutcomeSource | null | undefined, theme: AppTheme): string {
  return getOutcomeColor(resolveShotOutcome(shot), theme);
}

export function isOnTarget(outcome: ShotOutcome): boolean {
  return outcome === 'goal' || outcome === 'save';
}

// I tiri fuori si disegnano "vuoti" (solo contorno) per distinguerli a colpo d'occhio.
export function isHollowOutcome(outcome: ShotOutcome): boolean {
  return outcome === 'miss';
}

// Raggio del pallino in funzione dell'xG: area ∝ xG → raggio ∝ sqrt(xG) (percezione lineare).
export function resolveShotRadius(
  xg: number | null | undefined,
  minRadius = 7,
  maxRadius = 15,
): number {
  const value = typeof xg === 'number' && Number.isFinite(xg) ? Math.max(0, Math.min(1, xg)) : 0;
  return Math.round(minRadius + (maxRadius - minRadius) * Math.sqrt(value));
}

export type TeamShotSummary = {
  shots: number;
  onTarget: number;
  goals: number;
  xg: number;
  xgot: number;
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeTeamShotSummary(shots: BallCoordinateShot[]): TeamShotSummary {
  let onTarget = 0;
  let goals = 0;
  let xg = 0;
  let xgot = 0;
  for (const shot of shots) {
    const outcome = resolveShotOutcome(shot);
    if (outcome === 'goal') goals += 1;
    if (isOnTarget(outcome)) onTarget += 1;
    if (typeof shot.xg === 'number' && Number.isFinite(shot.xg)) xg += shot.xg;
    if (typeof shot.xgot === 'number' && Number.isFinite(shot.xgot)) xgot += shot.xgot;
  }
  return { shots: shots.length, onTarget, goals, xg: round2(xg), xgot: round2(xgot) };
}

export function formatXg(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return value.toFixed(2);
}

// --- Traduzioni --------------------------------------------------------------

function translateByMap(
  value: string | null | undefined,
  map: Record<string, string>,
): string | null {
  const key = normalizeKey(value);
  if (!key) return null;
  if (!map[key]) return null;
  return bc(map[key]);
}

export function translateShotOutcome(outcome: ShotOutcome): string {
  return bc(OUTCOME_KEY_MAP[outcome] ?? 'unknown');
}

export function translateShotSituation(situation: string | null | undefined): string | null {
  return (
    translateByMap(situation, SITUATION_KEY_MAP) ??
    (typeof situation === 'string' && situation.trim().length > 0 ? situation : null)
  );
}

export function translateShotBodyPart(bodyPart: string | null | undefined): string | null {
  return (
    translateByMap(bodyPart, BODY_PART_KEY_MAP) ??
    (typeof bodyPart === 'string' && bodyPart.trim().length > 0 ? bodyPart : null)
  );
}

// goalmouth_location ("low-centre", "high-left", "close-right"…) → composizione tradotta.
export function translateShotPlacement(location: string | null | undefined): string | null {
  const key = normalizeKey(location);
  if (!key) return null;
  const parts = key
    .split('-')
    .map((atom) => (PLACEMENT_KEY_MAP[atom] ? bc(PLACEMENT_KEY_MAP[atom]) : null))
    .filter((label): label is string => Boolean(label));
  if (parts.length === 0) return null;
  return parts.join(' ');
}

export type ShotDetailsViewModel = BallCoordinateShot & {
  outcome: ShotOutcome;
  color: string;
  labels: {
    outcome: string;
    situation: string | null;
    bodyPart: string | null;
    placement: string | null;
  };
};

export function mapShotDetails(
  shot: BallCoordinateShot | null | undefined,
  theme: AppTheme,
): ShotDetailsViewModel | null {
  if (!shot) return null;
  const outcome = resolveShotOutcome(shot);
  return {
    ...shot,
    outcome,
    color: getOutcomeColor(outcome, theme),
    labels: {
      outcome: translateShotOutcome(outcome),
      situation: translateShotSituation(shot.situation),
      bodyPart: translateShotBodyPart(shot.bodypart),
      placement: translateShotPlacement(shot.goalmouth_location),
    },
  };
}
