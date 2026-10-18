// File: src/modules/match/upcoming/officials/types/index.ts
// Descrizione: Tipi pubblici del modulo officials (API consumata da componenti/hook).
// Responsabilità: Esporre tipi riusati all'interno del modulo.
// Utilizzo: import nei componenti/hook/services.
// Tipi pubblici del modulo officials

export type IdLike = string | number;

export type PlayerRef = {
  id: IdLike;
  display_name?: string | null;
  jersey?: string | number | null;
  image_path?: string | null;
  team_id?: IdLike | null;
};

export type PlayerView = {
  id: IdLike;
  name: string;
  jersey: string;
  image?: string | null;
  row: number;
  col: number;
  rating?: number | null;
  isCaptain?: boolean;
};

export type MatchDataShape = {
  id: IdLike;
  status?: string;
  date?: string | null;
  league_id?: IdLike | null;
  season_id?: IdLike | null;
  home_team_id: IdLike;
  away_team_id: IdLike;
  home_team?: { logo?: string | null } | null;
  away_team?: { logo?: string | null } | null;
};

export type TeamsOverride = {
  homeTeamId?: IdLike;
  awayTeamId?: IdLike;
  homeTeam?: { name: string; logo?: string | null };
  awayTeam?: { name: string; logo?: string | null };
};

export type UnavailablePlayer = {
  player: PlayerRef;
  type_id?: number | null;
  type_name?: string | null;
  category?: string | null;
};

export type UnavailableSplit = {
  home: UnavailablePlayer[];
  away: UnavailablePlayer[];
};
