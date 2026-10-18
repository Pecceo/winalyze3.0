import { prefetchTeamOverview } from '@/modules/team/overview/services/prefetch';
import { queryKeys } from '@/modules/team/overview/services/queryKeys';

jest.mock('../../services/getTeamOverview', () => ({
  getTeamOverview: jest.fn(async () => ({
    recentMatches: [],
    performanceHighlights: [],
    leaders: [],
    insights: [],
    usedSeasonFallback: false,
  })),
}));

jest.mock('../../services/getNextMatch', () => ({
  getNextMatch: jest.fn(async () => null),
}));

const getTeamOverviewMock = jest.requireMock('../../services/getTeamOverview')
  .getTeamOverview as jest.Mock;
const getNextMatchMock = jest.requireMock('../../services/getNextMatch').getNextMatch as jest.Mock;

describe('prefetchTeamOverview', () => {
  it('prefetches data and respects cooldown unless forced', async () => {
    const prefetchQuery = jest.fn(async ({ queryFn }) => queryFn());
    const client = { prefetchQuery };
    const nowSpy = jest.spyOn(Date, 'now');

    nowSpy.mockReturnValue(1_000);

    await prefetchTeamOverview(client, {
      teamId: '10',
      teamName: 'Team X',
      matchesLimit: 5,
      cooldownMs: 1_000,
    });

    expect(prefetchQuery).toHaveBeenCalledTimes(2);
    const queryKeysUsed = prefetchQuery.mock.calls.map((call) => call[0].queryKey);
    expect(queryKeysUsed).toContainEqual(queryKeys.overview('10', 'all:none', 5));
    expect(queryKeysUsed).toContainEqual(queryKeys.nextMatch('10', 'all:none'));
    expect(getTeamOverviewMock).toHaveBeenCalledWith({
      teamId: '10',
      teamName: 'Team X',
      competitionScope: undefined,
      recentMatchLimit: 5,
    });
    expect(getNextMatchMock).toHaveBeenCalledWith('10', undefined);

    prefetchQuery.mockClear();

    nowSpy.mockReturnValue(1_500);

    await prefetchTeamOverview(client, {
      teamId: '10',
      cooldownMs: 1_000,
    });

    expect(prefetchQuery).not.toHaveBeenCalled();

    nowSpy.mockReturnValue(1_500);

    await prefetchTeamOverview(client, {
      teamId: '10',
      cooldownMs: 1_000,
      force: true,
    });

    expect(prefetchQuery).toHaveBeenCalledTimes(2);

    nowSpy.mockRestore();
  });
});
