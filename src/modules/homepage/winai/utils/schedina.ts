// File: src/modules/homepage/winai/utils/schedina.ts
// Descrizione: mappa "umana" dei profili schedina (singola→bomba) sulla scala del rischio.
// La logica di selezione vive in services/schedina.ts; qui solo la resa visiva (colore + posizione
// sulla scala) e il descrittore i18n, per rendere leggibile "dalla più sicura al colpo grosso".

import type { WinAiSchedinaKind } from '../services/schemas';

// Scala calore del rischio: verde (sicura) → rosso (colpo grosso). Estremi allineati a
// theme.accent (#18C36B) e theme.danger (#EF4444); gradini intermedi come costanti (come FLAME_ORANGE).
const SCHEDINA_RISK_RAMP: Record<WinAiSchedinaKind, string> = {
  singola: '#18C36B',
  doppia: '#83C64A',
  tris: '#E7C64A',
  poker: '#F7A83A',
  multipla: '#F2703A',
  bomba: '#EF4444',
};

// Posizione sulla scala (1..6): usata sia per il badge del numero di partite sia per il track.
export const WINAI_SCHEDINA_RISK_STEPS = 6;

const SCHEDINA_RISK_STEP: Record<WinAiSchedinaKind, number> = {
  singola: 1,
  doppia: 2,
  tris: 3,
  poker: 4,
  multipla: 5,
  bomba: 6,
};

export function resolveWinAiSchedinaRiskColor(kind: WinAiSchedinaKind): string {
  return SCHEDINA_RISK_RAMP[kind];
}

export function resolveWinAiSchedinaRiskStep(kind: WinAiSchedinaKind): number {
  return SCHEDINA_RISK_STEP[kind];
}

export function resolveWinAiSchedinaRiskKey(kind: WinAiSchedinaKind): string {
  return `schedina.risk.${kind}`;
}
