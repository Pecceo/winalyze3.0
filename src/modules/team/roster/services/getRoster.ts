// File: src/modules/team/roster/services/getRoster.ts
// Descrizione: Service per ottenere il read model roster (giocatori + allenatore) da Supabase.
// Responsabilità: Eseguire la RPC, validare con Zod e restituire fallback vuoto in caso di errore.
// Utilizzo: usato da useRoster e direttamente in test.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { RosterData } from '../types';

import { TeamRosterReadModelRowsSchema } from './schemas';

const EMPTY_ROSTER: RosterData = { players: [], coach: null };

type RpcError = { code?: string; message?: string } | Error | null;
type RpcResponse = {
  data: unknown;
  error: RpcError;
};
type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }

  return request;
}

function getClientOrThrow(client?: SupabaseClientType): SupabaseClientType {
  const resolved = (client ?? getSupabaseClient()) as SupabaseClientType | null;
  if (!resolved) {
    throw new Error('Supabase client non inizializzato');
  }

  return resolved;
}

function getErrorCode(error: RpcError): string | undefined {
  if (!error || typeof error !== 'object' || !('code' in error)) return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' && code.length > 0 ? code : undefined;
}

function getErrorMessage(error: RpcError): string | undefined {
  if (!error) return undefined;
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    return typeof message === 'string' ? message : undefined;
  }

  return undefined;
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException ||
    (error instanceof Error && error.name === 'AbortError') ||
    String(error).includes('AbortError')
  );
}

function toPositiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

async function runRosterQuery(
  supabaseClient: SupabaseClientType,
  teamId: number,
  signal?: AbortSignal,
): Promise<RpcResponse> {
  let request = supabaseClient.rpc('get_team_roster', {
    p_team_id: teamId,
  }) as RpcRequest<RpcResponse>;
  request = attachAbortSignal(request, signal);

  return request;
}

export async function getRoster(
  teamId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<RosterData> {
  try {
    if (signal?.aborted) {
      logger.warn('team.roster', 'getRoster:aborted:pre');
      return EMPTY_ROSTER;
    }

    const numericTeamId = toPositiveInteger(teamId);
    if (!numericTeamId) {
      logger.error('team.roster', 'getRoster:error:invalid-team-id', { teamId });
      return EMPTY_ROSTER;
    }

    const supabaseClient = getClientOrThrow(client);
    let { data, error } = await runRosterQuery(supabaseClient, numericTeamId, signal);

    if (getErrorCode(error) === '57014') {
      logger.warn('team.roster', 'getRoster:query:timeout', {
        code: getErrorCode(error),
        msg: getErrorMessage(error),
      });

      const retryQuery = await runRosterQuery(supabaseClient, numericTeamId, signal);
      data = retryQuery.data;
      error = retryQuery.error;
    }

    if (signal?.aborted) {
      logger.warn('team.roster', 'getRoster:aborted:mid');
      return EMPTY_ROSTER;
    }

    if (error) {
      logger.error('team.roster', 'getRoster:error:query', {
        code: getErrorCode(error),
        msg: getErrorMessage(error),
      });
      track('Team.Roster.Fetch.Error', { code: getErrorCode(error) });
      return EMPTY_ROSTER;
    }

    const parsed = TeamRosterReadModelRowsSchema.safeParse(
      Array.isArray(data) ? data : data ? [data] : [],
    );

    if (!parsed.success) {
      logger.error('team.roster', 'getRoster:error:validation', {
        issues: parsed.error.issues,
      });
      track('Team.Roster.Fetch.Error', { reason: 'validation' });
      return EMPTY_ROSTER;
    }

    const readModel = parsed.data[0];
    const players = readModel?.players ?? [];
    const coach = readModel?.coach ?? null;

    if (players.length === 0) {
      track('Team.Roster.Fetch.Empty', { teamId });
    } else {
      track('Team.Roster.Fetch.Success', { teamId, count: players.length });
    }

    return {
      players,
      coach,
      ...(readModel?.data_completeness ? { dataCompleteness: readModel.data_completeness } : {}),
    };
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      return EMPTY_ROSTER;
    }

    logger.error('team.roster', 'getRoster:error:exception', {
      msg: (err as Error)?.message,
    });
    track('Team.Roster.Fetch.Error', { reason: 'exception' });
    return EMPTY_ROSTER;
  }
}
