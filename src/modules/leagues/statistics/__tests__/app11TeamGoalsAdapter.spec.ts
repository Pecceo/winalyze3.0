import type { App11SnapshotDescriptor } from '../services/app11SnapshotResolver';
import {
  fetchApp11TeamGoals,
  type App11TeamGoalsQuery,
  type App11TeamGoalsRpc,
} from '../services/app11TeamGoalsAdapter';
import { APP11_TEAM_GOAL_SAMPLE_POLICY } from '../services/app11TeamGoalSamplePolicy';

const snapshotId = 'c330d1f6-d038-4fc6-9f31-1cc6e8d9f9e3';
const scope = { leagueId: '384', seasonId: '27895' };

function snapshot(
  availability: App11SnapshotDescriptor['metricAvailability'] = {
    team_goals_for: { status: 'ready', certification: 'certified', reason: null },
    team_goals_against: { status: 'ready', certification: 'certified', reason: null },
    player_goals: {
      status: 'uncertified',
      certification: 'uncertified',
      reason: 'provider_unverified',
    },
  },
  metricContractVersion = 'goals-v1',
  samplePolicyVersion: string = APP11_TEAM_GOAL_SAMPLE_POLICY.version,
): App11SnapshotDescriptor {
  return {
    id: snapshotId,
    scope,
    generation: 1,
    contractVersions: {
      metric: metricContractVersion,
      samplePolicy: samplePolicyVersion,
      eligibilityPolicy: 'team-goals-ft-complete-v1',
    },
    metricAvailability: availability,
  };
}

function rpcItem(overrides: Record<string, unknown> = {}) {
  return {
    team_id: 1,
    team_name: 'Alpha',
    team_logo_url: null,
    total_goals_for: 10,
    total_goals_against: 8,
    expected_fixtures: 10,
    eligible_fixtures: 5,
    observed_fixtures: 5,
    required_fixtures: null,
    sample_class: 'classified',
    value: 10,
    rank: 1,
    ...overrides,
  };
}

function response(items: unknown[], overrides: Record<string, unknown> = {}) {
  return {
    snapshot_id: snapshotId,
    availability: 'ready',
    comparable: true,
    metric_id: 'team_goals_for',
    measure: 'total',
    direction: 'desc',
    venue: 'all',
    sample_policy_version: APP11_TEAM_GOAL_SAMPLE_POLICY.version,
    schedule_verified: true,
    completed_eligible_fixtures: 5,
    scheduled_eligible_fixtures: 10,
    population_count: items.length,
    visible_value_count: items.length,
    classified_count: items.length,
    insufficient_sample_count: 0,
    unavailable_count: 0,
    items,
    ...overrides,
  };
}

function rpcReturning(
  data: unknown,
  error: { code?: string | null } | null = null,
): App11TeamGoalsRpc {
  return jest.fn(async () => ({ data, error }));
}

