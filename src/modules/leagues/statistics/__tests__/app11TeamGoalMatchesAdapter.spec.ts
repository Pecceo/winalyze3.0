import type { App11SnapshotDescriptor } from '../services/app11SnapshotResolver';
import {
  fetchApp11TeamGoalMatches,
  type App11TeamGoalMatchRpc,
} from '../services/app11TeamGoalMatchesAdapter';

const snapshotId = 'c330d1f6-d038-4fc6-9f31-1cc6e8d9f9e3';

function snapshot(): App11SnapshotDescriptor {
  return {
    id: snapshotId,
    scope: { leagueId: '384', seasonId: '27895' },
    generation: 1,
    contractVersions: {
      metric: 'goals-v1',
      samplePolicy: 'team-goals-per-match-min3-pct20-v1',
      eligibilityPolicy: 'team-goals-ft-complete-v1',
    },
    metricAvailability: {
      team_goals_for: { status: 'ready', certification: 'certified', reason: null },
      team_goals_against: {
        status: 'uncertified',
        certification: 'uncertified',
        reason: 'not_certified',
      },
      player_goals: {
        status: 'uncertified',
        certification: 'uncertified',
        reason: 'provider_unverified',
      },
    },
  };
}

function match(overrides: Record<string, unknown> = {}) {
  return {
    fixture_id: 19713516,
    match_at: '2026-11-15T17:00:00Z',
    is_home: true,
    opponent_id: 2,
    opponent_name: 'Roma',
    opponent_logo_url: null,
    home_team_id: 1,
    home_team_name: 'Inter',
    home_team_logo_url: 'https://example.test/inter.png',
    away_team_id: 2,
    away_team_name: 'Roma',
    away_team_logo_url: null,
    home_goals: 2,
    away_goals: 0,
    team_goals_for: 2,
    team_goals_against: 0,
    metric_value: 2,
    ...overrides,
  };
}

function payload(items: unknown[], overrides: Record<string, unknown> = {}) {
  return {
    snapshot_id: snapshotId,
    metric_id: 'team_goals_for',
    venue: 'all',
    team_id: 1,
    total_matches: items.length,
    offset: 0,
    page_size: 10,
    has_more: false,
    next_offset: null,
    items,
    ...overrides,
  };
}

function rpcReturning(
  data: unknown,
  error: { code?: string | null } | null = null,
): App11TeamGoalMatchRpc {
  return jest.fn(async () => ({ data, error }));
}

const query = {
  metricId: 'team_goals_for',
  venue: 'all',
  teamId: '1',
  offset: 0,
  pageSize: 10,
} as const;

describe('APP-11 team-goal match detail adapter', () => {
  it('loads one page tied to the selected immutable snapshot', async () => {
    const rpc = rpcReturning(
      payload([match()], { total_matches: 12, has_more: true, next_offset: 1 }),
    );

    await expect(fetchApp11TeamGoalMatches(snapshot(), query, rpc)).resolves.toMatchObject({
      status: 'available',
      snapshotId,
      metricId: 'team_goals_for',
      teamId: '1',
      totalMatches: 12,
      hasMore: true,
      nextOffset: 1,
      items: [{ fixtureId: '19713516', opponentName: 'Roma', teamGoalsFor: 2, metricValue: 2 }],
    });
    expect(rpc).toHaveBeenCalledWith({
      p_snapshot_id: snapshotId,
      p_metric_id: 'team_goals_for',
      p_venue: 'all',
      p_team_id: 1,
      p_offset: 0,
      p_page_size: 10,
    });
  });

  it('does not request an uncertified metric', async () => {
    const rpc = rpcReturning(payload([]));
    const current = snapshot();
    current.metricAvailability.team_goals_for = {
      status: 'uncertified',
      certification: 'uncertified',
      reason: 'missing_source_proof',
    };

    await expect(fetchApp11TeamGoalMatches(current, query, rpc)).resolves.toEqual({
      status: 'unavailable',
      reason: 'missing_source_proof',
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('rejects mismatched scores, team identity, and pagination', async () => {
    await expect(
      fetchApp11TeamGoalMatches(
        snapshot(),
        query,
        rpcReturning(payload([match({ team_goals_for: 1 })])),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goal_match_row' });

    await expect(
      fetchApp11TeamGoalMatches(
        snapshot(),
        query,
        rpcReturning(payload([match()], { team_id: 2 })),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goal_matches_response' });

    await expect(
      fetchApp11TeamGoalMatches(
        snapshot(),
        query,
        rpcReturning(
          payload([match()], {
            total_matches: 12,
            has_more: true,
            next_offset: 9,
          }),
        ),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goal_matches_pagination' });
  });

  it('converts an unavailable backend contract into an explicit status', async () => {
    await expect(
      fetchApp11TeamGoalMatches(snapshot(), query, rpcReturning(null, { code: 'PGRST202' })),
    ).resolves.toEqual({ status: 'backend_unavailable', reason: 'unknown' });
  });
});
