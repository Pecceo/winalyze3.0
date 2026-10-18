// File: src/modules/match/upcoming/headtohead/services/getSquadContinuity.ts
// Descrizione: Continuità di rosa delle sfide dirette.
// Responsabilità: Confrontare chi era schierato in ogni sfida con chi compare nelle rose recenti.
// Utilizzo: Richiamato da useHeadToHeadContinuityQuery, alimenta i pesi del motore delle costanti.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { meetingContinuity } from '../utils/continuity';

const SCOPE = 'Match.PreMatch.HeadToHead.Continuity';

/** Finestra che definisce la rosa attuale, come da spec di design. */
const RECENT_SQUAD_MONTHS = 6;

function getPlayersForTeam(playersByTeam: Map<number, Set<number>>, teamId: number) {
  return playersByTeam.get(teamId) ?? new Set<number>();
}

export type GetSquadContinuityParams = {
  fixtureIds: number[];
  homeTeamId: string;
  awayTeamId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

/** Chiave: fixtureId. Valore: continuità 0..1. Le partite senza formazioni restano assenti. */
export type ContinuityByFixture = Map<number, number>;

const monthsAgoIso = (months: number): string => {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date.toISOString();
};

export async function getSquadContinuity(
  params: GetSquadContinuityParams,
): Promise<ContinuityByFixture> {
  const result: ContinuityByFixture = new Map();
  if (params.fixtureIds.length === 0) return result;

  const client = params.client ?? getSupabaseClient();
  const homeTeamNumericId = Number(params.homeTeamId);
  const awayTeamNumericId = Number(params.awayTeamId);

  const lineups = await client
    .from('lineups')
    .select('fixture_id, team_id, player_id')
    .in('fixture_id', params.fixtureIds)
    .in('team_id', [homeTeamNumericId, awayTeamNumericId])
    .abortSignal(params.signal as AbortSignal);

  if (lineups.error) {
    logger.warn(`${SCOPE}.LineupsError`, { message: lineups.error.message });
    throw new Error(lineups.error.message);
  }

  // Rosa attuale, in due passi invece di un embed fixtures!inner(date): l'embed pianifica un
  // hash join che materializza tutte le partite recenti di qualunque squadra prima di filtrare
  // (misurato 422ms), contro i 66ms di: 1) id delle partite nella finestra per le due squadre,
  // 2) lineups di quelle sole partite. Stesse righe restituite, nessun embed.
  const recentFixtures = await client
    .from('fixtures')
    .select('id')
    .or(
      `home_team_id.in.(${homeTeamNumericId},${awayTeamNumericId}),away_team_id.in.(${homeTeamNumericId},${awayTeamNumericId})`,
    )
    .gte('date', monthsAgoIso(RECENT_SQUAD_MONTHS))
    .abortSignal(params.signal as AbortSignal);

  if (recentFixtures.error) {
    logger.warn(`${SCOPE}.RecentFixturesError`, { message: recentFixtures.error.message });
    throw new Error(recentFixtures.error.message);
  }

  const recentFixtureIds = (recentFixtures.data ?? []).map((row) => row.id);

  const currentSquads = new Map<number, Set<number>>([
    [homeTeamNumericId, new Set()],
    [awayTeamNumericId, new Set()],
  ]);

  if (recentFixtureIds.length > 0) {
    const recentLineups = await client
      .from('lineups')
      .select('team_id, player_id')
      .in('team_id', [homeTeamNumericId, awayTeamNumericId])
      .in('fixture_id', recentFixtureIds)
      .abortSignal(params.signal as AbortSignal);

    if (recentLineups.error) {
      logger.warn(`${SCOPE}.RecentLineupsError`, { message: recentLineups.error.message });
      throw new Error(recentLineups.error.message);
    }

    for (const row of recentLineups.data ?? []) {
      currentSquads.get(row.team_id)?.add(row.player_id);
    }
  }

  const fielded = new Map<number, Map<number, Set<number>>>();
  for (const row of lineups.data ?? []) {
    const perFixture = fielded.get(row.fixture_id) ?? new Map<number, Set<number>>();
    const perTeam = perFixture.get(row.team_id) ?? new Set<number>();
    perTeam.add(row.player_id);
    perFixture.set(row.team_id, perTeam);
    fielded.set(row.fixture_id, perFixture);
  }

  for (const [fixtureId, perFixture] of fielded.entries()) {
    const hostPlayers = getPlayersForTeam(perFixture, homeTeamNumericId);
    const visitorPlayers = getPlayersForTeam(perFixture, awayTeamNumericId);
    const hostSquad = getPlayersForTeam(currentSquads, homeTeamNumericId);
    const visitorSquad = getPlayersForTeam(currentSquads, awayTeamNumericId);

    const homeStillIn = [...hostPlayers].filter((id) => hostSquad.has(id)).length;
    const awayStillIn = [...visitorPlayers].filter((id) => visitorSquad.has(id)).length;

    const continuity = meetingContinuity(
      homeStillIn,
      hostPlayers.size,
      awayStillIn,
      visitorPlayers.size,
    );
    if (continuity !== null) result.set(fixtureId, continuity);
  }

  return result;
}
