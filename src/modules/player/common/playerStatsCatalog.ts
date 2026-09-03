// File: src/modules/player/common/playerStatsCatalog.ts
// Descrizione: Catalogo condiviso delle statistiche giocatore.
// Responsabilità: Centralizzare campi, categorie, label fallback e alias storici.

export const PLAYER_STAT_LABEL_FALLBACKS = {
  minutes_played: 'Minuti',
  rating: 'Valutazione',
  goals: 'Gol',
  assists: 'Assist',
  captain: 'Capitano',
  substitutions: 'Sostituzioni',
  injuries: 'Infortuni',
  shots_total: 'Tiri totali',
  shots_on_target: 'Tiri in porta',
  shots_off_target: 'Tiri fuori',
  blocked_shots: 'Tiri respinti',
  shots_blocked: 'Tiri bloccati',
  shots_blocked_offensive: 'Tiri bloccati offensivi',
  hit_woodwork: 'Legni colpiti',
  big_chances_created: 'Grandi occasioni create',
  big_chances_missed: 'Grandi occasioni mancate',
  offsides: 'Fuorigioco',
  penalties_taken: 'Rigori calciati',
  penalties_scored: 'Rigori segnati',
  penalties_missed: 'Rigori sbagliati',
  key_passes: 'Passaggi chiave',
  passes: 'Passaggi',
  accurate_passes: 'Passaggi riusciti',
  accurate_passes_percentage: 'Precisione passaggi',
  passes_in_final_third: 'Passaggi terzo finale',
  backward_passes: 'Retropassaggi',
  long_balls: 'Lanci lunghi',
  long_balls_won: 'Lanci lunghi riusciti',
  long_balls_won_percentage: 'Lanci lunghi %',
  total_crosses: 'Cross totali',
  accurate_crosses: 'Cross riusciti',
  through_balls: 'Filtranti',
  through_balls_won: 'Filtranti riusciti',
  dribble_attempts: 'Dribbling tentati',
  successful_dribbles: 'Dribbling riusciti',
  dribbled_past: 'Dribbling subiti',
  dispossessed: 'Palle perse su contrasto',
  total_duels: 'Duelli totali',
  duels_won: 'Duelli vinti',
  duels_lost: 'Duelli persi',
  duels_won_percentage: 'Duelli vinti %',
  aerials: 'Duelli aerei',
  aerials_won: 'Duelli aerei vinti',
  aerials_lost: 'Duelli aerei persi',
  aerials_won_percentage: 'Duelli aerei vinti %',
  interceptions: 'Intercetti',
  tackles: 'Contrasti',
  tackles_won: 'Contrasti vinti',
  tackles_won_percentage: 'Contrasti vinti %',
  clearances: 'Respinte',
  ball_recovery: 'Palle recuperate',
  possession_lost: 'Palle perse',
  shots_blocked_defensive: 'Tiri bloccati difensivi',
  goals_conceded: 'Gol subiti',
  cleansheets: 'Porta inviolata',
  fouls: 'Falli',
  fouls_drawn: 'Falli subiti',
  yellow_cards: 'Cartellini gialli',
  second_yellow_cards: 'Secondi gialli',
  red_cards: 'Cartellini rossi',
  saves: 'Parate',
  saves_inside_box: 'Parate in area',
  penalties_saved: 'Rigori parati',
} as const;

export type PlayerStatFieldKey = keyof typeof PLAYER_STAT_LABEL_FALLBACKS;

export const PLAYER_STAT_FIELD_KEYS = Object.keys(
  PLAYER_STAT_LABEL_FALLBACKS,
) as PlayerStatFieldKey[];

export const PLAYER_STAT_LEGACY_FIELD_KEYS = [
  'assist',
  'dribble_attemps',
  'areals_won',
  'areals_lost',
  'areals_won_percentage',
  'long_balls_percentage',
] as const;

export type PlayerStatLegacyFieldKey = (typeof PLAYER_STAT_LEGACY_FIELD_KEYS)[number];

export const PLAYER_STAT_LEGACY_TO_CANONICAL = {
  assist: 'assists',
  dribble_attemps: 'dribble_attempts',
  areals_won: 'aerials_won',
  areals_lost: 'aerials_lost',
  areals_won_percentage: 'aerials_won_percentage',
  long_balls_percentage: 'long_balls_won_percentage',
} as const satisfies Record<PlayerStatLegacyFieldKey, PlayerStatFieldKey>;

export const PLAYER_STAT_LEGACY_KEYS_BY_CANONICAL = {
  assists: ['assist'],
  dribble_attempts: ['dribble_attemps'],
  aerials_won: ['areals_won'],
  aerials_lost: ['areals_lost'],
  aerials_won_percentage: ['areals_won_percentage'],
  long_balls_won_percentage: ['long_balls_percentage'],
} as const satisfies Partial<Record<PlayerStatFieldKey, readonly PlayerStatLegacyFieldKey[]>>;

export const PLAYER_MATCH_STAT_EXCLUDED_KEYS = new Set([
  'fixture_id',
  'player_id',
  'player_team_id',
  'created_at',
  'updated_at',
  'expected_assists',
  'expected_goals',
  'expected_goals_on_target',
  'expected_goals_prevented',
  'extra_stats',
]);

export const PLAYER_STAT_SECTION_TITLE_FALLBACKS = {
  performance: 'Rendimento',
  offensive: 'Offensiva',
  passing: 'Passaggi',
  duels: 'Duelli',
  defense: 'Difesa',
  discipline: 'Disciplina',
  goalkeeper: 'Portiere',
} as const;

