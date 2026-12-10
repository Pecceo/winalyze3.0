import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

export type DirectoryStanding = {
  teamId: string;
  stageId: string | null;
  groupId: string | null;
  roundId: string | null;
  groupName: string | null;
  position: number | null;
  points: number | null;
  form: string | null;
};

export function validScopeId(value: string | number | null | undefined): boolean {
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  if (String(value).trim() === '') return false;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0;
}

const id = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : null;
const numeric = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

export function normalizeDirectoryStanding(row: Record<string, unknown>): DirectoryStanding | null {
  if (!validScopeId(row.team_id as string | number | null)) return null;
  if (
    ['stage_id', 'group_id', 'round_id'].some(
      (key) => row[key] !== null && !validScopeId(row[key] as string | number | null | undefined),
    )
  )
    return null;
  const position = numeric(row.position);
  return {
    teamId: String(row.team_id),
    stageId: id(row.stage_id),
    groupId: id(row.group_id),
    roundId: id(row.round_id),
    groupName:
      typeof row.group_name === 'string' && row.group_name.trim() ? row.group_name.trim() : null,
    position: position !== null && Number.isInteger(position) && position > 0 ? position : null,
    points: numeric(row.points),
    form: typeof row.form === 'string' ? row.form : null,
  };
}

// Only identical rows can be deduplicated. Different contexts are never selected by order.
export function resolveDirectoryStandings(rows: DirectoryStanding[]) {
  const grouped = new Map<string, DirectoryStanding[]>();
  const groupLabels = new Map<string, Set<string | null>>();
  for (const row of rows) {
    grouped.set(row.teamId, [...(grouped.get(row.teamId) ?? []), row]);
    if (row.groupId !== null) {
      const key = JSON.stringify([row.stageId, row.groupId]);
      const labels = groupLabels.get(key) ?? new Set<string | null>();
      labels.add(row.groupName);
      groupLabels.set(key, labels);
    }
  }
  const resolved = new Map<string, DirectoryStanding>();
  const ambiguous = new Set<string>();
  for (const [teamId, candidates] of grouped) {
    const first = candidates[0]!;
    if (
      candidates.some(
        (candidate) =>
          (candidate.groupId === null && candidate.groupName !== null) ||
          (candidate.groupId !== null &&
            (!candidate.groupName ||
              (groupLabels.get(JSON.stringify([candidate.stageId, candidate.groupId]))?.size ?? 0) >
                1)),
      )
    ) {
      ambiguous.add(teamId);
      continue;
    }
    if (candidates.every((candidate) => JSON.stringify(candidate) === JSON.stringify(first))) {
      resolved.set(teamId, first);
    } else if (
      first.stageId !== null &&
      candidates.every(
        (candidate) =>
          candidate.stageId === first.stageId &&
          candidate.groupId === first.groupId &&
          candidate.roundId === first.roundId &&
          candidate.groupName === first.groupName,
      )
    ) {
      const same = <K extends 'position' | 'points' | 'form'>(key: K) =>
        candidates.every((candidate) => candidate[key] === first[key]) ? first[key] : null;
      resolved.set(teamId, {
        ...first,
        position: same('position'),
        points: same('points'),
        form: same('form'),
      });
      ambiguous.add(teamId);
    } else {
      ambiguous.add(teamId);
    }
  }
  return { resolved, ambiguous };
}

export async function fetchDirectoryStandings(
  leagueId: string,
  seasonId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<DirectoryStanding[]> {
  if (!validScopeId(leagueId) || !validScopeId(seasonId))
    throw new Error('Invalid league or season');
  const supabase = client ?? getSupabaseClient();
  if (!supabase) throw new Error('Supabase client unavailable');
  const result: DirectoryStanding[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    let query = supabase
      .from('standings')
      .select('id,team_id,stage_id,group_id,round_id,group_name,position,points,form')
      .eq('league_id', Number(leagueId))
      .eq('season_id', Number(seasonId))
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw new Error('Unable to load standings');
    const page = data ?? [];
    for (const value of page) {
      const normalized = normalizeDirectoryStanding(value as Record<string, unknown>);
      if (!normalized) throw new Error('Invalid standings data');
      result.push(normalized);
    }
    if (page.length < pageSize) break;
  }
  return result;
}
