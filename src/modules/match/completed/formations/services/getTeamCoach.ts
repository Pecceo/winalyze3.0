// File: src/modules/match/completed/formations/services/getTeamCoach.ts
// Descrizione: Service per ottenere l'allenatore corrente della squadra.
// Responsabilità: Query su team_coaches, risoluzione display_name e logging.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

const SCOPE = 'Match.Completed.Formations.Coach';

type CoachRow = {
  coach?: {
    id: string | number;
    display_name?: string | null;
    name?: string | null;
    common_name?: string | null;
    firstname?: string | null;
    lastname?: string | null;
  } | null;
};

function resolveCoachName(coach: NonNullable<CoachRow['coach']>): string {
  const candidates = [
    coach.display_name,
    coach.common_name,
    coach.name,
    [coach.firstname, coach.lastname].filter(Boolean).join(' ').trim(),
  ];
  for (const value of candidates) {
    const v = (value ?? '').toString().trim();
    if (v) return v;
  }
  return '';
}

export async function getTeamCoach(
  teamId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<string | null> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE', teamId });
    return null;
  }

  const teamIdNum = Number(teamId);
  if (!Number.isFinite(teamIdNum)) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'INVALID_TEAM_ID', teamId });
    return null;
  }

  try {
    let query = supabase
      .from('team_coaches')
      .select(
        `
          coach:coaches!team_coaches_coach_id_fkey(
            id,
            display_name,
            name,
            common_name,
            firstname,
            lastname
          )
        `,
      )
      .eq('team_id', teamIdNum)
      .order('active', { ascending: false })
      .order('start', { ascending: false })
      .limit(1);

    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as CoachRow[];
    const coach = rows[0]?.coach ?? null;
    if (!coach) return null;

    const displayName = resolveCoachName(coach);
    return displayName || null;
  } catch (e) {
    logger.error(`${SCOPE}.Fetch.Error`, { msg: String(e), teamId: teamIdNum });
    return null;
  }
}
