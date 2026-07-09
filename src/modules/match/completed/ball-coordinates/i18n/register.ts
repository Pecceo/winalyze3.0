// File: src/modules/match/completed/ball-coordinates/i18n/register.ts
// Descrizione: Registrazione bundle i18n per il modulo Ball Coordinates (partite concluse).
// Responsabilità: Caricare le risorse nelle 6 lingue e fornire helper + mappe DB→chiave.
// Utilizzo: chiamare bc(key, ...) per tradurre; registrazione lazy.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const BALL_COORDS_I18N_NAMESPACE = 'match.ballCoordinates';

let registered = false;

export function registerBallCoordinatesI18n() {
  if (registered) return;
  try {
    void t('common.vs');
    i18next.addResourceBundle('it', BALL_COORDS_I18N_NAMESPACE, it, true, true);
    i18next.addResourceBundle('en', BALL_COORDS_I18N_NAMESPACE, en, true, true);
    i18next.addResourceBundle('de', BALL_COORDS_I18N_NAMESPACE, de, true, true);
    i18next.addResourceBundle('es', BALL_COORDS_I18N_NAMESPACE, es, true, true);
    i18next.addResourceBundle('fr', BALL_COORDS_I18N_NAMESPACE, fr, true, true);
    i18next.addResourceBundle('pt', BALL_COORDS_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore
  }
}

export function bc(key: string, fallback?: string, params?: Record<string, unknown>): string {
  registerBallCoordinatesI18n();
  return t(key, fallback, { ns: BALL_COORDS_I18N_NAMESPACE, ...(params ?? {}) });
}

// Esito reale del DB (`shottype` / `is_goal`) → chiave i18n. Valori reali: goal/save/miss/block/post.
export const OUTCOME_KEY_MAP: Record<string, string> = {
  goal: 'outcome.goal',
  save: 'outcome.save',
  miss: 'outcome.miss',
  block: 'outcome.block',
  post: 'outcome.post',
};

// Situazioni reali del DB (8 valori) → chiave i18n.
export const SITUATION_KEY_MAP: Record<string, string> = {
  assisted: 'situation.assisted',
  regular: 'situation.openPlay',
  corner: 'situation.corner',
  'fast-break': 'situation.fastBreak',
  'set-piece': 'situation.setPiece',
  'throw-in-set-piece': 'situation.throwInSetPiece',
  'free-kick': 'situation.freeKick',
  penalty: 'situation.penalty',
};

// Parti del corpo reali del DB → chiave i18n.
export const BODY_PART_KEY_MAP: Record<string, string> = {
  head: 'bodyPart.head',
  'left-foot': 'bodyPart.leftFoot',
  'right-foot': 'bodyPart.rightFoot',
  other: 'bodyPart.other',
};

// Atomi di `goalmouth_location` (low/high/close/left/right/centre) → chiave i18n.
export const PLACEMENT_KEY_MAP: Record<string, string> = {
  low: 'placement.low',
  high: 'placement.high',
  close: 'placement.close',
  left: 'placement.left',
  right: 'placement.right',
  centre: 'placement.centre',
};