describe('APP-11 team-goals RPC adapter', () => {
  it('does not request an uncertified metric', async () => {
    const rpc = rpcReturning(response([rpcItem()]));
    const current = snapshot({
      team_goals_for: {
        status: 'ready',
        certification: 'uncertified',
        reason: 'missing_source_proof',
      },
    });

    await expect(
      fetchApp11TeamGoals(
        current,
        {
          metricId: 'team_goals_for',
          measure: 'total',
          direction: 'desc',
          venue: 'all',
        },
        rpc,
      ),
    ).resolves.toEqual({ status: 'unavailable', reason: 'missing_source_proof' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('requests a partially available but certified metric', async () => {
    const rpc = rpcReturning(
      response([rpcItem()], {
        availability: 'partial',
        reason: 'team_goal_coverage_partial',
      }),
    );
    const current = snapshot({
      team_goals_for: {
        status: 'partial',
        certification: 'certified',
        reason: 'team_goal_coverage_partial',
      },
    });

    const result = await fetchApp11TeamGoals(
      current,
      {
        metricId: 'team_goals_for',
        measure: 'total',
        direction: 'desc',
        venue: 'all',
      },
      rpc,
    );
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(result.status).toBe('available');
    if (result.status === 'available') expect(result.availability).toBe('partial');
  });

  it('does not request unsupported metric or sample policy versions', async () => {
    const rpc = rpcReturning(response([rpcItem()]));

    await expect(
      fetchApp11TeamGoals(
        snapshot(
          {
            team_goals_for: { status: 'ready', certification: 'certified', reason: null },
          },
          'goals-v2',
        ),
        {
          metricId: 'team_goals_for',
          measure: 'total',
          direction: 'desc',
          venue: 'all',
        },
        rpc,
      ),
    ).resolves.toEqual({ status: 'error', code: 'incompatible_metric_contract_version' });

    await expect(
      fetchApp11TeamGoals(
        snapshot(undefined, 'goals-v1', 'team-v0'),
        {
          metricId: 'team_goals_for',
          measure: 'per_match',
          direction: 'desc',
          venue: 'all',
        },
        rpc,
      ),
    ).resolves.toEqual({ status: 'error', code: 'incompatible_sample_policy_version' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('uses the canonical server ranks and forms a coherent podium for totals', async () => {
    const rpc = rpcReturning(
      response([
        rpcItem({ team_id: 1, team_name: 'Alpha', total_goals_for: 10, value: 10, rank: 1 }),
        rpcItem({ team_id: 2, team_name: 'Beta', total_goals_for: 10, value: 10, rank: 1 }),
        rpcItem({ team_id: 3, team_name: 'Gamma', total_goals_for: 8, value: 8, rank: 3 }),
        rpcItem({ team_id: 4, team_name: 'Delta', total_goals_for: 7, value: 7, rank: 4 }),
      ]),
    );

    const result = await fetchApp11TeamGoals(
      snapshot(),
      {
        metricId: 'team_goals_for',
        measure: 'total',
        direction: 'desc',
        venue: 'all',
      },
      rpc,
    );

    expect(rpc).toHaveBeenCalledWith({
      p_snapshot_id: snapshotId,
      p_metric_id: 'team_goals_for',
      p_measure: 'total',
      p_direction: 'desc',
      p_venue: 'all',
    });
    expect(result.status).toBe('available');
    if (result.status !== 'available') return;
    expect(result.rows.map(({ id, rank }) => [id, rank])).toEqual([
      ['1', 1],
      ['2', 1],
      ['3', 3],
      ['4', 4],
    ]);
    expect(result.podium.map(({ rank, participants }) => [rank, participants.length])).toEqual([
      [1, 2],
      [3, 1],
    ]);
    expect(result.counts).toEqual({
      population: 4,
      classified: 4,
      insufficientSample: 0,
      unavailable: 0,
    });
    expect(result.rows[0]?.evidence).toMatchObject({
      numerator: 10,
      sampleCount: 5,
      expectedSampleCount: 5,
      coverageStatus: 'complete',
    });
  });

  it('keeps teams below the policy threshold out of rank and reports the full exclusion count', async () => {
    const query: App11TeamGoalsQuery = {
      metricId: 'team_goals_against',
      measure: 'per_match',
      direction: 'asc',
      venue: 'home',
    };
    const rpc = rpcReturning(
      response(
        [
          rpcItem({
            team_id: 1,
            team_name: 'Alpha',
            total_goals_against: 8,
            expected_fixtures: 10,
            eligible_fixtures: 4,
            observed_fixtures: 4,
            required_fixtures: 3,
            value: 2,
            rank: 1,
          }),
          rpcItem({
            team_id: 2,
            team_name: 'Beta',
            total_goals_against: 6,
            expected_fixtures: 10,
            eligible_fixtures: 3,
            observed_fixtures: 3,
            required_fixtures: 3,
            value: 2,
            rank: 1,
          }),
        ],
        {
          availability: 'partial',
          metric_id: 'team_goals_against',
          measure: 'per_match',
          direction: 'asc',
          venue: 'home',
          completed_eligible_fixtures: 50,
          scheduled_eligible_fixtures: 100,
          population_count: 4,
          classified_count: 2,
          insufficient_sample_count: 1,
          unavailable_count: 1,
        },
      ),
    );

    const result = await fetchApp11TeamGoals(snapshot(), query, rpc);
    expect(result.status).toBe('available');
    if (result.status !== 'available') return;
    expect(result.availability).toBe('partial');
    expect(result.rows.map(({ id, value, rank }) => [id, value, rank])).toEqual([
      ['1', 2, 1],
      ['2', 2, 1],
    ]);
    expect(result.counts).toEqual({
      population: 4,
      classified: 2,
      insufficientSample: 1,
      unavailable: 1,
    });
    expect(result.schedule).toEqual({
      verified: true,
      completedEligibleFixtures: 50,
      scheduledEligibleFixtures: 100,
    });
    expect(result.rows[0]?.evidence).toMatchObject({
      numerator: 8,
      denominator: 4,
      sampleCount: 4,
    });
  });

  it('preserves partial totals without ranking or podium when coverage is not comparable', async () => {
    const rpc = rpcReturning(
      response(
        [
          rpcItem({
            team_id: 1,
            total_goals_for: 36,
            expected_fixtures: 4,
            eligible_fixtures: 4,
            observed_fixtures: 3,
            value: 36,
            rank: null,
            sample_class: 'provisional',
          }),
          rpcItem({
            team_id: 2,
            total_goals_for: 31,
            expected_fixtures: 4,
            eligible_fixtures: 4,
            observed_fixtures: 4,
            value: 31,
            rank: null,
            sample_class: 'provisional',
          }),
        ],
        {
          availability: 'partial',
          comparable: false,
          reason: 'team_goal_coverage_incomplete',
          population_count: 2,
          classified_count: 0,
          unavailable_count: 2,
        },
      ),
    );

    const result = await fetchApp11TeamGoals(
      snapshot(),
      {
        metricId: 'team_goals_for',
        measure: 'total',
        direction: 'desc',
        venue: 'all',
      },
      rpc,
    );

    expect(result.status).toBe('available');
    if (result.status !== 'available') return;
    expect(result.comparable).toBe(false);
    expect(result.availabilityReason).toBe('team_goal_coverage_incomplete');
    expect(result.rows.map(({ value, rank }) => [value, rank])).toEqual([
      [36, null],
      [31, null],
    ]);
    expect(result.rows.every(({ sampleClass }) => sampleClass === 'provisional')).toBe(true);
    expect(result.counts).toEqual({
      population: 2,
      classified: 0,
      insufficientSample: 0,
      unavailable: 2,
    });
    expect(result.podium).toEqual([]);
  });

  it('reports an unavailable snapshot instead of inventing a schedule fallback', async () => {
    const query = {
      metricId: 'team_goals_for',
      measure: 'per_match',
      direction: 'desc',
      venue: 'all',
    } as const;
    const rpc = rpcReturning({
      snapshot_id: snapshotId,
      availability: 'unavailable',
      schedule_verified: false,
      reason: 'schedule_unverified',
      items: [],
    });
    await expect(fetchApp11TeamGoals(snapshot(), query, rpc)).resolves.toEqual({
      status: 'unavailable',
      reason: 'schedule_unverified',
    });
  });

  it('rejects snapshot, query, duplicate-team, rank, count, and row-contract mismatches', async () => {
    const query = {
      metricId: 'team_goals_for',
      measure: 'total',
      direction: 'desc',
      venue: 'all',
    } as const;
    await expect(
      fetchApp11TeamGoals(
        snapshot(),
        query,
        rpcReturning(response([rpcItem()], { snapshot_id: 'other' })),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goals_response' });

    await expect(
      fetchApp11TeamGoals(
        snapshot(),
        query,
        rpcReturning(response([rpcItem()], { venue: 'home' })),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goals_response' });

    await expect(
      fetchApp11TeamGoals(
        snapshot(),
        query,
        rpcReturning(
          response([rpcItem(), rpcItem()], {
            population_count: 2,
            classified_count: 2,
          }),
        ),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goals_row' });

    await expect(
      fetchApp11TeamGoals(snapshot(), query, rpcReturning(response([rpcItem({ rank: 4 })]))),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goals_row' });

    await expect(
      fetchApp11TeamGoals(
        snapshot(),
        query,
        rpcReturning(
          response([rpcItem()], {
            availability: 'partial',
            comparable: false,
            classified_count: 0,
            unavailable_count: 1,
          }),
        ),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goals_row' });

    await expect(
      fetchApp11TeamGoals(
        snapshot(),
        query,
        rpcReturning(response([rpcItem({ observed_fixtures: 6 })])),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goals_row' });

    await expect(
      fetchApp11TeamGoals(
        snapshot(),
        query,
        rpcReturning(response([rpcItem()], { classified_count: 0 })),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_team_goals_response' });
  });

  it('distinguishes an undeployed RPC and transport failures', async () => {
    const query = {
      metricId: 'team_goals_for',
      measure: 'total',
      direction: 'desc',
      venue: 'all',
    } as const;
    await expect(
      fetchApp11TeamGoals(snapshot(), query, rpcReturning(null, { code: 'PGRST202' })),
    ).resolves.toEqual({ status: 'backend_unavailable', reason: 'unknown' });

    const incompatiblePolicyRpc = rpcReturning(null, {
      code: 'APP11_SAMPLE_POLICY_VERSION_UNSUPPORTED',
    });
    await expect(fetchApp11TeamGoals(snapshot(), query, incompatiblePolicyRpc)).resolves.toEqual({
      status: 'error',
      code: 'incompatible_sample_policy_version',
    });

    const failingRpc: App11TeamGoalsRpc = jest.fn(async () => {
      throw new Error('network details are not surfaced');
    });
    await expect(fetchApp11TeamGoals(snapshot(), query, failingRpc)).resolves.toEqual({
      status: 'error',
      code: 'rpc_transport_error',
    });
  });
});
