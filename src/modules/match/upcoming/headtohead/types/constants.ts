// File: src/modules/match/upcoming/headtohead/types/constants.ts
// Descrizione: Tipi dei predicati e dei risultati emessi dal motore delle costanti.
// Responsabilita: Definire la forma di un candidato e di una costante ammessa.
// Utilizzo: Consumato da predicates, baseline, constantsEngine e dalle views.

import type { OrientedGoal, OrientedStatline } from '../utils/orient';

export type ConstantFamily = 'classic' | 'statistics';

/** null significa: il dato necessario non e disponibile per questa partita. */
export type PredicateOutcome = boolean | null;

/** La parte di una sfida orientata su cui un predicato puo ragionare. Definita in utils/orient. */
export type { OrientedGoal, OrientedStatline };

export type BaselineScope = 'home' | 'away' | 'match';

export type Predicate = {
  id: string;
  family: ConstantFamily;
  /** Chiave dentro il namespace i18n del modulo. */
  labelKey: string;
  baselineScope: BaselineScope;
  onMeeting: (line: OrientedStatline) => PredicateOutcome;
  /** Richiesto per scope 'home' e 'match'. Riferimento: la squadra di casa, in casa. */
  onHomeBaseline?: (line: OrientedStatline) => PredicateOutcome;
  /** Richiesto per scope 'away' e 'match'. Riferimento: la squadra ospite, in trasferta. */
  onAwayBaseline?: (line: OrientedStatline) => PredicateOutcome;
};

export type ConstantLabel = 'clearSignal' | 'unconfirmed';

/** Un candidato dopo la valutazione, ammesso o no. */
export type EvaluatedCandidate = {
  predicateId: string;
  labelKey: string;
  family: ConstantFamily;
  /** Sfide su cui il predicato era valutabile. */
  sample: number;
  /** Sfide in cui si e verificato, non pesate. */
  hits: number;
  /** Frequenza pesata per continuita, 0..1. */
  weightedRate: number;
  /** Frequenza attesa dalla forma recente, 0..1. Null se non calcolabile. */
  baselineRate: number | null;
  /** weightedRate meno baselineRate. Null se la baseline manca. */
  delta: number | null;
  admitted: boolean;
  label: ConstantLabel | null;
};

export type ConstantsResult = {
  /** Ordinate per scarto assoluto decrescente e gia tagliate al cap. */
  constants: EvaluatedCandidate[];
  /** Quanti candidati sono stati ammessi prima del cap. */
  admittedCount: number;
  /** Quanti candidati sono stati verificati in tutto. */
  checkedCount: number;
  /** true quando il campione e sotto la soglia minima e la sezione va soppressa. */
  suppressed: boolean;
};
