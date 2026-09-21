// File: src/modules/match/upcoming/headtohead/types/domain.ts
// Descrizione: Modello di dominio del testa a testa pre-partita.
// Responsabilità: Descrivere sfide, baseline, gol e orientamento senza dipendenze esterne.
// Utilizzo: Consumato da utils puri, services e views del modulo.

/** Chi gioca in casa nella partita in arrivo. Orienta tutti i calcoli. */
export type H2HOrientation = {
  homeTeamId: number;
  awayTeamId: number;
};

/** Un gol, con il minuto e la squadra che lo ha segnato. */
export type H2HGoal = {
  minute: number;
  teamId: number;
  penalty: boolean;
};

/** Statistiche di una partita, sempre in ordine casa/trasferta della partita stessa. */
export type H2HMeetingStats = {
  possessionHome: number | null;
  possessionAway: number | null;
  cornersHome: number | null;
  cornersAway: number | null;
  shotsHome: number | null;
  shotsAway: number | null;
  shotsOnTargetHome: number | null;
  shotsOnTargetAway: number | null;
  foulsHome: number | null;
  foulsAway: number | null;
  offsidesHome: number | null;
  offsidesAway: number | null;
  savesHome: number | null;
  savesAway: number | null;
  tacklesHome: number | null;
  tacklesAway: number | null;
  yellowCardsHome: number | null;
  yellowCardsAway: number | null;
  redCardsHome: number | null;
  redCardsAway: number | null;
  bigChancesHome: number | null;
  bigChancesAway: number | null;
  dangerousAttacksHome: number | null;
  dangerousAttacksAway: number | null;
};

/** Una sfida diretta già giocata. */
export type H2HMeeting = {
  fixtureId: number;
  /** ISO 8601. */
  date: string;
  leagueId: number;
  leagueName: string | null;
  seasonName: string | null;
  homeTeamId: number;
  awayTeamId: number;
  scoreHome: number;
  scoreAway: number;
  htHome: number | null;
  htAway: number | null;
  /** null quando match_statistics non ha la riga. */
  stats: H2HMeetingStats | null;
  /** null quando gli eventi gol non sono disponibili per questa partita. */
  goals: H2HGoal[] | null;
  /** Quota 0..1 di giocatori ancora in rosa, media delle due squadre. null se formazioni assenti. */
  continuity: number | null;
};

/** Una partita della baseline: ultime 10 di una squadra nel ruolo che avrà nella partita in arrivo. */
export type BaselineMatch = {
  fixtureId: number;
  date: string;
  /** true se la squadra di riferimento giocava in casa. */
  teamWasHome: boolean;
  scoreHome: number;
  scoreAway: number;
  htHome: number | null;
  htAway: number | null;
  stats: H2HMeetingStats | null;
  goals: H2HGoal[] | null;
};

/** Il modello completo assemblato dall'hook di orchestrazione. */
export type HeadToHeadModel = {
  orientation: H2HOrientation;
  meetings: H2HMeeting[];
  /** Ultime 10 in casa della squadra che gioca in casa. */
  homeBaseline: BaselineMatch[];
  /** Ultime 10 in trasferta della squadra che gioca in trasferta. */
  awayBaseline: BaselineMatch[];
};

/** Nome e logo di una squadra, per il rendering. Il logo arriva dal DB e può mancare. */
export type H2HTeamIdentity = {
  name: string;
  /** URL. Null o stringa vuota: la vista mostra un ripiego con l'iniziale. */
  logo: string | null;
};

/**
 * Stato della relazione di rivalita per la coppia corrente.
 * `not_listed` significa soltanto che la coppia non compare nella fonte disponibile;
 * `unknown` preserva la distinzione dagli errori o da una query ancora in corso.
 */
export type H2HRivalryStatus =
  | { status: 'listed'; lastUpdated: string }
  | { status: 'not_listed' }
  | { status: 'unknown' };
