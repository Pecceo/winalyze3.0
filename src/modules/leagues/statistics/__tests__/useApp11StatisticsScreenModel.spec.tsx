import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { track } from '@/core/analytics';

import { useApp11StatisticsScreenModel } from '../screens/useApp11StatisticsScreenModel';
import { fetchApp11SnapshotLocator } from '../services/app11SnapshotLocatorAdapter';
import { fetchApp11TeamGoalMatches } from '../services/app11TeamGoalMatchesAdapter';
import { fetchApp11TeamGoals } from '../services/app11TeamGoalsAdapter';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../services/app11SnapshotLocatorAdapter', () => ({
  fetchApp11SnapshotLocator: jest.fn(),
}));
jest.mock('../services/app11TeamGoalMatchesAdapter', () => ({
  fetchApp11TeamGoalMatches: jest.fn(),
}));
jest.mock('../services/app11TeamGoalsAdapter', () => ({ fetchApp11TeamGoals: jest.fn() }));

const locator = fetchApp11SnapshotLocator as jest.Mock;
const teamGoals = fetchApp11TeamGoals as jest.Mock;
const goalMatches = fetchApp11TeamGoalMatches as jest.Mock;

function descriptor(id = 'snapshot-a', generation = 1) {
  return {
    id,
    scope: { leagueId: '384', seasonId: '2026' },
    generation,
    contractVersions: {
      metric: 'goals-v1',
      samplePolicy: 'team-goals-per-match-min3-pct20-v1',
      eligibilityPolicy: 'team-goals-ft-complete-v1',
    },
    metricAvailability: {
      team_goals_for: { status: 'ready', certification: 'certified', reason: null },
      team_goals_against: { status: 'ready', certification: 'certified', reason: null },
      player_goals: {
        status: 'uncertified',
        certification: 'uncertified',
        reason: 'provider_unverified',
      },
    },
  };
}

function ranking(snapshotId: string) {
  const row = {
    id: '18',
    label: 'Inter',
    imageUri: 'https://example.test/inter.png',
    value: 80,
    rank: 1,
    sampleClass: 'classified' as const,
    sampleLabel: '38 partite osservate',
    evidence: {
      numerator: 80,
      denominator: null,
      sampleCount: 38,
      expectedSampleCount: 38,
      coverageStatus: 'complete' as const,
      reason: null,
    },
  };
  return {
    status: 'available',
    availability: 'ready',
    comparable: true,
    availabilityReason: null,
    snapshotId,
    metricId: 'team_goals_for',
    samplePolicyVersion: 'team-goals-per-match-min3-pct20-v1',
    schedule: { verified: true, completedEligibleFixtures: 38, scheduledEligibleFixtures: 38 },
    counts: { population: 20, classified: 20, insufficientSample: 0, unavailable: 0 },
    rows: [row],
    podium: [{ rank: 1, participants: [row] }],
  };
}

function matchPage(snapshotId: string) {
  return {
    status: 'available',
    snapshotId,
    metricId: 'team_goals_for',
    venue: 'all',
    teamId: '18',
    totalMatches: 1,
    offset: 0,
    pageSize: 10,
    hasMore: false,
    nextOffset: null,
    items: [
      {
        fixtureId: '19713516',
        matchAt: '2026-11-15T17:00:00Z',
        isHome: true,
        opponentId: '2',
        opponentName: 'Roma',
        opponentLogoUrl: null,
        homeTeamId: '18',
        homeTeamName: 'Inter',
        homeTeamLogoUrl: null,
        awayTeamId: '2',
        awayTeamName: 'Roma',
        awayTeamLogoUrl: null,
        homeGoals: 2,
        awayGoals: 0,
        teamGoalsFor: 2,
        teamGoalsAgainst: 0,
        metricValue: 2,
      },
    ],
  };
}

