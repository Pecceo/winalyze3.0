// File: src/modules/match/upcoming/combined-formations/types/index.ts
// Descrizione: Tipi condivisi dal modulo Combined Formations.
// Responsabilità: Definire contratti di dominio per lineups e aggregati.
// Utilizzo: Importare come tipi dalle componenti/hook del modulo.

export type StatType = 'FALLI_FATTI' | 'FALLI_SUBITI' | 'CONTRASTI';

export type PlayerView = {
  id: string | number;
  name: string;
  number?: string | number | null;
  photo?: string | null;
  row: number;
  col: number;
  team_id: string | number;
};

export type AggregatedPlayerStats = Record<
  string | number,
  {
    // home side
    home_fouls_avg?: number | null;
    home_fouls_drawn_avg?: number | null;
    home_tackles_avg?: number | null;
    home_fouls_per90?: number | null;
    home_fouls_drawn_per90?: number | null;
    home_tackles_per90?: number | null;
    // away side
    away_fouls_avg?: number | null;
    away_fouls_drawn_avg?: number | null;
    away_tackles_avg?: number | null;
    away_fouls_per90?: number | null;
    away_fouls_drawn_per90?: number | null;
    away_tackles_per90?: number | null;
  }
>;

export type CombinedFormationsParams = {
  matchData: {
    id: string | number;
    league_id?: string | number | null;
    season_id?: string | number | null;
    home_team_id: string | number;
    away_team_id: string | number;
    status?: string;
    home_team?: { logo?: string | null } | null;
    away_team?: { logo?: string | null } | null;
    home_team_logo?: string | null;
    away_team_logo?: string | null;
  } | null;
};
