// File: src/modules/leagues/predictions/services/marketRegistry.ts
// Description: Typed market registry for leagues/predictions runtime semantics.

export type PredictionScope = 'team' | 'player' | 'referee' | 'match';
export type ModelKind = 'count' | 'percent';
export type DirectionPolicy = 'both' | 'over-only';
export type PlayerPositionGroup = 'gk' | 'def' | 'mid' | 'att' | 'unknown';

export type TeamMarketKey =
  | 'team_shots'
  | 'team_shots_on_target'
  | 'team_corners'
  | 'team_fouls'
  | 'team_offsides'
  | 'team_cards_yellow'
  | 'team_cards_red'
  | 'team_possession_pct'
  | 'team_xg'
  | 'team_attacks'
  | 'team_dangerous_attacks'
  | 'team_crosses';

export type PlayerMarketKey =
  | 'player_shots'
  | 'player_shots_on_target'
  | 'player_tackles'
  | 'player_fouls_committed'
  | 'player_passes'
  | 'player_yellow_card'
  | 'player_saves'
  | 'player_key_passes'
  | 'player_interceptions'
  | 'player_fouls_drawn'
  | 'player_successful_dribbles'
  | 'player_duels_won'
  | 'player_aerials_won'
  | 'player_offsides'
  | 'player_xg'
  | 'player_xa';

export type RefereeMarketKey = 'ref_match_fouls' | 'ref_match_yellow_cards' | 'ref_match_red_cards';

export type MatchMarketKey =
  | 'match_total_shots'
  | 'match_total_shots_on_target'
  | 'match_total_corners'
  | 'match_total_fouls'
  | 'match_total_offsides'
  | 'match_total_cards'
  | 'match_total_tackles';

export type PredictionMarketKey =
  | TeamMarketKey
  | PlayerMarketKey
  | RefereeMarketKey
  | MatchMarketKey;

export type TeamStatKey =
  | 'shots'
  | 'shots_on_target'
  | 'corners'
  | 'fouls'
  | 'offsides'
  | 'yellow_cards'
  | 'red_cards'
  | 'tackles'
  | 'xg'
  | 'attacks'
  | 'dangerous_attacks'
  | 'crosses'
  | 'possession_pct';

export type PlayerStatKey =
  | 'shots'
  | 'shots_on_target'
  | 'key_passes'
  | 'tackles'
  | 'fouls'
  | 'passes'
  | 'accurate_pass_pct'
  | 'yellow_cards'
  | 'saves'
  | 'xg'
  | 'interceptions'
  | 'fouls_drawn'
  | 'successful_dribbles'
  | 'duels_won'
  | 'aerials_won'
  | 'offsides'
  | 'xa';

export type RefStatKey = 'fouls_total' | 'yellow_cards_total' | 'red_cards_total';

export type MatchStatKey =
  | 'shots_total'
  | 'shots_on_target_total'
  | 'corners_total'
  | 'fouls_total'
  | 'offsides_total'
  | 'cards_total'
  | 'tackles_total';

type BaseMarketDefinition<
  TScope extends PredictionScope,
  TKey extends PredictionMarketKey,
  TStatKey extends string,
> = {
  scope: TScope;
  key: TKey;
  label: string;
  model: ModelKind;
  statKey: TStatKey;
  lines: number[];
  directionPolicy: DirectionPolicy;
  targetProb: number;
  targetTolerance: number;
  minLine: number;
  minSampleMatches: number;
  marketDeveloperName?: string;
};

export type TeamMarketDefinition = BaseMarketDefinition<'team', TeamMarketKey, TeamStatKey>;
export type PlayerMarketDefinition = BaseMarketDefinition<
  'player',
  PlayerMarketKey,
  PlayerStatKey
> & {
  minExpectedMinutes: number;
  playerAffinities?: PlayerPositionGroup[];
};
export type RefereeMarketDefinition = BaseMarketDefinition<'referee', RefereeMarketKey, RefStatKey>;
export type MatchMarketDefinition = BaseMarketDefinition<'match', MatchMarketKey, MatchStatKey>;

export type PredictionMarketDefinition =
  | TeamMarketDefinition
  | PlayerMarketDefinition
  | RefereeMarketDefinition
  | MatchMarketDefinition;

