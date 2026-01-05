// File: src/modules/homepage/duels/services/teams.ts
// Descrizione: Servizi per il recupero dettagli squadra per id.
// Responsabilità: Chiamate Supabase e validazione Zod.

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

import { DUELS_SCOPE } from '../constants/scope';

import { TeamSchema, type Team } from './schemas';

// SECTION: Fetch team by id (singolo record)

const SCOPE = DUELS_SCOPE;

export async function fetchTeamById(
  id: string,
  client?: SupabaseClientType,
): Promise<Team | null> {
  const idNum = Number(id);
  if (!Number.isFinite(idNum)) return null;

  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    logger.error(SCOPE, 'fetchTeamById:missing-supabase', { id });
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('teams')
      .select('id, name, short_code, logo')
      .eq('id', idNum)
      .single();

    if (error) {
      logger.error(SCOPE, 'fetchTeamById:query-error', {
        id,
        message: error.message,
      });
      return null;
    }

    if (!data) return null;

    return TeamSchema.parse({
      id: String(data.id),
      name: String(data.name ?? ''),
      shortCode: (data as { short_code?: string | null }).short_code ?? null,
      logo: (data as { logo?: string | null }).logo ?? null,
    });
  } catch (err) {
    logger.error(SCOPE, 'fetchTeamById:exception', {
      id,
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}
