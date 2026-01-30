// File: src/modules/match/completed/ball-coordinates/utils/shots.ts
// Descrizione: Helper legati ai tiri (colori, icone, traduzioni outcome/situation/bodypart).
// Responsabilità: Fornire mapping consistenti per UI e i18n della tab Ball Coordinates.
// Utilizzo: Componenti e hook del modulo.

import type { AppTheme } from '@/core/theme';

import { bc, BODY_PART_KEY_MAP, OUTCOME_KEY_MAP, SITUATION_KEY_MAP } from '../i18n/register';
import type { BallCoordinateShot } from '../types';

export type ShotOutcomeColors = {
  goal: string;
  save: string;
  miss: string;
  block: string;
  post: string;
  default: string;
};

export const getShotOutcomeColors = (theme: AppTheme): ShotOutcomeColors => ({
  goal: theme.colors.success,
  save: theme.colors.warning,
  miss: theme.colors.danger,
  block: '#6b7280',
  post: '#8b5cf6',
  default: theme.colors.accent,
});

const OUTCOME_ICONS: Record<string, string> = {
  goal: '⚽',
  save: '🥅',
  miss: '❌',
  block: '🛡️',
  post: '🎯',
};

function normalizeKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.toString().trim();
  if (!trimmed) return null;
  return trimmed.replace(/_/g, '-').toLowerCase();
}

export function getShotColor(outcome: string | null | undefined, theme: AppTheme): string {
  const colors = getShotOutcomeColors(theme);
  const key = normalizeKey(outcome);
  if (key && key in colors) return colors[key as keyof ShotOutcomeColors];
  return colors.default;
}

export function getShotIcon(outcome: string | null | undefined): string {
  const key = normalizeKey(outcome);
  if (key && OUTCOME_ICONS[key]) return OUTCOME_ICONS[key];
  return '🔴';
}

// Le mappe OUTCOME_KEY_MAP, SITUATION_KEY_MAP e BODY_PART_KEY_MAP sono ora
// centralizzate in i18n/register.ts ed importate qui.

function translateByMap(
  value: string | null | undefined,
  map: Record<string, string>,
): string | null {
  const key = normalizeKey(value);
  if (!key) return null;
  if (!map[key]) return null;
  return bc(map[key]);
}

export function translateShotOutcome(outcome: string | null | undefined): string {
  return translateByMap(outcome, OUTCOME_KEY_MAP) ?? bc('unknown');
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
    (typeof bodyPart === 'string' && bodyPart.trim().length > 0 ? bodyPart : bc('unknown'))
  );
}

export function formatShotLabel(shot: BallCoordinateShot): string {
  return translateShotOutcome(shot.shottype);
}

export type ShotDetailsViewModel = BallCoordinateShot & {
  color: string;
  icon: string;
  labels: {
    outcome: string;
    situation: string | null;
    bodyPart: string | null;
  };
};

export function mapShotDetails(
  shot: BallCoordinateShot | null | undefined,
  theme: AppTheme,
): ShotDetailsViewModel | null {
  if (!shot) return null;
  const color = getShotColor(shot.shottype, theme);
  const icon = getShotIcon(shot.shottype);
  const outcomeLabel = translateShotOutcome(shot.shottype);
  const situationLabel = translateShotSituation(shot.situation);
  const bodyPartLabel = translateShotBodyPart(shot.bodypart);

  return {
    ...shot,
    color,
    icon,
    labels: {
      outcome: outcomeLabel,
      situation: situationLabel,
      bodyPart: bodyPartLabel,
    },
  };
}
