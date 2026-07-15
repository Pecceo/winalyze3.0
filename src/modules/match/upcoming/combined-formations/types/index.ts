// File: src/modules/match/upcoming/combined-formations/types/index.ts
// Descrizione: Tipi condivisi dal modulo Duelli (combined-formations).
// Responsabilità: Definire contratti di dominio per la vista formazioni/duelli.
// Utilizzo: Importare come tipi dalle componenti/hook del modulo.

export type PlayerView = {
  id: string | number;
  name: string;
  number?: string | number | null;
  photo?: string | null;
  row: number;
  col: number;
  team_id: string | number;
};

export type CombinedFormationsParams = {
  matchData: {
    id: string | number;
    league_id?: string | number | null;
    season_id?: string | number | null;
    home_team_id: string | number;
    away_team_id: string | number;
    status?: string;
    date?: string | null;
    home_team?: { logo?: string | null } | null;
    away_team?: { logo?: string | null } | null;
    home_team_logo?: string | null;
    away_team_logo?: string | null;
  } | null;
};
