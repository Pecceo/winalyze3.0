// File: src/modules/match/completed/statistics/types/index.ts
// Descrizione: Tipi per il modulo statistics (Zod infer + dominio tipizzato).
// Responsabilità: Esportare tipi pubblici e definiti per la feature.
// Utilizzo: Importare in services/hooks/components per coerenza dei tipi.

export type { MatchStatisticsRow, StatItem } from '../services/schemas';

export type StatKey =
  | 'possession'
  | 'shots'
  | 'shots_on_target'
  | 'shots_inside'
  | 'shots_outside'
  | 'shots_blocked'
  | 'shots_off'
  | 'corners'
  | 'fouls'
  | 'tackles'
  | 'interceptions'
  | 'offsides'
  | 'throwins'
  | 'yellow_cards'
  | 'red_cards'
  | 'saves';

export type StatKind = 'percent' | 'count';

export type StatDefinition = {
  key: StatKey;
  i18nKey: string;
  kind?: StatKind;
};
