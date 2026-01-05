// File: src/modules/leagues/quotes/services/queries.ts
// Descrizione: Query verso Supabase per matches/teams/players e mock bookmakers.
// Responsabilità: Eseguire SELECT con validazione e tracking.
// Utilizzo: import * as queries from './queries'; await queries.getUpcomingMatchesForNextRound(id);

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { MATCH_STATUS_UPCOMING } from '../constants/domain';
import { FETCH_SCOPE, SCOPE, SCOPE_KEY, quotesEvent } from '../constants/scope';
import { buildAnalyticsRefs } from '../utils/analyticsPrivacy';

import {
  FixturesListSchema,
  TeamsListSchema,
  PlayersListSchema,
  BookmakersListSchema,
  type Fixture,
  type Team,
  type Player,
  type Bookmaker,
} from './schemas';

const LOG_SCOPE = SCOPE_KEY;
const fetchEvent = (suffix: string) => `${FETCH_SCOPE}.${suffix}`;
const INVALID_INPUT_EVENT = `${SCOPE}.Input.InvalidId` as const;

function ensureNumericId(raw: string, kind: 'leagueId' | 'teamId') {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    const error = new Error(`Invalid ${kind}: expected numeric`);
    track(INVALID_INPUT_EVENT, { scope: LOG_SCOPE, kind, raw });
    throw error;
  }
  return parsed;
}

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${LOG_SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      reason: 'no-client',
    });
    throw new Error(message);
  }
  return resolved;
}

/**
 * Prende le partite "DA GIOCARE" del prossimo round disponibile per la lega.
 * - Se non c'è nessun round futuro → ritorna [] (caso normale).
 * - Se Supabase o la validazione falliscono → lancia errore (così la UI vede errore vero).
 */
export async function getUpcomingMatchesForNextRound(
  leagueId: string,
  client?: SupabaseClientType,
): Promise<Fixture[]> {
  const supabase = getClientOrThrow(client);
  const refs = buildAnalyticsRefs({ leagueId });

  const leagueIdNum = ensureNumericId(leagueId, 'leagueId');

  // 1) Trova il primo round con status "DA GIOCARE"
  const { data: roundsData, error: roundsError } = await supabase
    .from('fixtures')
    .select('round')
    .eq('league_id', leagueIdNum)
    .eq('status', MATCH_STATUS_UPCOMING)
    .order('round', { ascending: true });

  if (roundsError) {
    logger.error(`${LOG_SCOPE}: rounds fetch error`, roundsError);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      ...refs,
      step: 'rounds',
    });
    throw roundsError;
  }

  const first = Array.isArray(roundsData) && roundsData.length > 0 ? roundsData[0] : undefined;

  const nextRound =
    first && first.round !== null && first.round !== undefined ? String(first.round) : null;

  if (!nextRound) {
    track(fetchEvent('Empty'), {
      scope: LOG_SCOPE,
      ...refs,
      reason: 'no-upcoming-round',
    });
    return [];
  }

  // 2) Prende le partite del round trovato
  const { data, error } = await supabase
    .from('fixtures')
    .select(
      `
      *,
      home_team:teams!home_team_id(id, name, logo),
      away_team:teams!away_team_id(id, name, logo)
    `,
    )
  .eq('league_id', leagueIdNum)
    .eq('status', MATCH_STATUS_UPCOMING)
    .eq('round', nextRound)
    .order('date', { ascending: true });

  if (error) {
    logger.error(`${LOG_SCOPE}: matches fetch error`, error);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      ...refs,
      round: nextRound,
      step: 'fixtures',
    });
    throw error;
  }

  const parseResult = FixturesListSchema.safeParse(data ?? []);
  if (!parseResult.success) {
    logger.error(`${LOG_SCOPE}: invalid fixtures payload`, parseResult.error.flatten());
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      ...refs,
      round: nextRound,
      reason: 'validation-failed',
    });
    throw new Error('Invalid fixtures data for upcoming matches');
  }

  const fixtures = parseResult.data as Fixture[];

  if (fixtures.length === 0) {
    track(fetchEvent('Empty'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      ...refs,
      round: nextRound,
      reason: 'no-matches-for-round',
    });
  } else {
    track(fetchEvent('Success'), {
      scope: LOG_SCOPE,
      kind: 'matches',
      ...refs,
      round: nextRound,
      count: fixtures.length,
    });
  }

  return fixtures;
}

/**
 * Ritorna i team di una lega.
 * - [] solo se davvero non ci sono team.
 * - Error se Supabase / validazione falliscono.
 */
export async function getTeamsByLeague(
  leagueId: string,
  client?: SupabaseClientType,
): Promise<Team[]> {
  const supabase = getClientOrThrow(client);
  const refs = buildAnalyticsRefs({ leagueId });

  const leagueIdNum = ensureNumericId(leagueId, 'leagueId');

  const { data, error } = await supabase
    .from('teams')
    .select('id, name, logo')
    .eq('league_id', leagueIdNum)
    .order('name', { ascending: true });

  if (error) {
    logger.warn(`${LOG_SCOPE}: teams fetch error`, error);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'teams',
      ...refs,
    });
    throw error;
  }

  const parsed = TeamsListSchema.safeParse(data ?? []);
  if (!parsed.success) {
    logger.error(`${LOG_SCOPE}: invalid teams payload`, parsed.error.flatten());
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'teams',
      ...refs,
      reason: 'validation-failed',
    });
    throw new Error('Invalid teams data');
  }

  return parsed.data as Team[];
}

/**
 * Ritorna i giocatori di un team.
 * - [] se il team non ha giocatori.
 * - Error se Supabase / validazione falliscono.
 */
