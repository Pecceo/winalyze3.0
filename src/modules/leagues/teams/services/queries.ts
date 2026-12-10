// File: src/modules/leagues/teams/services/queries.ts
// Descrizione: Servizi di fetching per la lista squadre per lega.
// Responsabilità: Chiamare Supabase, validare i dati con Zod, loggare eventi.
// Utilizzo: Usato da hooks/useTeams.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

// Import componenti/moduli interni
import { TeamListSchema, type Team } from './schemas';

const SCOPE = 'leagues.teams';

// Tipi grezzi da DB per normalizzazione
interface TeamRow {
  id: number;
  name: string;
  logo: string | null;
}

interface LeagueTeamRow {
  team: TeamRow | TeamRow[] | null;
}

const PLACEHOLDER_TEAM_NAME_RE = /^(?:tbc|\d+(?:st|nd|rd|th)\s+ranked)$/i;

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
}

export async function fetchTeamsByLeague(
  leagueId: string,
  opts?: {
    seasonId?: string | number | null | undefined;
    signal?: AbortSignal | undefined;
    client?: SupabaseClientType;
  },
): Promise<Team[]> {
  // Abort precoce se cancellato
  if (!leagueId) return [];
  if (opts?.signal?.aborted) {
    const abortError = new Error('Aborted');
    abortError.name = 'AbortError';
    throw abortError;
  }

  const supabase = getClientOrThrow(opts?.client);

  try {
    const leagueNumeric = Number(leagueId);
    if (!Number.isFinite(leagueNumeric)) return [];
    const seasonNumeric =
      opts?.seasonId === undefined || opts.seasonId === null || opts.seasonId === ''
        ? null
        : Number(opts.seasonId);
    if (
      opts?.seasonId !== undefined &&
      opts.seasonId !== null &&
      opts.seasonId !== '' &&
      !Number.isFinite(seasonNumeric)
    ) {
      return [];
    }

    if (
      seasonNumeric === null ||
      !Number.isSafeInteger(seasonNumeric) ||
      seasonNumeric <= 0 ||
      !Number.isSafeInteger(leagueNumeric) ||
      leagueNumeric <= 0
    ) {
      throw new Error('Invalid league or season');
    }
    const rows: LeagueTeamRow[] = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      let query = supabase
        .from('league_teams')
        .select('team:teams(id, name, logo)')
        .eq('league_id', leagueNumeric)
        .eq('season_id', seasonNumeric)
        .order('id', { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (opts?.signal) query = query.abortSignal(opts.signal);
      const { data, error } = await query;
      if (error) throw error;
      const page = (data ?? []) as LeagueTeamRow[];
      rows.push(...page);
      if (page.length < pageSize) break;
    }

    if (rows.some((row) => !row.team || (Array.isArray(row.team) && row.team.length !== 1))) {
      throw new Error('Invalid teams data');
    }
    const seen = new Set<string>();
    const normalized: Team[] = rows
      .map((row) => (Array.isArray(row.team) ? row.team[0] : row.team))
      .filter((team): team is TeamRow => Boolean(team))
      .map((team) => {
        const id = String(team.id);
        const name = String(team.name ?? '').trim();
        const logo =
          team.logo !== null && team.logo !== undefined ? String(team.logo).trim() : null;
        return { id, name, logo };
      })
      .filter((team) => !PLACEHOLDER_TEAM_NAME_RE.test(team.name))
      .filter((team) => {
        if (seen.has(team.id)) return false;
        seen.add(team.id);
        return true;
      });

    const parsed = TeamListSchema.safeParse(normalized);
    if (!parsed.success) {
      logger.error(`${SCOPE}: invalid teams payload`, parsed.error.flatten());
      throw new Error('Invalid teams data');
    }

    return parsed.data;
  } catch (err) {
    if ((err as Error | undefined)?.name === 'AbortError') {
      logger?.debug?.(`${SCOPE}: fetch aborted`, { leagueId });
      throw err;
    }
    logger.error(`${SCOPE}: unexpected fetch error`, err);
    throw err instanceof Error ? err : new Error('Impossibile caricare le squadre della lega');
  }
}
