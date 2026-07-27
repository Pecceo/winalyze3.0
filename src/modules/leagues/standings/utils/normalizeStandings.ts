import type { Standing } from '../services/schemas';

const finiteNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const teamName = (standing: Standing): string => standing.team?.name ?? '';

export function normalizeDefaultStandings(items: Standing[]): Standing[] {
  const hasCompleteOfficialPositions = items.every(
    (item) => typeof item.position === 'number' && Number.isFinite(item.position),
  );

  if (hasCompleteOfficialPositions) {
    return [...items].sort(
      (a, b) =>
        finiteNumber(a.position) - finiteNumber(b.position) ||
        teamName(a).localeCompare(teamName(b)),
    );
  }

  return [...items]
    .sort(
      (a, b) =>
        finiteNumber(b.points) - finiteNumber(a.points) ||
        finiteNumber(b.goalDifference) - finiteNumber(a.goalDifference) ||
        finiteNumber(b.goals_for) - finiteNumber(a.goals_for) ||
        teamName(a).localeCompare(teamName(b)),
    )
    .map((item, index) => ({ ...item, position: index + 1 }));
}
