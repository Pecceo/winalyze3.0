// File: src/modules/team/roster/services/getRoster.ts
// Descrizione: Service per ottenere roster (giocatori + allenatore) da Supabase.
// Responsabilità: Eseguire la query, validare con Zod e restituire fallback vuoto in caso di errore.
// Utilizzo: usato da useRoster e direttamente in test.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { Role, RosterData } from '../types';

import { CoachSchema, RosterResponseSchema, type Coach } from './schemas';

type SupabaseQuery = {
  order: (col: string, opts: { ascending: boolean }) => SupabaseQuery;
  limit: (count: number) => Promise<{
    data: unknown;
    error: { code?: string; message: string } | null;
  }>;
};

type SupabaseClient = {
  from: (table: string) => {
    select: (sel: string) => {
      eq: (col: string, val: string | number) => SupabaseQuery;
    };
  };
};

type SupabasePlayerRow = {
  id: string | number;
  display_name: string;
  image_path?: string | null;
  jersey?: number | null;
  captain?: boolean | null;
  country?: { name?: string | null; flag_image?: string | null } | null;
  position?: { name?: string | null } | null;
};

type SupabaseCoachRow = {
  coach?: {
    id: string | number;
    display_name?: string | null;
    name?: string | null;
    common_name?: string | null;
    firstname?: string | null;
    lastname?: string | null;
    image_path?: string | null;
    country?: { name?: string | null; flag_image?: string | null } | null;
  } | null;
};

export async function getRoster(
  teamId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<RosterData> {
  try {
    // Abort precoce se già cancellato
    if (signal?.aborted) {
      logger.warn('team.roster', 'getRoster:aborted:pre');
      return { players: [], coach: null };
    }
    const numericTeamId = Number(teamId);
    if (!Number.isFinite(numericTeamId)) {
      logger.error('team.roster', 'getRoster:error:invalid-team-id', { teamId });
      return { players: [], coach: null };
    }
    const supabaseClient = (client ?? getSupabaseClient()) as SupabaseClient | null;
    if (!supabaseClient) {
      logger.error('team.roster', 'getRoster:error:missing-supabase');
      track('Team.Roster.Fetch.Error', { reason: 'missing-supabase' });
      return { players: [], coach: null };
    }

    const primaryQuery = await supabaseClient
      .from('players')
      .select(
        `
          id, display_name, image_path, jersey, captain,
          country:countries(name, flag_image),
          position:type!players_position_id_fkey(name)
        `,
      )
      .eq('team_id', numericTeamId)
      .order('position_id', { ascending: true })
      .limit(100);

    let data = primaryQuery.data;
    let error = primaryQuery.error;

    if (error?.code === '57014') {
      logger.warn('team.roster', 'getRoster:query:timeout', {
        code: error.code,
        msg: error.message,
      });
      const fallbackQuery = await supabaseClient
        .from('players')
        .select(
          `
            id, display_name, image_path, jersey, captain,
            position:type!players_position_id_fkey(name)
          `,
        )
        .eq('team_id', numericTeamId)
        .limit(60);

      data = fallbackQuery.data;
      error = fallbackQuery.error;
    }

    if (error) {
      logger.error('team.roster', 'getRoster:error:query', {
        code: error.code,
        msg: error.message,
      });
      track('Team.Roster.Fetch.Error', { code: error.code });
      return { players: [], coach: null };
    }

    // Evita inferenze errate (array) sui join: tipizza esplicitamente le righe
    const rows = (data ?? []) as unknown as SupabasePlayerRow[];

    // Normalizza eventuali codici ruolo provenienti dal DB (es. 'F', 'D', 'M', 'GK')
    const normalizeRole = (value: string | null | undefined): Role | null => {
      const v = (value ?? '').toString().trim().toUpperCase();
      switch (v) {
        case 'GK':
        case 'GOALKEEPER':
          return 'Goalkeeper';
        case 'D':
        case 'DEF':
        case 'DEFENDER':
          return 'Defender';
        case 'M':
        case 'MID':
        case 'MIDFIELDER':
          return 'Midfielder';
        case 'F':
        case 'ATT':
        case 'ATTACKER':
          return 'Attacker';
        default:
          return null;
      }
    };

    const parsed = RosterResponseSchema.safeParse(
      rows.map((p) => ({
        id: p.id,
        display_name: p.display_name,
        image_path: p.image_path ?? null,
        jersey: p.jersey ?? null,
        captain: p.captain ?? null,
        role: normalizeRole(p.position?.name),
        country: p.country ?? null,
      })),
    );

    if (!parsed.success) {
      logger.error('team.roster', 'getRoster:error:validation', {
        issues: parsed.error.issues,
      });
      track('Team.Roster.Fetch.Error', { reason: 'validation' });
      return { players: [], coach: null };
    }

    const players = parsed.data;
    if (players.length === 0) {
      track('Team.Roster.Fetch.Empty', { teamId });
    } else {
      track('Team.Roster.Fetch.Success', { teamId, count: players.length });
    }

    const coach = await fetchCoach(supabaseClient, numericTeamId);
    return { players, coach };
  } catch (err) {
    logger.error('team.roster', 'getRoster:error:exception', {
      msg: (err as Error)?.message,
    });
    track('Team.Roster.Fetch.Error', { reason: 'exception' });
    return { players: [], coach: null };
  }
}

async function fetchCoach(
  supabaseClient: SupabaseClient,
  teamId: number,
): Promise<Coach | null> {
  try {
    const { data, error } = await supabaseClient
      .from('team_coaches')
      .select(
        `
          coach:coaches!team_coaches_coach_id_fkey(
            id,
            display_name,
            name,
            common_name,
            firstname,
            lastname,
            image_path,
            country:countries!coaches_country_id_fkey(name, flag_image)
          )
        `,
      )
      .eq('team_id', teamId)
      .order('active', { ascending: false })
      .order('start', { ascending: false })
      .limit(1);

    if (error) {
      logger.warn('team.roster', 'getRoster:coach:error', {
        code: error.code,
        msg: error.message,
      });
      return null;
    }

    const rows = (data ?? []) as unknown as SupabaseCoachRow[];
    const coachRow = rows[0]?.coach ?? null;
    if (!coachRow) return null;

    const displayName = resolveCoachName(coachRow);
    if (!displayName) return null;
    const parsedCoach = CoachSchema.safeParse({
      id: coachRow.id,
      display_name: displayName,
      image_path: coachRow.image_path ?? null,
      country: coachRow.country ?? null,
    });

    if (!parsedCoach.success) {
      logger.warn('team.roster', 'getRoster:coach:validation', {
        issues: parsedCoach.error.issues,
      });
      return null;
    }
    return parsedCoach.data;
  } catch (err) {
    logger.warn('team.roster', 'getRoster:coach:exception', {
      msg: (err as Error)?.message,
    });
    return null;
  }
}

function resolveCoachName(coach: NonNullable<SupabaseCoachRow['coach']>): string {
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
