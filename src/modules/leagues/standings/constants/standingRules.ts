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
    color: '#ffd700',
    labelFallback: 'Promotion',
    labelKey: 'rules.promotion',
  },
  168: {
    color: '#00c864',
    labelFallback: 'Round of 16',
    labelKey: 'rules.eighthFinals',
  },
  180: {
    color: '#003366',
    labelFallback: 'UEFA Champions League',
    labelKey: 'rules.uefaChampionsLeague',
  },
  181: {
    color: '#f49416',
    labelFallback: 'UEFA Europa League',
    labelKey: 'rules.uefaEuropaLeague',
  },
  182: {
    color: '#FF0000',
    labelFallback: 'Relegation',
    labelKey: 'rules.relegation',
  },
  249: {
    color: '#b9257c',
    labelFallback: 'Relegation play-off',
    labelKey: 'rules.relegationPlayOff',
  },
  264: {
    color: '#29fff6',
    labelFallback: 'Promotion play-off',
    labelKey: 'rules.promotionPlayOff',
  },
  268: {
    color: '#29fff6',
    labelFallback: 'CONMEBOL Libertadores',
    labelKey: 'rules.conmebolLibertadores',
  },
  269: {
    color: '#b9257c',
    labelFallback: 'Final Series play-offs',
    labelKey: 'rules.finalSeriesPlayoffs',
  },
  286: {
    color: '#00b2ff',
    labelFallback: 'CONMEBOL Libertadores qualifiers',
    labelKey: 'rules.conmebolLibertadoresQualifiers',
  },
  287: {
    color: '#f49416',
    labelFallback: 'CONMEBOL Sudamericana',
    labelKey: 'rules.conmebolSudamericana',
  },
  289: {
    color: '#00c864',
    labelFallback: 'UEFA Conference League qualifiers',
    labelKey: 'rules.uefaConferenceLeagueQualifiers',
  },
  298: {
    color: '#00b2ff',
    labelFallback: 'Round of 32',
    labelKey: 'rules.sixteenthFinals',
  },
};

export function getStandingRuleConfig(typeId?: number | null): StandingRuleConfig | null {
  if (!typeId) return null;
  return STANDING_RULES[typeId as StandingRuleTypeId] ?? null;
}
