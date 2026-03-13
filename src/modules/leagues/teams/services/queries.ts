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
  team_colors?:
    | {
        primary_color: string | null;
        secondary_color: string | null;
      }
    | { primary_color: string | null; secondary_color: string | null }[]
    | null;
}

interface LeagueTeamRow {
  team: TeamRow | TeamRow[] | null;
}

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
  opts?: { signal?: AbortSignal | undefined; client?: SupabaseClientType },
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
    const query = supabase
      .from('league_teams')
      .select('team:teams(id, name, logo, team_colors(primary_color, secondary_color))')
      .eq('league_id', leagueNumeric);

    const executedQuery =
      opts?.signal && typeof (query as { abortSignal?: unknown }).abortSignal === 'function'
        ? (
            query as unknown as {
              abortSignal: (s: AbortSignal) => Promise<{ data: TeamRow[]; error: unknown }>;
            }
          ).abortSignal(opts.signal)
        : query;

    const { data, error } = await executedQuery;

    if (error) {
      logger.error(`${SCOPE}: fetch error`, error);
      throw error;
    }

    const rows = (data ?? []) as LeagueTeamRow[];

    const seen = new Set<string>();
    const normalized: Team[] = rows
      .map((row) => (Array.isArray(row.team) ? row.team[0] : row.team))
      .filter((team): team is TeamRow => Boolean(team))
      .map((team) => {
        const id = String(team.id);
        const name = String(team.name ?? '').trim();
        const logo =
          team.logo !== null && team.logo !== undefined ? String(team.logo).trim() : null;
        const colors = Array.isArray(team.team_colors) ? team.team_colors[0] : team.team_colors;
        const primaryColor =
          colors?.primary_color !== null && colors?.primary_color !== undefined
            ? String(colors.primary_color).trim()
            : null;
        const secondaryColor =
          colors?.secondary_color !== null && colors?.secondary_color !== undefined
            ? String(colors.secondary_color).trim()
            : null;
        return { id, name, logo, primaryColor, secondaryColor };
      })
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
