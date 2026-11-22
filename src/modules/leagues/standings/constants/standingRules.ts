// File: src/modules/leagues/standings/constants/standingRules.ts
// Descrizione: Mappa type_id delle regole classifica verso colore e chiave i18n.

export type StandingRuleTypeId =
  | 147
  | 168
  | 180
  | 181
  | 182
  | 183
  | 184
  | 246
  | 249
  | 264
  | 265
  | 266
  | 268
  | 269
  | 279
  | 284
  | 286
  | 287
  | 289
  | 293
  | 298
  | 299
  | 307
  | 111385;

export type StandingRuleConfig = {
  color: string;
  labelFallback: string;
  labelKey: string;
};

export const STANDING_RULES: Record<StandingRuleTypeId, StandingRuleConfig> = {
  147: {
    color: '#D0B15A',
    labelFallback: 'Promotion',
    labelKey: 'rules.promotion',
  },
  168: {
    color: '#B889EF',
    labelFallback: 'Round of 16',
    labelKey: 'rules.eighthFinals',
  },
  180: {
    color: '#3D82F6',
    labelFallback: 'UEFA Champions League',
    labelKey: 'rules.uefaChampionsLeague',
  },
  181: {
    color: '#F29538',
    labelFallback: 'UEFA Europa League',
    labelKey: 'rules.uefaEuropaLeague',
  },
  182: {
    color: '#E45867',
    labelFallback: 'Relegation',
    labelKey: 'rules.relegation',
  },
  183: {
    color: '#46B9C6',
    labelFallback: 'Championship Round',
    labelKey: 'rules.championshipRound',
  },
  184: {
    color: '#CD6D9E',
    labelFallback: 'Relegation Round',
    labelKey: 'rules.relegationRound',
  },
  246: {
    color: '#8BB6FF',
    labelFallback: 'UEFA Champions League qualifiers',
    labelKey: 'rules.uefaChampionsLeagueQualifiers',
  },
  249: {
    color: '#ED90B2',
    labelFallback: 'Relegation play-off',
    labelKey: 'rules.relegationPlayOff',
  },
  264: {
    color: '#59CFB2',
    labelFallback: 'Promotion play-off',
    labelKey: 'rules.promotionPlayOff',
  },
  265: {
    color: '#FFC05A',
    labelFallback: 'UEFA Europa League qualifiers',
    labelKey: 'rules.uefaEuropaLeagueQualifiers',
  },
  266: {
    color: '#6D97C2',
    labelFallback: 'Middle play-off',
    labelKey: 'rules.middlePlayOff',
  },
  268: {
    color: '#D46BAA',
    labelFallback: 'CONMEBOL Libertadores',
    labelKey: 'rules.conmebolLibertadores',
  },
  269: {
    color: '#A980D3',
    labelFallback: 'Final Series play-offs',
    labelKey: 'rules.finalSeriesPlayoffs',
  },
  279: {
    color: '#EE7893',
    labelFallback: 'Final Series',
    labelKey: 'rules.finalSeries',
  },
  284: {
    color: '#6BA9DC',
    labelFallback: 'AFC Champions League',
    labelKey: 'rules.afcChampionsLeague',
  },
  286: {
    color: '#ADC85E',
    labelFallback: 'CONMEBOL Libertadores qualifiers',
    labelKey: 'rules.conmebolLibertadoresQualifiers',
  },
  287: {
    color: '#D87837',
    labelFallback: 'CONMEBOL Sudamericana',
    labelKey: 'rules.conmebolSudamericana',
  },
  289: {
    color: '#39BF60',
    labelFallback: 'UEFA Conference League qualifiers',
    labelKey: 'rules.uefaConferenceLeagueQualifiers',
  },
  293: {
    color: '#93E3A7',
    labelFallback: 'UEFA Conference League play-offs',
    labelKey: 'rules.uefaConferenceLeaguePlayoffs',
  },
  298: {
    color: '#C7A66A',
    labelFallback: 'Round of 32',
    labelKey: 'rules.sixteenthFinals',
  },
  299: {
    color: '#229B4D',
    labelFallback: 'UEFA Conference League qualifiers play-off',
    labelKey: 'rules.uefaConferenceLeagueQualifiersPlayoff',
  },
  307: {
    color: '#61B6AA',
    labelFallback: 'Play-offs',
    labelKey: 'rules.playoffs',
  },
  111385: {
    color: '#70D68C',
    labelFallback: 'UEFA Conference League',
    labelKey: 'rules.uefaConferenceLeague',
  },
};

export function getStandingRuleConfig(typeId?: number | null): StandingRuleConfig | null {
  if (!typeId) return null;
  return STANDING_RULES[typeId as StandingRuleTypeId] ?? null;
}
