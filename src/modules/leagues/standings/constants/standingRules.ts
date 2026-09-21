// File: src/modules/leagues/standings/constants/standingRules.ts
// Descrizione: Mappa type_id delle regole classifica verso colore e chiave i18n.

export type StandingRuleTypeId = 147 | 180 | 181 | 182 | 249 | 264 | 289;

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
  289: {
    color: '#00c864',
    labelFallback: 'UEFA Conference League qualifiers',
    labelKey: 'rules.uefaConferenceLeagueQualifiers',
  },
};

export function getStandingRuleConfig(typeId?: number | null): StandingRuleConfig | null {
  if (!typeId) return null;
  return STANDING_RULES[typeId as StandingRuleTypeId] ?? null;
}
