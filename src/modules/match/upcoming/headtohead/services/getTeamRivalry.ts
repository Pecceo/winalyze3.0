// File: src/modules/match/upcoming/headtohead/services/getTeamRivalry.ts
// Descrizione: Lookup della rivalita registrata fra le due squadre della partita.
// Responsabilita: Trattare la relazione come simmetrica senza confondere assenza ed errore.
// Utilizzo: Richiamato esclusivamente dalla query TanStack del modulo testa a testa.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { H2HRivalryStatus } from '../types/domain';

const SCOPE = 'Match.PreMatch.HeadToHead.Rivalry';

export type TeamRivalryLookup = Exclude<H2HRivalryStatus, { status: 'unknown' }>;

export type GetTeamRivalryParams = {
  homeTeamId: string;
  awayTeamId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

export async function getTeamRivalry(params: GetTeamRivalryParams): Promise<TeamRivalryLookup> {
  const home = Number(params.homeTeamId);
  const away = Number(params.awayTeamId);

  if (!Number.isFinite(home) || !Number.isFinite(away) || home === away) {
    return { status: 'not_listed' };
  }

  const client = params.client ?? getSupabaseClient();
  const pairFilter = [
    `and(team_id.eq.${home},rival_team_id.eq.${away})`,
    `and(team_id.eq.${away},rival_team_id.eq.${home})`,
  ].join(',');

  // Alcune coppie esistono in entrambe le direzioni. limit(1) evita che la duplicazione
  // direzionale diventi un errore di cardinalita, scegliendo la riga aggiornata piu di recente.
  const response = await client
    .from('team_rivals')
    .select('last_updated')
    .or(pairFilter)
    .order('last_updated', { ascending: false })
    .limit(1)
    .abortSignal(params.signal as AbortSignal);

  if (response.error) {
    logger.warn(`${SCOPE}.LookupError`, { message: response.error.message, home, away });
    throw new Error(response.error.message);
  }

  const row = response.data?.[0];
  return row ? { status: 'listed', lastUpdated: row.last_updated } : { status: 'not_listed' };
}
