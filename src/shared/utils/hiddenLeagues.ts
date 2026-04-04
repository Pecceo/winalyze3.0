const HIDDEN_LEAGUE_IDS = new Set(['1371']);

export function isHiddenLeagueId(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  return HIDDEN_LEAGUE_IDS.has(String(value));
}

export function filterVisibleLeagues<T extends { id?: unknown }>(leagues: T[]): T[] {
  return leagues.filter((league) => !isHiddenLeagueId(league.id));
}