const TEAM_MARKETS: TeamMarketDefinition[] = [
  {
    scope: 'team',
    key: 'team_shots',
    label: 'Tiri squadra',
    model: 'count',
    statKey: 'shots',
    lines: [7.5, 8.5, 9.5, 10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 17.5],
    directionPolicy: 'both',
    targetProb: 0.62,
    targetTolerance: 0.08,
    minLine: 8.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_shots',
  },
  {
    scope: 'team',
    key: 'team_shots_on_target',
    label: 'Tiri in porta squadra',
    model: 'count',
    statKey: 'shots_on_target',
    lines: [2.5, 3.5, 4.5, 5.5, 6.5, 7.5],
    directionPolicy: 'both',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 2.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_shots_on_target',
  },
  {
    scope: 'team',
    key: 'team_corners',
    label: 'Corner squadra',
    model: 'count',
    statKey: 'corners',
    lines: [3.5, 4.5, 5.5, 6.5, 7.5, 8.5],
    directionPolicy: 'both',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 4.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_corners',
  },
  {
    scope: 'team',
    key: 'team_fouls',
    label: 'Falli squadra',
    model: 'count',
    statKey: 'fouls',
    lines: [8.5, 9.5, 10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 16.5, 18.5],
    directionPolicy: 'both',
    targetProb: 0.6,
    targetTolerance: 0.08,
    minLine: 9.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_fouls',
  },
  {
    scope: 'team',
    key: 'team_offsides',
    label: 'Fuorigioco squadra',
    model: 'count',
    statKey: 'offsides',
    lines: [1.5, 2.5, 3.5, 4.5],
    directionPolicy: 'both',
    targetProb: 0.59,
    targetTolerance: 0.09,
    minLine: 1.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_offsides',
  },
  {
    scope: 'team',
    key: 'team_cards_yellow',
    label: 'Cartellini gialli squadra',
    model: 'count',
    statKey: 'yellow_cards',
    lines: [1.5, 2.5, 3.5, 4.5],
    directionPolicy: 'both',
    targetProb: 0.6,
    targetTolerance: 0.09,
    minLine: 1.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_cards_yellow',
  },
  {
    scope: 'team',
    key: 'team_cards_red',
    label: 'Cartellini rossi squadra',
    model: 'count',
    statKey: 'red_cards',
    lines: [0.5],
    directionPolicy: 'over-only',
    targetProb: 0.58,
    targetTolerance: 0.12,
    minLine: 0.5,
    minSampleMatches: 5,
    marketDeveloperName: 'team_cards_red',
  },
  {
    scope: 'team',
    key: 'team_possession_pct',
    label: 'Possesso palla squadra',
    model: 'percent',
    statKey: 'possession_pct',
    lines: [43, 45, 47, 49, 51, 53, 55, 57, 59],
    directionPolicy: 'both',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 43,
    minSampleMatches: 4,
    marketDeveloperName: 'team_possession_pct',
  },
  {
    scope: 'team',
    key: 'team_xg',
    label: 'xG squadra',
    model: 'count',
    statKey: 'xg',
    lines: [0.5, 1.0, 1.5, 2.0, 2.5],
    directionPolicy: 'both',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 0.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_xg',
  },
  {
    scope: 'team',
    key: 'team_attacks',
    label: 'Attacchi squadra',
    model: 'count',
    statKey: 'attacks',
    lines: [69.5, 74.5, 79.5, 84.5, 89.5, 94.5, 99.5, 104.5],
    directionPolicy: 'both',
    targetProb: 0.62,
    targetTolerance: 0.08,
    minLine: 74.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_attacks',
  },
  {
    scope: 'team',
    key: 'team_dangerous_attacks',
    label: 'Attacchi pericolosi squadra',
    model: 'count',
    statKey: 'dangerous_attacks',
    lines: [24.5, 27.5, 30.5, 33.5, 36.5, 39.5, 42.5, 45.5],
    directionPolicy: 'both',
    targetProb: 0.62,
    targetTolerance: 0.08,
    minLine: 27.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_dangerous_attacks',
  },
  {
    scope: 'team',
    key: 'team_crosses',
    label: 'Cross squadra',
    model: 'count',
    statKey: 'crosses',
    lines: [9.5, 11.5, 13.5, 15.5, 17.5, 19.5, 21.5],
    directionPolicy: 'both',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 11.5,
    minSampleMatches: 4,
    marketDeveloperName: 'team_crosses',
  },
];

