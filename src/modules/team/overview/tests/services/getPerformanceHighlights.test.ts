import { getTeamStatsByLeague } from '@/modules/leagues/performance/services/queries';
import type { TeamStats } from '@/modules/leagues/performance/services/schemas';
import { getPerformanceHighlights } from '@/modules/team/overview/services/getPerformanceHighlights';

jest.mock('@/modules/leagues/performance/services/queries', () => ({
  getTeamStatsByLeague: jest.fn(),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

jest.mock('@/modules/team/overview/i18n/register', () => ({
  to: (_key: string, fallback?: string) => fallback ?? _key,
}));

const mockGetTeamStatsByLeague = getTeamStatsByLeague as jest.Mock;

describe('getPerformanceHighlights', () => {
  beforeEach(() => {
    mockGetTeamStatsByLeague.mockReset();
  });

  it('returns [] when inputs are missing', async () => {
    await expect(getPerformanceHighlights('', '1')).resolves.toEqual([]);
    await expect(getPerformanceHighlights('1', null)).resolves.toEqual([]);
    expect(mockGetTeamStatsByLeague).not.toHaveBeenCalled();
  });

  it('builds highlights for top and bottom positions', async () => {
    const stats = [
      { team_id: 1, avg_shots_for: 100, avg_shots_against: 1 },
      { team_id: 2, avg_shots_for: 90, avg_shots_against: 10 },
      { team_id: 3, avg_shots_for: 80, avg_shots_against: 11 },
      { team_id: 4, avg_shots_for: 70, avg_shots_against: 12 },
      { team_id: 5, avg_shots_for: 60, avg_shots_against: 13 },
      { team_id: 6, avg_shots_for: 50, avg_shots_against: 14 },
    ] as TeamStats[];

    mockGetTeamStatsByLeague.mockResolvedValue(stats);

    const highlights = await getPerformanceHighlights('1', '99');

    expect(highlights.some((h) => h.key === 'avg_shots_for' && h.direction === 'top')).toBe(true);
    expect(highlights.some((h) => h.key === 'avg_shots_against' && h.direction === 'bottom')).toBe(
      true,
    );
  });

  it('skips highlights when values are all equal', async () => {
    const stats = [
      { team_id: 1, avg_shots_for: 5 },
      { team_id: 2, avg_shots_for: 5 },
    ] as TeamStats[];

    mockGetTeamStatsByLeague.mockResolvedValue(stats);

    const highlights = await getPerformanceHighlights('1', '99');

    expect(highlights).toEqual([]);
  });

  it('returns [] on errors', async () => {
    mockGetTeamStatsByLeague.mockRejectedValue(new Error('fail'));

    await expect(getPerformanceHighlights('1', '99')).resolves.toEqual([]);
  });
});
