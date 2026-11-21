// File: src/modules/leagues/standings/constants/standingRules.ts
// Descrizione: Mappa type_id delle regole classifica verso colore e chiave i18n.

export type StandingRuleTypeId =
  | 147
  | 168
  | 180
  | 181
  | 182
  | 249
  | 264
  | 268
  | 269
  | 286
  | 287
  | 289
  | 298;

export type StandingRuleConfig = {
  color: string;
  labelFallback: string;
  labelKey: string;
};

export const STANDING_RULES: Record<StandingRuleTypeId, StandingRuleConfig> = {
  147: {
    color: '#E7C968',
    labelFallback: 'Promotion',
    labelKey: 'rules.promotion',
  },
  168: {
    color: '#29D98A',
    labelFallback: 'Round of 16',
    labelKey: 'rules.eighthFinals',
  },
  180: {
    color: '#69C99A',
    labelFallback: 'UEFA Champions League',
    labelKey: 'rules.uefaChampionsLeague',
  },
  181: {
    color: '#F2A34A',
    labelFallback: 'UEFA Europa League',
    labelKey: 'rules.uefaEuropaLeague',
  },
  182: {
    color: '#EA6E78',
    labelFallback: 'Relegation',
    labelKey: 'rules.relegation',
  },
  249: {
    color: '#CB71AD',
    labelFallback: 'Relegation play-off',
    labelKey: 'rules.relegationPlayOff',
  },
  264: {
    color: '#49C4C0',
    labelFallback: 'Promotion play-off',
    labelKey: 'rules.promotionPlayOff',
  },
  268: {
    color: '#49C4C0',
    labelFallback: 'CONMEBOL Libertadores',
    labelKey: 'rules.conmebolLibertadores',
  },
  269: {
    color: '#CB71AD',
    labelFallback: 'Final Series play-offs',
    labelKey: 'rules.finalSeriesPlayoffs',
  },
  286: {
    color: '#65A7D4',
    labelFallback: 'CONMEBOL Libertadores qualifiers',
    labelKey: 'rules.conmebolLibertadoresQualifiers',
  },
  287: {
    color: '#F2A34A',
    labelFallback: 'CONMEBOL Sudamericana',
    labelKey: 'rules.conmebolSudamericana',
  },
  289: {
    color: '#29D98A',
    labelFallback: 'UEFA Conference League qualifiers',
    labelKey: 'rules.uefaConferenceLeagueQualifiers',
  },
  298: {
    color: '#65A7D4',
    labelFallback: 'Round of 32',
    labelKey: 'rules.sixteenthFinals',
  },
};

export function getStandingRuleConfig(typeId?: number | null): StandingRuleConfig | null {
  if (!typeId) return null;
  return STANDING_RULES[typeId as StandingRuleTypeId] ?? null;
}
