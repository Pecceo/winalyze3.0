// File: src/modules/leagues/research/types/index.ts
// Descrizione: Tipi dominio per la ricerca giocatori.

export type ResearchCategory = 'inceppato' | 'graziato' | 'spento' | 'impreciso' | 'morbido';

export type ResearchPosition = 'defender' | 'midfielder' | 'attacker';

export type ResearchFilters = {
  leagueId: string;
  seasonId?: number | null;
  category: ResearchCategory;
  positionTypeId: number;
  minMatches: number;
  minNoEventMatches: number;
  avgThreshold: number;
};

export type ResearchTeam = {
  id: number;
  name: string;
  logoUrl: string | null;
};

export type ResearchMatch = {
  id: number;
  date: string | null;
  home: ResearchTeam | null;
  away: ResearchTeam | null;
  playerTeamId: number | null;
};

export type ResearchPlayer = {
  id: number;
  name: string;
  photoUrl: string;
  /** Compatibility alias for currentTeam. */
  team: ResearchTeam | null;
  currentTeam: ResearchTeam | null;
  previousTeam: ResearchTeam | null;
  teamHistory: ResearchTeam[];
};

export type ResearchResult = {
  id: string;
  player: ResearchPlayer;
  categoryAverage: number | null;
  delayMatches: number;
  delayMinutes: number;
  lastMatch: ResearchMatch | null;
  nextMatch: ResearchMatch | null;
};