const PLAYER_MARKETS: PlayerMarketDefinition[] = [
  {
    scope: 'player',
    key: 'player_shots',
    label: 'Tiri',
    model: 'count',
    statKey: 'shots',
    lines: [1.5, 2.5, 3.5, 4.5],
    directionPolicy: 'over-only',
    targetProb: 0.62,
    targetTolerance: 0.08,
    minLine: 1.5,
    minSampleMatches: 4,
    minExpectedMinutes: 55,
    playerAffinities: ['att', 'mid'],
    marketDeveloperName: 'player_shots',
  },
  {
    scope: 'player',
    key: 'player_shots_on_target',
    label: 'Tiri in porta',
    model: 'count',
    statKey: 'shots_on_target',
    lines: [0.5, 1.5, 2.5],
    directionPolicy: 'over-only',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 0.5,
    minSampleMatches: 4,
    minExpectedMinutes: 55,
    playerAffinities: ['att', 'mid'],
    marketDeveloperName: 'player_shots_on_target',
  },
  {
    scope: 'player',
    key: 'player_tackles',
    label: 'Contrasti',
    model: 'count',
    statKey: 'tackles',
    lines: [1.5, 2.5, 3.5, 4.5],
    directionPolicy: 'over-only',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 1.5,
    minSampleMatches: 4,
    minExpectedMinutes: 50,
    playerAffinities: ['def', 'mid'],
    marketDeveloperName: 'player_tackles',
  },
  {
    scope: 'player',
    key: 'player_fouls_committed',
    label: 'Falli commessi',
    model: 'count',
    statKey: 'fouls',
    lines: [1.5, 2.5, 3.5, 4.5],
    directionPolicy: 'over-only',
    targetProb: 0.6,
    targetTolerance: 0.08,
    minLine: 1.5,
    minSampleMatches: 4,
    minExpectedMinutes: 50,
    playerAffinities: ['def', 'mid'],
    marketDeveloperName: 'player_fouls_committed',
  },
  {
    scope: 'player',
    key: 'player_passes',
    label: 'Passaggi tentati',
    model: 'count',
    statKey: 'passes',
    lines: [24.5, 29.5, 34.5, 39.5, 44.5, 49.5, 54.5, 59.5, 64.5, 69.5, 74.5, 79.5],
    directionPolicy: 'both',
    targetProb: 0.63,
    targetTolerance: 0.08,
    minLine: 29.5,
    minSampleMatches: 5,
    minExpectedMinutes: 60,
    playerAffinities: ['def', 'mid'],
    marketDeveloperName: 'player_passes',
  },
  {
    scope: 'player',
    key: 'player_yellow_card',
    label: 'Cartellino giallo',
    model: 'count',
    statKey: 'yellow_cards',
    lines: [0.5],
    directionPolicy: 'over-only',
    targetProb: 0.58,
    targetTolerance: 0.12,
    minLine: 0.5,
    minSampleMatches: 5,
    minExpectedMinutes: 50,
    playerAffinities: ['def', 'mid'],
    marketDeveloperName: 'player_yellow_card',
  },
  {
    scope: 'player',
    key: 'player_saves',
    label: 'Parate',
    model: 'count',
    statKey: 'saves',
    lines: [2.5, 3.5, 4.5, 5.5],
    directionPolicy: 'over-only',
    targetProb: 0.62,
    targetTolerance: 0.08,
    minLine: 2.5,
    minSampleMatches: 5,
    minExpectedMinutes: 60,
    playerAffinities: ['gk'],
    marketDeveloperName: 'player_saves',
  },
  {
    scope: 'player',
    key: 'player_key_passes',
    label: 'Passaggi chiave',
    model: 'count',
    statKey: 'key_passes',
    lines: [1.5, 2.5, 3.5, 4.5],
    directionPolicy: 'over-only',
    targetProb: 0.62,
    targetTolerance: 0.08,
    minLine: 1.5,
    minSampleMatches: 4,
    minExpectedMinutes: 55,
    playerAffinities: ['mid', 'att'],
    marketDeveloperName: 'player_key_passes',
  },
  {
    scope: 'player',
    key: 'player_interceptions',
    label: 'Intercetti',
    model: 'count',
    statKey: 'interceptions',
    lines: [1.5, 2.5, 3.5, 4.5],
    directionPolicy: 'over-only',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 1.5,
    minSampleMatches: 4,
    minExpectedMinutes: 50,
    playerAffinities: ['def', 'mid'],
    marketDeveloperName: 'player_interceptions',
  },
  {
    scope: 'player',
    key: 'player_fouls_drawn',
    label: 'Falli subiti',
    model: 'count',
    statKey: 'fouls_drawn',
    lines: [1.5, 2.5, 3.5, 4.5],
    directionPolicy: 'over-only',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 1.5,
    minSampleMatches: 4,
    minExpectedMinutes: 50,
    playerAffinities: ['mid', 'att'],
    marketDeveloperName: 'player_fouls_drawn',
  },
  {
    scope: 'player',
    key: 'player_successful_dribbles',
    label: 'Dribbling riusciti',
    model: 'count',
    statKey: 'successful_dribbles',
    lines: [1.5, 2.5, 3.5, 4.5],
    directionPolicy: 'over-only',
    targetProb: 0.62,
    targetTolerance: 0.08,
    minLine: 1.5,
    minSampleMatches: 4,
    minExpectedMinutes: 55,
    playerAffinities: ['mid', 'att'],
    marketDeveloperName: 'player_successful_dribbles',
  },
  {
    scope: 'player',
    key: 'player_duels_won',
    label: 'Duelli vinti',
    model: 'count',
    statKey: 'duels_won',
    lines: [4.5, 6.5, 8.5, 10.5, 12.5],
    directionPolicy: 'over-only',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 4.5,
    minSampleMatches: 4,
    minExpectedMinutes: 50,
    playerAffinities: ['def', 'mid', 'att'],
    marketDeveloperName: 'player_duels_won',
  },
  {
    scope: 'player',
    key: 'player_aerials_won',
    label: 'Duelli aerei vinti',
    model: 'count',
    statKey: 'aerials_won',
    lines: [1.5, 2.5, 3.5, 4.5, 5.5],
    directionPolicy: 'over-only',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 1.5,
    minSampleMatches: 4,
    minExpectedMinutes: 50,
    playerAffinities: ['def', 'att'],
    marketDeveloperName: 'player_aerials_won',
  },
  {
    scope: 'player',
    key: 'player_offsides',
    label: 'Fuorigioco',
    model: 'count',
    statKey: 'offsides',
    lines: [0.5, 1.5, 2.5],
    directionPolicy: 'over-only',
    targetProb: 0.6,
    targetTolerance: 0.09,
    minLine: 0.5,
    minSampleMatches: 4,
    minExpectedMinutes: 55,
    playerAffinities: ['att'],
    marketDeveloperName: 'player_offsides',
  },
  {
    scope: 'player',
    key: 'player_xg',
    label: 'xG',
    model: 'count',
    statKey: 'xg',
    lines: [0.5, 1.0, 1.5],
    directionPolicy: 'over-only',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 0.5,
    minSampleMatches: 4,
    minExpectedMinutes: 55,
    playerAffinities: ['att', 'mid'],
    marketDeveloperName: 'player_xg',
  },
  {
    scope: 'player',
    key: 'player_xa',
    label: 'xA',
    model: 'count',
    statKey: 'xa',
    lines: [0.5, 1.0, 1.5],
    directionPolicy: 'over-only',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 0.5,
    minSampleMatches: 4,
    minExpectedMinutes: 55,
    playerAffinities: ['mid', 'att'],
    marketDeveloperName: 'player_xa',
  },
];

