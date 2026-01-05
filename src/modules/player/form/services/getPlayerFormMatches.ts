// File: src/modules/player/form/services/getPlayerFormMatches.ts
// Descrizione: Recupera e valida la lista delle partite recenti per il form del giocatore.
// Responsabilità: Query a Supabase, validazione Zod e normalizzazione in TMatchItem[]; logging di esiti.
// Utilizzo: Chiamato dagli hook/screen del modulo Player/Form per popolare la lista dei match.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { MatchItem, type TMatchItem } from './schemas';

const SCOPE = 'Player.Form.Matches';

type QueryLike = {
  // API reale Supabase (stub minimo per evitare any)
  eq: (column: string, value: unknown) => QueryLike;
  select: (columns: string) => QueryLike;
  order: (column: string, opts: { ascending: boolean }) => QueryLike;
  execute?: () => Promise<{ data: unknown; error: unknown }>;
};

async function runQuery(q: unknown): Promise<{ data: unknown; error: unknown }> {
  const maybe = q as { execute?: () => Promise<{ data: unknown; error: unknown }> };
  if (typeof maybe.execute === 'function') return maybe.execute();
  // Fallback: alcuni builder Supabase sono thenable (Promise-like)
  return (q as Promise<{ data: unknown; error: unknown }>);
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

interface GetPlayerFormMatchesParams {
  playerId: string | number;
  teamId?: string | number | null;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}

export async function getPlayerFormMatches({
  playerId,
  teamId = null,
  signal,
  client,
}: GetPlayerFormMatchesParams): Promise<TMatchItem[]> {
  try {
    // Se non abbiamo un playerId valido → nessuna chiamata (caso normale in fase di loading)
    if (playerId === null || playerId === undefined || playerId === '') {
      logger.info(`${SCOPE}: skipped - missing playerId`);
      return [];
    }

    const supabase = getClientOrThrow(client);

    const fromUntyped = (table: string): unknown =>
      (supabase as unknown as { from: (t: string) => unknown }).from(table);

    const playerIdNum = Number(playerId);
    if (!Number.isFinite(playerIdNum)) {
      return [];
    }

    // Riduzione payload: tentiamo di selezionare solo le colonne necessarie al nostro schema.
    // Nota: molte viste Supabase possono già restituire oggetti annidati (opponent, sidelined);
    // se la select esplicita fallisse, effettuiamo un fallback a `*` mantenendo robustezza.
    // NB: i typings locali del builder Supabase in questo repo sono incompleti (mancano eq/filter).
    // Usando uno stub minimale evitiamo `any` e manteniamo l'API reale.
  const base = (fromUntyped('player_form_matches') as QueryLike).eq('player_id', playerIdNum);
    let query = base
      .select('id,date,opponent,rating,isHomeTeam,sidelined')
      .order('date', { ascending: false });

    if (teamId !== null && teamId !== undefined && teamId !== '') {
      const teamIdNum = Number(teamId);
      if (!Number.isFinite(teamIdNum)) {
        return [];
      }
      query = (query as unknown as QueryLike).eq('team_id', teamIdNum);
    }

    // Se il chiamante ha annullato, interrompiamo presto
    if (signal?.aborted) {
      logger.info(`${SCOPE}: aborted`, { playerId: String(playerId), teamId });
      return [];
    }

  let { data, error } = await runQuery(query);
    // Se la vista non supporta select esplicita (opponent/sidelined annidati), fallback a '*'
    if (error) {
      logger.warn(`${SCOPE}: select explicit failed, falling back to *`, error);
      const fallback = base.select('*').order('date', { ascending: false });
      const res = await runQuery(fallback);
      data = res.data;
      error = res.error;
    }

    if (error) {
      logger.error(`${SCOPE}: supabase error`, error);
      throw error;
    }

    const rows = (data ?? []) as unknown[];

    const parsed: TMatchItem[] = rows
      .map((row: unknown): TMatchItem | null => {
        try {
          // MatchItem contiene già opponent, rating, sidelined ecc.
          return MatchItem.parse(row);
        } catch (err) {
          logger.warn(`${SCOPE}: invalid row`, err);
          return null;
        }
      })
      .filter((item: TMatchItem | null): item is TMatchItem => item !== null);

    if (parsed.length === 0) {
      logger.info(`${SCOPE}.empty`, { playerId: String(playerId), teamId });
    } else {
      logger.info(`${SCOPE}.success`, {
        playerId: String(playerId),
        teamId,
        count: parsed.length,
      });
    }

    return parsed;
  } catch (err) {
    logger.error(`${SCOPE}.error`, err);
    // Errore reale → meglio far vedere errore tramite TanStack Query.
    // Se preferisci fallback silenzioso, puoi tornare [] qui, ma perderesti il segnale.
    throw err instanceof Error
      ? err
      : new Error('Impossibile caricare i match recenti del giocatore');
  }
}
