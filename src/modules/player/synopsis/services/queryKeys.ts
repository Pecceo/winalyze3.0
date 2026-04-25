// File: src/modules/player/synopsis/services/queryKeys.ts
// Piccolo hash non-cryptografico per chiavi corte
function hashIds(ids: string[]): string {
  let h = 0;
  for (let i = 0; i < ids.length; i += 1) {
    const s = String(ids[i] ?? '');
    for (let j = 0; j < s.length; j += 1) {
      h = (h << 5) - h + s.charCodeAt(j);
      h |= 0; // 32-bit
    }
  }
  return String(h);
}

export const queryKeys = {
  summary: (playerId: string, scopeKey: string) =>
    ['player', 'synopsis', 'summary', playerId, scopeKey] as const,
  overview: (playerId: string, scopeKey: string) =>
    ['player', 'synopsis', 'overview', playerId, scopeKey] as const,
  detailed: (playerId: string, scopeKey: string) =>
    ['player', 'synopsis', 'detailed', playerId, scopeKey] as const,
  generalStats: (playerId: string, scopeKey: string) =>
    ['player', 'synopsis', 'generalStats', playerId, scopeKey] as const,
  seasonStats: (playerId: string, scopeKey: string) =>
    ['player', 'synopsis', 'seasonStats', playerId, scopeKey] as const,
  sidelinedCount: (playerId: string, scopeKey: string) =>
    ['player', 'synopsis', 'sidelinedCount', playerId, scopeKey] as const,
  lineups: (playerId: string, scopeKey: string) =>
    ['player', 'synopsis', 'lineups', playerId, scopeKey] as const,
  matchRatings: (playerId: string, fixtureIds: string[], scopeKey: string) =>
    ['player', 'synopsis', 'matchRatings', playerId, scopeKey, hashIds(fixtureIds)] as const,
  superpowers: (playerId: string, scopeKey: string) =>
    ['player', 'synopsis', 'superpowers', playerId, scopeKey] as const,
};
