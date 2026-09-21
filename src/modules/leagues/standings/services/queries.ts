// File: src/modules/leagues/standings/services/queries.ts
// Descrizione: Query Supabase per standings con validazione Zod, logging e analytics.
// Responsabilità: Eseguire la select standings per lega e mappare goalDifference.
// Utilizzo: import { getStandingsByLeague } from './queries';

import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import { track } from '@/src/core/analytics';
import { getCommonAnalyticsContext } from '@/src/core/analytics/context';
import { logger } from '@/src/core/logger/logger';

import { StandingSchema, type Standing } from './schemas';

const SCOPE = 'leagues.standings';

export interface GetStandingsByLeagueParams {
  leagueId: string;
  seasonId?: string | number | null;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    track('Leagues.Standings.Fetch.Error', {
      scope: SCOPE,
      reason: 'no-client',
    });
    throw new Error(message);
  }
  return resolved;
}

export async function getStandingsByLeague({
  leagueId,
  seasonId,
  signal,
  client,
}: GetStandingsByLeagueParams): Promise<Standing[]> {
  const supabase = getClientOrThrow(client);
  const common = getCommonAnalyticsContext();

  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) {
    const message = 'ID lega non valido';
    track('Leagues.Standings.Fetch.Error', {
      scope: SCOPE,
      leagueId,
      reason: 'invalid-input',
      ...common,
    });
    throw new Error(message);
  }
  const seasonIdNum =
    seasonId === undefined || seasonId === null || seasonId === '' ? null : Number(seasonId);
  if (
    seasonId !== undefined &&
    seasonId !== null &&
    seasonId !== '' &&
    !Number.isFinite(seasonIdNum)
  ) {
    const message = 'ID stagione non valido';
    track('Leagues.Standings.Fetch.Error', {
      scope: SCOPE,
      leagueId,
      seasonId,
      reason: 'invalid-input',
      ...common,
    });
    throw new Error(message);
  }

  try {
    const from = supabase.from('standings');
    const maybeAbortable = from as unknown as {
      abortSignal?: (signal: AbortSignal) => typeof from;
      select: (cols: string) => typeof from;
    };
    const withAbort =
      signal && maybeAbortable.abortSignal ? maybeAbortable.abortSignal(signal) : from;
    let query = withAbort
      .select(
        'team_id, league_id, season_id, position, points, played, won, draw, lost, goals_for, goals_against, form, standing_rule_type_id, team:teams ( id, name, logo )',
      )
      .eq('league_id', leagueIdNum);
    if (seasonIdNum !== null) {
      query = query.eq('season_id', seasonIdNum);
    }
    query = query.order('position', { ascending: true, nullsFirst: false });
    const { data, error } = await query;

    if (error) {
      const { reason, userMessage } = classifySupabaseError(
        error as unknown as Record<string, unknown>,
      );
      logger.error(`${SCOPE}: standings fetch error`, { error, reason });
      track('Leagues.Standings.Fetch.Error', {
        scope: SCOPE,
        leagueId,
        seasonId: seasonIdNum,
        reason,
        ...common,
      });
      // Propaga un errore con messaggio più chiaro per la UI
      throw new Error(userMessage);
    }

    const rows = (data ?? []) as unknown[];

    let invalidCount = 0;
    const parsed: Standing[] = rows
      .map((row): Standing | null => {
        const safe = StandingSchema.safeParse(row);
        if (!safe.success) {
          invalidCount += 1;
          logger.warn(`${SCOPE}: invalid standing row`, safe.error.flatten());
          return null;
        }

        const base = safe.data;

        return {
          team_id: base.team_id,
          league_id: base.league_id,
          season_id: base.season_id ?? null,
          position: base.position ?? null,
          points: base.points,
          played: base.played,
          won: base.won,
          draw: base.draw,
          lost: base.lost,
          goals_for: base.goals_for,
          goals_against: base.goals_against,
          form: base.form ?? null,
          standing_rule_type_id: base.standing_rule_type_id ?? null,
          team: base.team
            ? {
                id: base.team.id,
                name: base.team.name,
                logo: base.team.logo ?? null,
              }
            : null,
          goalDifference: base.goals_for - base.goals_against,
        };
      })
      .filter((item: Standing | null): item is Standing => item !== null);

    if (invalidCount > 0) {
      logger.warn(`${SCOPE}: scartate ${invalidCount} righe standings invalide`, {
        invalidCount,
        leagueId,
      });
      track('Leagues.Standings.Data.InvalidRow', {
        scope: SCOPE,
        leagueId,
        seasonId: seasonIdNum,
        invalidCount,
        ...common,
      });
    }

    if (parsed.length === 0) {
      track('Leagues.Standings.Fetch.Empty', {
        scope: SCOPE,
        leagueId,
        seasonId: seasonIdNum,
        ...common,
      });
    } else {
      track('Leagues.Standings.Fetch.Success', {
        scope: SCOPE,
        leagueId,
        seasonId: seasonIdNum,
        count: parsed.length,
        ...common,
      });
    }

    return parsed;
  } catch (err) {
    if (isAbortError(err)) {
      // Abort: non tracciare come errore user-facing
      logger.debug?.(`${SCOPE}: fetch aborted`, { leagueId });
      throw err;
    }
    const { reason, userMessage } = classifyUnexpectedError(err);
    logger.error(`${SCOPE}: standings fetch unexpected error`, { err, reason });
    track('Leagues.Standings.Fetch.Error', {
      scope: SCOPE,
      leagueId,
      seasonId: seasonIdNum,
      reason,
      ...common,
    });

    // Importante: errore vero → lo propaghiamo, non fingiamo standings vuote
    throw new Error(userMessage);
  }
}