describe('useApp11StatisticsScreenModel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    locator.mockResolvedValue({ status: 'available', snapshot: descriptor() });
    teamGoals.mockImplementation(async (current: { id: string }) => ranking(current.id));
    goalMatches.mockImplementation(async (current: { id: string }) => matchPage(current.id));
  });

  it('loads one coherent team ranking, applies venue changes, and opens snapshot matches', async () => {
    const { result } = renderHook(() =>
      useApp11StatisticsScreenModel({
        league: null,
        leagueId: '384',
        seasonId: 2026,
      }),
    );

    await waitFor(() => expect(result.current.catalogLoadState).toBe('ready'));
    const goalsFor = result.current.catalogMetrics.find((metric) => metric.id === 'team_goals_for');
    expect(goalsFor?.status).toBe('ready');
    act(() => result.current.onSelectMetric(goalsFor!));
    await waitFor(() => expect(result.current.leaderboardRows).toHaveLength(1));
    expect(result.current.showLeaderboard).toBe(true);
    expect(result.current.populationSummary).toContain('20');

    act(() => result.current.onVenueChange('home'));
    await waitFor(() => expect(teamGoals).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.leaderboardRows).toHaveLength(1));
    expect(teamGoals.mock.calls[1][1]).toMatchObject({ venue: 'home', metricId: 'team_goals_for' });
    expect(result.current.currentMetric?.id).toBe('team_goals_for');
    expect(result.current.showLeaderboard).toBe(true);

    act(() => result.current.onOpenDetail(result.current.leaderboardRows[0]!));
    await waitFor(() => expect(result.current.detailVisible).toBe(true));
    await waitFor(() => expect(goalMatches).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.detail?.matches).toHaveLength(1));
    expect(result.current.detail?.matches[0]).toMatchObject({
      fixtureId: '19713516',
      opponentLabel: 'Roma',
      resultLabel: '2–0',
    });
    expect(goalMatches).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'snapshot-a' }),
      expect.objectContaining({ venue: 'home' }),
    );

    act(() => result.current.onProfilePress('18'));
    expect(router.push).toHaveBeenCalledWith('/team/18');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Statistics.Navigate.Team',
      expect.objectContaining({ id: '18' }),
    );
  });

  it('announces a newer snapshot and swaps to it only after selection', async () => {
    locator
      .mockResolvedValueOnce({ status: 'available', snapshot: descriptor() })
      .mockResolvedValueOnce({ status: 'available', snapshot: descriptor('snapshot-b', 2) });
    const { result } = renderHook(() =>
      useApp11StatisticsScreenModel({
        league: null,
        leagueId: '384',
        seasonId: 2026,
      }),
    );

    await waitFor(() => expect(result.current.catalogLoadState).toBe('ready'));
    act(() =>
      result.current.onSelectMetric(
        result.current.catalogMetrics.find((metric) => metric.id === 'team_goals_for')!,
      ),
    );
    await waitFor(() => expect(result.current.leaderboardRows).toHaveLength(1));

    await act(async () => {
      await result.current.onCheckForUpdates();
    });
    expect(result.current.updateAvailable).toMatchObject({ id: 'snapshot-b', generation: 2 });
    expect(teamGoals).toHaveBeenCalledTimes(1);

    act(() => result.current.onApplyAvailableUpdate());
    await waitFor(() => expect(result.current.updateAvailable).toBeNull());
    expect(teamGoals).toHaveBeenCalledTimes(2);
    expect(teamGoals.mock.calls[1][0]).toMatchObject({ id: 'snapshot-b' });
  });

  it.each([
    { change: 'league', leagueId: '385', seasonId: 2026 },
    { change: 'season', leagueId: '384', seasonId: 2027 },
  ])(
    'hides old-scope detail and ignores a late page after changing $change',
    async ({ leagueId, seasonId }) => {
      let resolveDetail: ((value: ReturnType<typeof matchPage>) => void) | null = null;
      goalMatches.mockImplementationOnce(
        () =>
          new Promise<ReturnType<typeof matchPage>>((resolve) => {
            resolveDetail = resolve;
          }),
      );
      const { result, rerender } = renderHook(
        ({
          leagueId: currentLeagueId,
          seasonId: currentSeasonId,
        }: {
          leagueId: string;
          seasonId: number;
        }) =>
          useApp11StatisticsScreenModel({
            league: null,
            leagueId: currentLeagueId,
            seasonId: currentSeasonId,
          }),
        { initialProps: { leagueId: '384', seasonId: 2026 } },
      );

      await waitFor(() => expect(result.current.catalogLoadState).toBe('ready'));
      act(() =>
        result.current.onSelectMetric(
          result.current.catalogMetrics.find((metric) => metric.id === 'team_goals_for')!,
        ),
      );
      await waitFor(() => expect(result.current.leaderboardRows).toHaveLength(1));
      act(() => result.current.onOpenDetail(result.current.leaderboardRows[0]!));
      await waitFor(() => expect(goalMatches).toHaveBeenCalledTimes(1));
      expect(result.current.detailVisible).toBe(true);

      locator.mockImplementationOnce(() => new Promise(() => {}));
      rerender({ leagueId, seasonId });
      expect(result.current.detailVisible).toBe(false);
      expect(result.current.detail).toBeNull();
      expect(result.current.leaderboardRows).toEqual([]);
      expect(result.current.leaderboardPodium).toEqual([]);
      expect(result.current.coverageLabel).toBeNull();
      expect(result.current.populationSummary).toBeNull();

      await act(async () => {
        resolveDetail?.(matchPage('snapshot-a'));
      });
      expect(result.current.detailVisible).toBe(false);
      expect(result.current.detail).toBeNull();
      expect(result.current.leaderboardRows).toEqual([]);
    },
  );
});