export async function getPlayersByTeam(
  teamId: string,
  client?: SupabaseClientType,
): Promise<Player[]> {
  const supabase = getClientOrThrow(client);
  const refs = buildAnalyticsRefs({ teamId });

  const teamIdNum = ensureNumericId(teamId, 'teamId');

  const { data, error } = await supabase
    .from('players')
    .select(
      `
      id,
      display_name,
      position_id,
      position:type!players_position_id_fkey(id, name)
    `,
    )
  .eq('team_id', teamIdNum)
    .order('position_id', { ascending: true });

  if (error) {
    logger.warn(`${LOG_SCOPE}: players fetch error`, error);
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'players',
      ...refs,
    });
    throw error;
  }

  const parsed = PlayersListSchema.safeParse(data ?? []);
  if (!parsed.success) {
    logger.error(`${LOG_SCOPE}: invalid players payload`, parsed.error.flatten());
    track(fetchEvent('Error'), {
      scope: LOG_SCOPE,
      kind: 'players',
      ...refs,
      reason: 'validation-failed',
    });
    throw new Error('Invalid players data');
  }

  return parsed.data as Player[];
}

/**
 * Mock bookmakers:
 * - nessuna chiamata API
 * - struttura compatibile con Zod + TS
 * - niente `as unknown as` o valori undefined finti
 */
export async function getMockBookmakers(
  category: 'Partita' | 'Squadra' | 'Giocatore',
): Promise<Bookmaker[]> {
  try {
    let mock: Array<unknown>;

    if (category === 'Partita') {
      mock = [
        {
          id: '1',
          name: 'Bet365',
          odds: {
            '1': 2.1,
            X: 3.2,
            '2': 3.5,
            Under: { quote: 1.85, line: 2.5 },
            Over: { quote: 1.95, line: 2.5 },
          },
        },
        {
          id: '2',
          name: 'William Hill',
          odds: {
            '1': 2.05,
            X: 3.3,
            '2': 3.6,
            Under: { quote: 1.9, line: 2.5 },
            Over: { quote: 1.9, line: 2.5 },
          },
        },
        {
          id: '3',
          name: 'Betfair',
          odds: {
            '1': 2.15,
            X: 3.15,
            '2': 3.4,
            Under: { quote: 1.88, line: 3.0 },
            Over: { quote: 1.92, line: 3.0 },
          },
        },
        {
          id: '4',
          name: 'Pinnacle',
          odds: {
            '1': 2.12,
            X: 3.25,
            '2': 3.45,
            Under: { quote: 1.87, line: 2.0 },
            Over: { quote: 1.93, line: 2.0 },
          },
        },
        {
          id: '5',
          name: 'Unibet',
          odds: {
            '1': 2.08,
            X: 3.28,
            '2': 3.55,
            Under: { quote: 1.86, line: 1.5 },
            Over: { quote: 1.94, line: 1.5 },
          },
        },
      ];
    } else if (category === 'Squadra') {
      // Solo mercati Under/Over per gol squadra, niente 1X2
      mock = [
        {
          id: '1',
          name: 'Bet365',
          odds: {
            Under: { quote: 1.82, line: 4.5 },
            Over: { quote: 1.98, line: 4.5 },
          },
        },
        {
          id: '2',
          name: 'William Hill',
          odds: {
            Under: { quote: 1.85, line: 4.5 },
            Over: { quote: 1.95, line: 4.5 },
          },
        },
        {
          id: '3',
          name: 'Betfair',
          odds: {
            Under: { quote: 1.9, line: 5.0 },
            Over: { quote: 1.9, line: 5.0 },
          },
        },
        {
          id: '4',
          name: 'Pinnacle',
          odds: {
            Under: { quote: 1.88, line: 4.0 },
            Over: { quote: 1.92, line: 4.0 },
          },
        },
        {
          id: '5',
          name: 'Unibet',
          odds: {
            Under: { quote: 1.83, line: 3.5 },
            Over: { quote: 1.97, line: 3.5 },
          },
        },
      ];
    } else {
      // Giocatore: ad esempio Under/Over tiri / gol
      mock = [
        {
          id: '1',
          name: 'Bet365',
          odds: {
            Under: { quote: 1.75, line: 1.5 },
            Over: { quote: 2.05, line: 1.5 },
          },
        },
        {
          id: '2',
          name: 'William Hill',
          odds: {
            Under: { quote: 1.8, line: 1.5 },
            Over: { quote: 2.0, line: 1.5 },
          },
        },
        {
          id: '3',
          name: 'Betfair',
          odds: {
            Under: { quote: 1.85, line: 2.0 },
            Over: { quote: 1.95, line: 2.0 },
          },
        },
        {
          id: '4',
          name: 'Pinnacle',
          odds: {
            Under: { quote: 1.78, line: 1.0 },
            Over: { quote: 2.02, line: 1.0 },
          },
        },
        {
          id: '5',
          name: 'Unibet',
          odds: {
            Under: { quote: 1.82, line: 0.5 },
            Over: { quote: 1.98, line: 0.5 },
          },
        },
      ];
    }

    // Verifica con Zod (così se cambiamo struttura ce ne accorgiamo)
    const parsed = BookmakersListSchema.parse(mock);
    track(quotesEvent('Bookmakers.Fetch.Success'), {
      scope: LOG_SCOPE,
      count: parsed.length,
      category,
    });

    return parsed as Bookmaker[];
  } catch (err) {
    logger.warn(`${LOG_SCOPE}: bookmakers mock error`, err);
    track(quotesEvent('Bookmakers.Fetch.Error'), {
      scope: LOG_SCOPE,
      category,
      reason: (err as Error | undefined)?.message ?? 'unknown',
    });
    return [];
  }
}
