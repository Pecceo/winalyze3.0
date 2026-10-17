// File: src/modules/match/upcoming/headtohead/constants/thresholds.ts
// Descrizione: Soglie numeriche del motore delle costanti testa a testa.
// Responsabilità: Tenere in un solo punto i valori approvati nella spec di design.
// Utilizzo: Importato dal motore, dalla baseline e dai test di regressione.

export const THRESHOLDS = {
  /** Sfide minime perché un candidato sia valutabile. */
  minMeetings: 4,
  /** Un candidato è dominante sopra questa frequenza... */
  dominanceHigh: 0.75,
  /** ...oppure sotto questa. */
  dominanceLow: 0.25,
  /** Scarto minimo dalla baseline, in punti percentuali su scala 0..1. */
  minDelta: 0.2,
  /** Numero massimo di costanti mostrate. */
  displayCap: 4,
  /** Sfide minime per l'etichetta "segnale netto". */
  clearSignalMinMeetings: 5,
  /** Scarto minimo per l'etichetta "segnale netto". */
  clearSignalMinDelta: 0.3,
  /** Peso minimo di una sfida: w = continuityFloor + (1 - continuityFloor) * c */
  continuityFloor: 0.4,
} as const;

export type Thresholds = typeof THRESHOLDS;
