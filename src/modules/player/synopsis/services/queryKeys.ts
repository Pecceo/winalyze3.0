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
  overview: (playerId: string) => ['player', 'synopsis', 'overview', playerId] as const,
  detailed: (playerId: string) => ['player', 'synopsis', 'detailed', playerId] as const,
  generalStats: (playerId: string) => ['player', 'synopsis', 'generalStats', playerId] as const,
  seasonStats: (playerId: string) => ['player', 'synopsis', 'seasonStats', playerId] as const,
  sidelinedCount: (playerId: string) => ['player', 'synopsis', 'sidelinedCount', playerId] as const,
  lineups: (playerId: string) => ['player', 'synopsis', 'lineups', playerId] as const,
  matchRatings: (playerId: string, fixtureIds: string[]) =>
    ['player', 'synopsis', 'matchRatings', playerId, hashIds(fixtureIds)] as const,
  superpowers: (playerId: string) => ['player', 'synopsis', 'superpowers', playerId] as const,
};