const REFEREE_MARKETS: RefereeMarketDefinition[] = [
  {
    scope: 'referee',
    key: 'ref_match_fouls',
    label: 'Falli totali arbitro',
    model: 'count',
    statKey: 'fouls_total',
    lines: [19.5, 21.5, 23.5, 25.5, 27.5, 29.5, 31.5],
    directionPolicy: 'both',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 21.5,
    minSampleMatches: 5,
    marketDeveloperName: 'ref_match_fouls',
  },
  {
    scope: 'referee',
    key: 'ref_match_yellow_cards',
    label: 'Gialli totali arbitro',
    model: 'count',
    statKey: 'yellow_cards_total',
    lines: [2.5, 3.5, 4.5, 5.5, 6.5],
    directionPolicy: 'both',
    targetProb: 0.6,
    targetTolerance: 0.09,
    minLine: 2.5,
    minSampleMatches: 5,
    marketDeveloperName: 'ref_match_yellow_cards',
  },
  {
    scope: 'referee',
    key: 'ref_match_red_cards',
    label: 'Rossi totali arbitro',
    model: 'count',
    statKey: 'red_cards_total',
    lines: [0.5],
    directionPolicy: 'over-only',
    targetProb: 0.58,
    targetTolerance: 0.12,
    minLine: 0.5,
    minSampleMatches: 6,
    marketDeveloperName: 'ref_match_red_cards',
  },
];