// Helper: mappa errori supabase in categorie comprensibili e messaggi UI
type SupabaseLikeError = {
  code?: string | number;
  status?: number;
  message?: string;
};

function classifySupabaseError(error: Record<string, unknown>) {
  const e = error as SupabaseLikeError;
  const code = e.code !== undefined && e.code !== null ? String(e.code) : '';
  const status = typeof e.status === 'number' ? e.status : 0;
  const message = e.message ?? '';
  const mapped = mapSupabaseError(error);

  // Categorie comuni
  if (mapped.code === 'relation-missing' || status === 404) {
    return { reason: 'not-found', userMessage: 'Classifica non trovata per questa lega.' } as const;
  }
  if (mapped.code === 'auth') {
    return {
      reason: 'permission-denied',
      userMessage: 'Non hai i permessi per vedere questa classifica.',
    } as const;
  }
  if (status === 429) {
    return { reason: 'rate-limit', userMessage: 'Troppe richieste. Riprova tra poco.' } as const;
  }
  if (code === '22P02') {
    return { reason: 'validation', userMessage: 'Dati non validi per la classifica.' } as const;
  }
  if (mapped.code === 'timeout') {
    return { reason: 'timeout', userMessage: 'Timeout nel caricamento della classifica.' } as const;
  }
  const msg = typeof message === 'string' ? message.toLowerCase() : '';
  if (mapped.code === 'network' || msg.includes('fetch') || msg.includes('network')) {
    return {
      reason: 'network',
      userMessage: 'Problema di rete. Controlla la connessione e riprova.',
    } as const;
  }
  return { reason: 'supabase-error', userMessage: 'Impossibile caricare la classifica.' } as const;
}

function classifyUnexpectedError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (msg.toLowerCase().includes('network')) {
    return {
      reason: 'network',
      userMessage: 'Problema di rete. Controlla la connessione e riprova.',
    } as const;
  }
  return {
    reason: 'unexpected-error',
    userMessage: 'Si è verificato un errore imprevisto.',
  } as const;
}

function isAbortError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof DOMException && err.name === 'AbortError') return true;
  const maybe = err as { name?: string };
  return maybe?.name === 'AbortError';
}
