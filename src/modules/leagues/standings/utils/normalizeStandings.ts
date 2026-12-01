import type { Standing } from '../services/schemas';

export function normalizeDefaultStandings(items: Standing[]): Standing[] {
  return [...items].sort((a, b) => {
    if (a.position === null && b.position !== null) return 1;
    if (a.position !== null && b.position === null) return -1;
    if (a.position !== null && b.position !== null && a.position !== b.position) {
      return a.position - b.position;
    }
    return a.team_id.localeCompare(b.team_id);
  });
}