export type PlayerStatSectionKey = keyof typeof PLAYER_STAT_SECTION_TITLE_FALLBACKS;
export type PlayerStatFormatKind = 'number' | 'integer' | 'percent' | 'boolean';
export type PlayerStatDirection = 'higher' | 'lower';

export type PlayerStatFieldConfig = {
  key: PlayerStatFieldKey;
  format: PlayerStatFormatKind;
  direction?: PlayerStatDirection;
  /** Dato valido solo per chi appartiene semanticamente al ruolo portiere. */
  goalkeeperOnly?: boolean;
};

export const PLAYER_STAT_SECTIONS: Array<{
  key: Exclude<PlayerStatSectionKey, 'goalkeeper'>;
  items: PlayerStatFieldConfig[];
}> = [
  {
    key: 'performance',
    items: [
      { key: 'rating', format: 'number' },
      { key: 'minutes_played', format: 'number' },
      { key: 'goals', format: 'number' },
      { key: 'assists', format: 'number' },
      { key: 'captain', format: 'integer' },
      { key: 'substitutions', format: 'integer' },
      { key: 'injuries', format: 'integer', direction: 'lower' },
    ],
  },
  {
    key: 'offensive',
    items: [
      { key: 'shots_total', format: 'number' },
      { key: 'shots_on_target', format: 'number' },
      { key: 'shots_off_target', format: 'number' },
      { key: 'blocked_shots', format: 'number' },
      { key: 'shots_blocked', format: 'number' },
      { key: 'shots_blocked_offensive', format: 'number' },
      { key: 'hit_woodwork', format: 'number' },
      { key: 'big_chances_created', format: 'number' },
      { key: 'big_chances_missed', format: 'number', direction: 'lower' },
      { key: 'offsides', format: 'number', direction: 'lower' },
      { key: 'penalties_taken', format: 'number' },
      { key: 'penalties_scored', format: 'number' },
      { key: 'penalties_missed', format: 'number', direction: 'lower' },
    ],
  },
  {
    key: 'passing',
    items: [
      { key: 'key_passes', format: 'number' },
      { key: 'passes', format: 'number' },
      { key: 'accurate_passes', format: 'number' },
      { key: 'accurate_passes_percentage', format: 'percent' },
      { key: 'passes_in_final_third', format: 'number' },
      { key: 'backward_passes', format: 'number' },
      { key: 'long_balls', format: 'number' },
      { key: 'long_balls_won', format: 'number' },
      { key: 'long_balls_won_percentage', format: 'percent' },
      { key: 'total_crosses', format: 'number' },
      { key: 'accurate_crosses', format: 'number' },
      { key: 'through_balls', format: 'number' },
      { key: 'through_balls_won', format: 'number' },
    ],
  },
  {
    key: 'duels',
    items: [
      { key: 'dribble_attempts', format: 'number' },
      { key: 'successful_dribbles', format: 'number' },
      { key: 'dribbled_past', format: 'number', direction: 'lower' },
      { key: 'dispossessed', format: 'number', direction: 'lower' },
      { key: 'total_duels', format: 'number' },
      { key: 'duels_won', format: 'number' },
      { key: 'duels_lost', format: 'number', direction: 'lower' },
      { key: 'duels_won_percentage', format: 'percent' },
      { key: 'aerials', format: 'number' },
      { key: 'aerials_won', format: 'number' },
      { key: 'aerials_lost', format: 'number', direction: 'lower' },
      { key: 'aerials_won_percentage', format: 'percent' },
    ],
  },
  {
    key: 'defense',
    items: [
      { key: 'interceptions', format: 'number' },
      { key: 'tackles', format: 'number' },
      { key: 'tackles_won', format: 'number' },
      { key: 'tackles_won_percentage', format: 'percent' },
      { key: 'clearances', format: 'number' },
      { key: 'ball_recovery', format: 'number' },
      { key: 'possession_lost', format: 'number', direction: 'lower' },
      { key: 'shots_blocked_defensive', format: 'number' },
      { key: 'goals_conceded', format: 'number', direction: 'lower', goalkeeperOnly: true },
      { key: 'cleansheets', format: 'number', goalkeeperOnly: true },
    ],
  },
  {
    key: 'discipline',
    items: [
      { key: 'fouls', format: 'number', direction: 'lower' },
      { key: 'fouls_drawn', format: 'number' },
      { key: 'yellow_cards', format: 'integer', direction: 'lower' },
      { key: 'second_yellow_cards', format: 'integer', direction: 'lower' },
      { key: 'red_cards', format: 'integer', direction: 'lower' },
    ],
  },
];

export const PLAYER_GOALKEEPER_STAT_FIELDS: PlayerStatFieldConfig[] = [
  { key: 'saves', format: 'number' },
  { key: 'saves_inside_box', format: 'number' },
  { key: 'penalties_saved', format: 'number' },
];

export function getCanonicalPlayerStatKey(key: string): PlayerStatFieldKey | string {
  if (key in PLAYER_STAT_LEGACY_TO_CANONICAL) {
    return PLAYER_STAT_LEGACY_TO_CANONICAL[key as PlayerStatLegacyFieldKey];
  }
  return key;
}

export function shouldHidePlayerMatchStatKey(key: string) {
  return PLAYER_MATCH_STAT_EXCLUDED_KEYS.has(key) || key.startsWith('expected_');
}
