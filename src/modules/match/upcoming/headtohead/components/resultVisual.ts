// File: src/modules/match/upcoming/headtohead/components/resultVisual.ts
// Descrizione: Colore e lettera di un esito W/D/L, condivisi da intestazione e lista sfide.
// Responsabilità: Un solo punto in cui l'esito diventa colore del tema o lettera tradotta, cosi'
// una futura modifica non deve ricordarsi di toccare piu' copie della stessa mappatura.
// Utilizzo: H2HHeaderCard per i pallini, MeetingRow per bordo, punteggio e chip esito.

import type { AppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { ResultDot } from '../utils/summary';

/** Colore del tema per un esito, dal punto di vista della squadra di casa nella partita in arrivo. */
export function resultColour(dot: ResultDot, theme: AppTheme): string {
  if (dot === 'W') return theme.colors.success;
  if (dot === 'L') return theme.colors.danger;
  return theme.colors.textMuted;
}

/** Lettera tradotta per un esito: V/P/S in italiano, W/D/L in inglese. */
export function resultLetter(dot: ResultDot): string {
  if (dot === 'W') return mh('header.dot.win', 'V');
  if (dot === 'L') return mh('header.dot.loss', 'S');
  return mh('header.dot.draw', 'P');
}
