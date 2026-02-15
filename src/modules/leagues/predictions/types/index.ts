// File: src/modules/leagues/predictions/types/index.ts
// Description: Public domain types for leagues/predictions.

import type { PredictionCard } from '../services/engine';

export type { PredictionCard } from '../services/engine';

export interface PredictionTeamMini {
  id: number;
  name: string;
  logo?: string | null;
}

export interface PredictionRefereeMini {
  id: number | null;
  commonName?: string | null;
}

export interface PredictionFixture {
  id: number;
  leagueId: number;
  round: string;
  date: string;
  status: string;
  scoreHome: number | null;
  scoreAway: number | null;
  homeTeam: PredictionTeamMini;
  awayTeam: PredictionTeamMini;
  referee: PredictionRefereeMini | null;
}

export interface FixturePredictionPayload {
  fixtureId: number;
  leagueId: number;
  homeTeam: PredictionTeamMini;
  awayTeam: PredictionTeamMini;
  referee: PredictionRefereeMini | null;
}

export interface FixturePredictionResult {
  cards: PredictionCard[];
}
