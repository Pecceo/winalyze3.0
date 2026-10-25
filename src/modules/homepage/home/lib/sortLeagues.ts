import type { League } from '../types';

export const FEATURED_LEAGUE_IDS = ['8', '564', '384', '82', '301', '72', '462'] as const;

const featuredRank = new Map<string, number>(FEATURED_LEAGUE_IDS.map((id, index) => [id, index]));

export function sortHomeLeagues(leagues: readonly League[]): League[] {
  return [...leagues].sort((left, right) => {
    const leftId = String(left.id);
    const rightId = String(right.id);
    const leftRank = featuredRank.get(leftId);
    const rightRank = featuredRank.get(rightId);

    if (leftRank !== undefined || rightRank !== undefined) {
      if (leftRank === undefined) return 1;
      if (rightRank === undefined) return -1;
      return leftRank - rightRank;
    }

    const leftName = (left.name ?? '').trim();
    const rightName = (right.name ?? '').trim();
    const byName = leftName.localeCompare(rightName, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
    if (byName !== 0) return byName;

    return leftId.localeCompare(rightId, undefined, { numeric: true });
  });
}
