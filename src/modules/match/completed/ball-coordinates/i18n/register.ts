// File: src/modules/match/completed/ball-coordinates/i18n/register.ts
// Descrizione: Registrazione bundle i18n per il modulo Ball Coordinates (partite concluse).
// Responsabilità: Caricare risorse it/en nel namespace dedicato e fornire helper typed.
// Utilizzo: chiamare bc(key, ...) per tradurre; registrazione lazy.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import en from './en.json';
import it from './it.json';

export const BALL_COORDS_I18N_NAMESPACE = 'match.ballCoordinates';

let registered = false;

export function registerBallCoordinatesI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', BALL_COORDS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', BALL_COORDS_I18N_NAMESPACE, en, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function bc(
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
): string {
  registerBallCoordinatesI18n();
  return t(key, fallback, { ns: BALL_COORDS_I18N_NAMESPACE, ...(params ?? {}) });
}

export const OUTCOME_KEY_MAP: Record<string, string> = {
  goal: 'outcome.goal',
  save: 'outcome.save',
  miss: 'outcome.miss',
  block: 'outcome.block',
  post: 'outcome.post',
  assisted: 'outcome.assisted',
};

export const SITUATION_KEY_MAP: Record<string, string> = {
  'free-kick': 'situation.freeKick',
  'set-piece': 'situation.setPiece',
  'fast-break': 'situation.fastBreak',
  corner: 'situation.corner',
  regular: 'situation.openPlay',
  penalty: 'situation.penalty',
};

export const BODY_PART_KEY_MAP: Record<string, string> = {
  head: 'bodyPart.head',
  'left-foot': 'bodyPart.leftFoot',
  'right-foot': 'bodyPart.rightFoot',
  chest: 'bodyPart.chest',
  other: 'bodyPart.other',
};
