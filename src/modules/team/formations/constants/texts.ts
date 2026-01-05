// File: src/modules/team/formations/constants/texts.ts
// Descrizione: Testi e placeholder locali per il modulo Formazioni squadra.
// Responsabilità: Evitare stringhe hard-coded nei componenti/utility.
// Utilizzo: import { FORMATIONS_TEXTS } from './constants/texts';

export const FORMATIONS_TEXTS = {
  fallbackPlayerName: 'Unknown',
  fallbackJerseyNumber: '?',
} as const;

export type FormationsTexts = typeof FORMATIONS_TEXTS;
