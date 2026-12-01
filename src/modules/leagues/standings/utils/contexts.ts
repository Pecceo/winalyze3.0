import type { Standing, StandingContext } from '../services/schemas';

const EMPTY_ID = '∅';

export function getStandingContextKey(
  leagueId: string,
  seasonId: string | null,
  stageId: string | null,
  groupId: string | null,
): string {
  return JSON.stringify([leagueId, seasonId ?? EMPTY_ID, stageId ?? EMPTY_ID, groupId ?? EMPTY_ID]);
}

export function buildStandingContexts(rows: Standing[]): StandingContext[] {
  const contexts = new Map<string, StandingContext>();

  for (const row of rows) {
    const key = getStandingContextKey(row.league_id, row.season_id, row.stage_id, row.group_id);
    const current = contexts.get(key);
    if (current) {
      if (current.stageName !== row.stage_name || current.groupName !== row.group_name) {
        current.rows.push(row);
        current.stageName = null;
        current.groupName = null;
      } else {
        current.rows.push(row);
      }
      continue;
    }

    contexts.set(key, {
      key,
      stageId: row.stage_id,
      stageName: row.stage_name,
      groupId: row.group_id,
      groupName: row.group_name,
      rows: [row],
    });
  }

  return [...contexts.values()].sort((a, b) => {
    const stageCompare = (a.stageName ?? a.stageId ?? '').localeCompare(
      b.stageName ?? b.stageId ?? '',
      undefined,
      { sensitivity: 'base' },
    );
    if (stageCompare !== 0) return stageCompare;
    const groupCompare = (a.groupName ?? a.groupId ?? '').localeCompare(
      b.groupName ?? b.groupId ?? '',
      undefined,
      { sensitivity: 'base' },
    );
    if (groupCompare !== 0) return groupCompare;
    return a.key.localeCompare(b.key);
  });
}

export function getStageContexts(contexts: StandingContext[]): StandingContext[] {
  const seen = new Set<string>();
  return contexts.filter((context) => {
    const key = context.stageId ?? EMPTY_ID;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getGroupsForStage(
  contexts: StandingContext[],
  stageId: string | null,
): StandingContext[] {
  return contexts.filter((context) => context.stageId === stageId);
}

export function getContextLabel(
  context: StandingContext,
  fallback: (id: string) => string,
): string {
  const stage = context.stageName?.trim() || (context.stageId ? fallback(context.stageId) : null);
  const group = context.groupName?.trim() || (context.groupId ? fallback(context.groupId) : null);
  if (stage && group) return `${stage} · ${group}`;
  return stage ?? group ?? fallback(context.key);
}

export function validateProviderContext(context: StandingContext): string | null {
  if (context.rows.length === 0) return 'empty';

  const teamIds = new Set<string>();
  const providerIds = new Set<string>();
  const positions: number[] = [];

  for (const row of context.rows) {
    if (!row.team_id || !row.team?.name?.trim() || teamIds.has(row.team_id)) {
      return 'incomplete-membership';
    }
    teamIds.add(row.team_id);

    if (!row.provider_standing_id || providerIds.has(row.provider_standing_id)) {
      return 'unverified-provider-source';
    }
    providerIds.add(row.provider_standing_id);

    if (!Number.isInteger(row.position) || (row.position ?? 0) < 1) {
      return 'incomplete-positions';
    }
    positions.push(row.position as number);
  }

  positions.sort((a, b) => a - b);
  if (positions.some((position, index) => position !== index + 1)) {
    return 'incomplete-positions';
  }

  return null;
}
