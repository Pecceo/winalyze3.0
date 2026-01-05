// File: src/modules/leagues/quotes/utils/analyticsPrivacy.ts
// Descrizione: Helper per anonimizzare identificativi prima di inviarli ad analytics/log.
// Responsabilità: Fornire funzioni riutilizzabili per mascherare ID e costruire payload sicuri.
// Utilizzo: import { buildAnalyticsRefs } from '../utils/analyticsPrivacy'.

const HASH_PREFIX = 'anon' as const;

function stableHash(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

export function anonymizeIdentifier(id?: string | null, prefix = 'id'): string | undefined {
  if (!id) return undefined;
  const hashed = stableHash(id);
  return `${HASH_PREFIX}_${prefix}_${hashed}`;
}

type AnalyticsIdInput = {
  leagueId?: string | null;
  matchId?: string | null;
  teamId?: string | null;
  playerId?: string | null;
};

export function buildAnalyticsRefs(ids: AnalyticsIdInput) {
  return {
    ...(ids.leagueId ? { leagueRef: anonymizeIdentifier(ids.leagueId, 'league') } : {}),
    ...(ids.matchId ? { matchRef: anonymizeIdentifier(ids.matchId, 'match') } : {}),
    ...(ids.teamId ? { teamRef: anonymizeIdentifier(ids.teamId, 'team') } : {}),
    ...(ids.playerId ? { playerRef: anonymizeIdentifier(ids.playerId, 'player') } : {}),
  };
}
