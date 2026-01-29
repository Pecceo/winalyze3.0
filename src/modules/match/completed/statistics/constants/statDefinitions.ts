// File: src/modules/match/completed/statistics/constants/statDefinitions.ts
// Descrizione: Costanti di dominio e definizioni delle statistiche disponibili.
// Responsabilità: Centralizzare le chiavi i18n, i tipi di statistica e i valori statici del modulo.
// Utilizzo: Importare nelle services/adapters/components per evitare hard-coded.

import type { StatDefinition, StatKey } from '../types';

export const MATCH_STATISTICS_SCOPE = 'Match.Completed.Statistics';
export const MATCH_STATISTICS_TIMEOUT_MS = 8000;
export const MATCH_STATISTICS_LIST_TEST_ID = 'match-statistics-list';
export const MATCH_STATISTICS_TITLE_I18N_KEY = 'title';
export const MATCH_STATISTICS_TITLE_FALLBACK = 'Statistiche';

export const STAT_LABEL_FALLBACKS: Record<StatKey, string> = {
  possession: 'Possesso',
  shots: 'Tiri Totali',
  shots_on_target: 'Tiri in porta',
  shots_inside: 'Tiri in area',
  shots_outside: 'Tiri fuori area',
  shots_blocked: 'Tiri bloccati',
  shots_off: 'Tiri fuori porta',
  corners: "Calci d'angolo",
  fouls: 'Falli',
  tackles: 'Contrasti',
  interceptions: 'Intercetti',
  offsides: 'Fuorigioco',
  throwins: 'Rimesse laterali',
  yellow_cards: 'Cartellini gialli',
  red_cards: 'Cartellini rossi',
  saves: 'Parate',
};

export const STAT_DEFINITIONS: StatDefinition[] = [
  { key: 'possession', i18nKey: 'fields.possession', kind: 'percent' },
  { key: 'shots', i18nKey: 'fields.shots' },
  { key: 'shots_on_target', i18nKey: 'fields.shots_on_target' },
  { key: 'shots_inside', i18nKey: 'fields.shots_inside' },
  { key: 'shots_outside', i18nKey: 'fields.shots_outside' },
  { key: 'shots_blocked', i18nKey: 'fields.shots_blocked' },
  { key: 'shots_off', i18nKey: 'fields.shots_off' },
  { key: 'corners', i18nKey: 'fields.corners' },
  { key: 'fouls', i18nKey: 'fields.fouls' },
  { key: 'tackles', i18nKey: 'fields.tackles' },
  { key: 'interceptions', i18nKey: 'fields.interceptions' },
  { key: 'offsides', i18nKey: 'fields.offsides' },
  { key: 'throwins', i18nKey: 'fields.throwins' },
  { key: 'yellow_cards', i18nKey: 'fields.yellow_cards' },
  { key: 'red_cards', i18nKey: 'fields.red_cards' },
  { key: 'saves', i18nKey: 'fields.saves' },
];