const MATCH_MARKETS: MatchMarketDefinition[] = [
  {
    scope: 'match',
    key: 'match_total_shots',
    label: 'Tiri totali',
    model: 'count',
    statKey: 'shots_total',
    lines: [17.5, 19.5, 21.5, 23.5, 25.5, 27.5, 29.5],
    directionPolicy: 'both',
    targetProb: 0.62,
    targetTolerance: 0.08,
    minLine: 19.5,
    minSampleMatches: 4,
    marketDeveloperName: 'match_total_shots',
  },
  {
    scope: 'match',
    key: 'match_total_shots_on_target',
    label: 'Tiri in porta totali',
    model: 'count',
    statKey: 'shots_on_target_total',
    lines: [5.5, 6.5, 7.5, 8.5, 9.5, 10.5],
    directionPolicy: 'both',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 5.5,
    minSampleMatches: 4,
    marketDeveloperName: 'match_total_shots_on_target',
  },
  {
    scope: 'match',
    key: 'match_total_corners',
    label: 'Corner totali',
    model: 'count',
    statKey: 'corners_total',
    lines: [7.5, 8.5, 9.5, 10.5, 11.5, 12.5],
    directionPolicy: 'both',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 7.5,
    minSampleMatches: 4,
    marketDeveloperName: 'match_total_corners',
  },
  {
    scope: 'match',
    key: 'match_total_fouls',
    label: 'Falli commessi totali',
    model: 'count',
    statKey: 'fouls_total',
    lines: [20.5, 22.5, 24.5, 26.5, 28.5, 30.5, 32.5],
    directionPolicy: 'both',
    targetProb: 0.6,
    targetTolerance: 0.08,
    minLine: 22.5,
    minSampleMatches: 4,
    marketDeveloperName: 'match_total_fouls',
  },
  {
    scope: 'match',
    key: 'match_total_offsides',
    label: 'Fuorigioco totali',
    model: 'count',
    statKey: 'offsides_total',
    lines: [2.5, 3.5, 4.5, 5.5],
    directionPolicy: 'both',
    targetProb: 0.58,
    targetTolerance: 0.09,
    minLine: 2.5,
    minSampleMatches: 4,
    marketDeveloperName: 'match_total_offsides',
  },
  {
    scope: 'match',
    key: 'match_total_cards',
    label: 'Cartellini totali',
    model: 'count',
    statKey: 'cards_total',
    lines: [3.5, 4.5, 5.5, 6.5, 7.5],
    directionPolicy: 'both',
    targetProb: 0.6,
    targetTolerance: 0.09,
    minLine: 3.5,
    minSampleMatches: 4,
    marketDeveloperName: 'match_total_cards',
  },
  {
    scope: 'match',
    key: 'match_total_tackles',
    label: 'Contrasti totali',
    model: 'count',
    statKey: 'tackles_total',
    lines: [22.5, 24.5, 26.5, 28.5, 30.5, 32.5, 34.5],
    directionPolicy: 'both',
    targetProb: 0.61,
    targetTolerance: 0.08,
    minLine: 24.5,
    minSampleMatches: 4,
    marketDeveloperName: 'match_total_tackles',
  },
];

export const predictionMarketRegistry = Object.freeze([
  ...TEAM_MARKETS,
  ...PLAYER_MARKETS,
  ...REFEREE_MARKETS,
  ...MATCH_MARKETS,
]) as readonly PredictionMarketDefinition[];

const predictionMarketRegistryByKey = new Map(
  predictionMarketRegistry.map((definition) => [definition.key, definition] as const),
);

export function getPredictionMarketDefinition(
  marketKey: PredictionMarketKey,
): PredictionMarketDefinition | null {
  return predictionMarketRegistryByKey.get(marketKey) ?? null;
}

export function getPredictionMarketDefinitionsByScope(scope: PredictionScope) {
  return predictionMarketRegistry.filter((definition) => definition.scope === scope);
}

export function getRegistryDeveloperNames() {
  return predictionMarketRegistry
    .map((definition) => definition.marketDeveloperName ?? null)
    .filter((value): value is string => typeof value === 'string' && value.length > 0);
}

export function diffRegistryAgainstDeveloperNames(availableDeveloperNames: string[]) {
  const available = new Set(
    availableDeveloperNames
      .map((value) => String(value ?? '').trim())
      .filter((value) => value.length > 0),
  );

  return predictionMarketRegistry
    .map((definition) => definition.marketDeveloperName ?? null)
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .filter((value) => !available.has(value))
    .sort();
}
