// File: src/modules/match/completed/formations/services/getSubstitutionEvents.ts
// Descrizione: Service per eventi sostituzioni.
// Responsabilità: Query su events con type=18, join players, validazione Zod, logging.

import { z } from 'zod';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { SubEventRow, type TSubEventRow } from './schemas';

const ResponseSchema = z.array(SubEventRow);
const SCOPE = 'Match.Completed.Formations.Substitutions';

export async function getSubstitutionEvents(
  fixtureId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<TSubEventRow[]> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      code: 'NO_SUPABASE',
      fixtureId,
    });
    return [];
  }

  const fixtureIdNum = Number(fixtureId);
  if (!Number.isFinite(fixtureIdNum)) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      code: 'INVALID_FIXTURE_ID',
      fixtureId,
    });
    return [];
  }

  try {
    let query = supabase
      .from('events')
      .select(
        `*,
         player:players!events_player_id_fkey(id, display_name, jersey, team_id),
         related_player:players!events_related_player_id_fkey(id, display_name, jersey, team_id)`,
      )
      .eq('fixture_id', fixtureIdNum)
      .eq('type', 18);

    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query;

    if (error) throw error;

    const parsed = ResponseSchema.safeParse(data ?? []);
    if (!parsed.success) {
      logger.error(`${SCOPE}.Fetch.Error`, {
        code: 'ZOD_INVALID',
        msg: parsed.error.message,
        fixtureId: fixtureIdNum,
      });
      return [];
    }

    logger.info(parsed.data.length === 0 ? `${SCOPE}.Fetch.Empty` : `${SCOPE}.Fetch.Success`, {
      count: parsed.data.length,
      fixtureId: fixtureIdNum,
    });

    return parsed.data;
  } catch (e) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      msg: String(e),
      fixtureId: fixtureIdNum,
    });
    return [];
  }
}
