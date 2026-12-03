import {
  fetchApp11PlayerGoals,
  type App11PlayerGoalsQuery,
  type App11PlayerGoalsRpc,
} from '../services/app11PlayerGoalsAdapter';
import type { App11SnapshotDescriptor } from '../services/app11SnapshotResolver';

const snapshotId = 'c330d1f6-d038-4fc6-9f31-1cc6e8d9f9e3';

function snapshot(
  playerGoals: App11SnapshotDescriptor['metricAvailability']['player_goals'] = {
    status: 'ready',
    certification: 'certified',
    reason: null,
  },
): App11SnapshotDescriptor {
  return {
    id: snapshotId,
    scope: { leagueId: '384', seasonId: '27895' },
    generation: 1,
    contractVersions: {
      metric: 'goals-v1',
      samplePolicy: 'player-goals-policy-v1',
      eligibilityPolicy: 'team-goals-ft-complete-v1',
    },
    metricAvailability: {
      team_goals_for: { status: 'uncertified', certification: 'uncertified', reason: null },
      team_goals_against: { status: 'uncertified', certification: 'uncertified', reason: null },
      player_goals: playerGoals,
    },
  };
}

function row(overrides: Record<string, unknown> = {}) {
  const totalGoals = overrides.total_goals ?? 12;
  const observedGoalMatches = overrides.observed_goal_matches ?? 8;
  const eligibleAppearances = overrides.eligible_appearances ?? 8;
  return {
    player_id: 7,
    player_name: 'Ada Player',
    player_photo_url: 'https://example.test/ada.png',
    value: 12,
    total_goals: 12,
    observed_goal_matches: 8,
    eligible_appearances: 8,
    observed_minutes: 720,
    sample_class: 'classified',
    rank: 1,
    club_contributions: [
      {
        team_id: 14,
        team_name: 'Alpha Club',
        team_logo_url: null,
        goals: totalGoals,
        observed_goal_matches: observedGoalMatches,
        expected_goal_observations: eligibleAppearances,
        appearances: eligibleAppearances,
      },
    ],
    ...overrides,
  };
}

function response(items: unknown[], overrides: Record<string, unknown> = {}) {
  return {
    snapshot_id: snapshotId,
    availability: 'ready',
    measure: 'total',
    direction: 'desc',
    total_matching: items.length,
    classified_count: items.length,
    provisional_count: 0,
    unavailable_count: 0,
    coverage: {
      basis_known: true,
      expected_observations: 100,
      observed_observations: 100,
      missing_observations: 0,
    },
    podium_suppressed_reason: null,
    podium: [
      {
        rank: 1,
        participants: [
          {
            player_id: 7,
            player_name: 'Ada Player',
            player_photo_url: 'https://example.test/ada.png',
            value: 12,
          },
        ],
      },
    ],
    items,
    next_cursor: null,
    ...overrides,
  };
}

function rpcReturning(
  data: unknown,
  error: { code?: string | null } | null = null,
): App11PlayerGoalsRpc {
  return jest.fn(async () => ({ data, error }));
}

const baseQuery: App11PlayerGoalsQuery = {
  measure: 'total',
  direction: 'desc',
  bucket: 'classified',
  pageSize: 50,
};

describe('APP-11 player-goals RPC adapter', () => {
  it('does not request uncertified player goals', async () => {
    const rpc = rpcReturning(response([row()]));
    await expect(
      fetchApp11PlayerGoals(
        snapshot({
          status: 'ready',
          certification: 'uncertified',
          reason: 'source_not_certified',
        }),
        baseQuery,
        rpc,
      ),
    ).resolves.toEqual({ status: 'unavailable', reason: 'source_not_certified' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('consults a partially available certified metric and preserves its coverage reason', async () => {
    const rpc = rpcReturning({
      snapshot_id: snapshotId,
      availability: 'partial',
      reason: 'player_goal_coverage_partial',
      coverage: {
        basis_known: true,
        expected_observations: 100,
        observed_observations: 90,
        missing_observations: 10,
      },
      items: [],
      next_cursor: null,
    });
    const current = snapshot({
      status: 'partial',
      certification: 'certified',
      reason: 'player_goal_coverage_partial',
    });

    await expect(fetchApp11PlayerGoals(current, baseQuery, rpc)).resolves.toMatchObject({
      status: 'unavailable',
      reason: 'player_goal_coverage_partial',
      coverage: { expectedObservations: 100, observedObservations: 90, missingObservations: 10 },
    });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('sends the versioned query and maps canonical server ranking, podium, coverage, and counts', async () => {
    const rpc = rpcReturning(
      response([row({ value: 1.5 })], {
        measure: 'per_match',
        total_matching: 1,
        classified_count: 2,
        podium: [
          {
            rank: 1,
            participants: [
              {
                player_id: 7,
                player_name: 'Ada Player',
                player_photo_url: 'https://example.test/ada.png',
                value: 1.5,
              },
            ],
          },
        ],
      }),
    );

    const result = await fetchApp11PlayerGoals(
      snapshot(),
      {
        ...baseQuery,
        measure: 'per_match',
        teamId: '14',
        search: ' Ada ',
        pageSize: 25,
      },
      rpc,
    );

    expect(rpc).toHaveBeenCalledWith({
      p_snapshot_id: snapshotId,
      p_sample_policy_version: 'player-goals-policy-v1',
      p_measure: 'per_match',
      p_direction: 'desc',
      p_bucket: 'classified',
      p_team_id: 14,
      p_search: 'Ada',
      p_page_size: 25,
    });
    expect(result.status).toBe('available');
    if (result.status !== 'available') return;
    expect(result.rows.map(({ id, value, rank }) => [id, value, rank])).toEqual([['7', 1.5, 1]]);
    expect(result.podium.map(({ rank, participants }) => [rank, participants.length])).toEqual([
      [1, 1],
    ]);
    expect(result.rows[0]?.evidence).toMatchObject({
      numerator: 12,
      denominator: 8,
      sampleCount: 8,
      expectedSampleCount: 8,
      coverageStatus: 'complete',
    });
    expect(result.coverage).toEqual({
      expectedObservations: 100,
      observedObservations: 100,
      missingObservations: 0,
    });
    expect(result.counts).toEqual({
      totalMatching: 1,
      classified: 2,
      provisional: 0,
      unavailable: 0,
    });
  });

  it('supports per90 values only when the server provides a verified positive minute denominator', async () => {
    const query = { ...baseQuery, measure: 'per90' } as const;
    const valid = row({ value: 1.5, total_goals: 12, observed_minutes: 720 });
    const result = await fetchApp11PlayerGoals(
      snapshot(),
      query,
      rpcReturning(
        response([valid], {
          measure: 'per90',
          podium: [
            {
              rank: 1,
              participants: [
                {
                  player_id: 7,
                  player_name: 'Ada Player',
                  player_photo_url: 'https://example.test/ada.png',
                  value: 1.5,
                },
              ],
            },
          ],
        }),
      ),
    );
    expect(result.status).toBe('available');
    if (result.status === 'available') {
      expect(result.rows[0]?.evidence?.denominator).toBe(720);
    }

    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        query,
        rpcReturning(response([row({ value: 1, observed_minutes: 720 })], { measure: 'per90' })),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_row' });

    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        query,
        rpcReturning(
          response([row({ value: 0, total_goals: 0, observed_minutes: 0 })], { measure: 'per90' }),
        ),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_row' });
  });

  it('preserves server-global ranks when an equal-rank group crosses page boundaries', async () => {
    const podium = [
      {
        rank: 1,
        participants: [
          {
            player_id: 7,
            player_name: 'Ada Player',
            player_photo_url: 'https://example.test/ada.png',
            value: 12,
          },
          { player_id: 8, player_name: 'Bea Player', player_photo_url: null, value: 12 },
        ],
      },
    ];
    const first = await fetchApp11PlayerGoals(
      snapshot(),
      { ...baseQuery, pageSize: 1 },
      rpcReturning(
        response([row()], {
          total_matching: 3,
          classified_count: 3,
          podium,
          next_cursor: 'cursor-page-2',
        }),
      ),
    );
    const second = await fetchApp11PlayerGoals(
      snapshot(),
      {
        ...baseQuery,
        pageSize: 1,
        cursor: 'cursor-page-2',
      },
      rpcReturning(
        response(
          [
            row({
              player_id: 8,
              player_name: 'Bea Player',
              player_photo_url: null,
              value: 12,
              rank: 1,
            }),
          ],
          { total_matching: 3, classified_count: 3, podium, next_cursor: 'cursor-page-3' },
        ),
      ),
    );
    const third = await fetchApp11PlayerGoals(
      snapshot(),
      {
        ...baseQuery,
        pageSize: 1,
        cursor: 'cursor-page-3',
      },
      rpcReturning(
        response(
          [row({ player_id: 9, player_name: 'Cy Player', value: 10, total_goals: 10, rank: 3 })],
          { total_matching: 3, classified_count: 3, podium, next_cursor: null },
        ),
      ),
    );

    expect(
      [first, second, third].map((page) =>
        page.status === 'available' ? page.rows[0]?.rank : null,
      ),
    ).toEqual([1, 1, 3]);
  });

  it('retains historic club contributions so season totals do not follow the current club', async () => {
    const transferredPlayer = row({
      club_contributions: [
        {
          team_id: 14,
          team_name: 'Alpha Club',
          team_logo_url: null,
          goals: 9,
          observed_goal_matches: 4,
          expected_goal_observations: 4,
          appearances: 4,
        },
        {
          team_id: 15,
          team_name: 'Beta Club',
          team_logo_url: 'https://example.test/beta.png',
          goals: 3,
          observed_goal_matches: 4,
          expected_goal_observations: 4,
          appearances: 4,
        },
      ],
    });
    const result = await fetchApp11PlayerGoals(
      snapshot(),
      baseQuery,
      rpcReturning(response([transferredPlayer])),
    );

    expect(result.status).toBe('available');
    if (result.status !== 'available') return;
    expect(result.rows[0]?.clubContributions.map(({ teamId, goals }) => [teamId, goals])).toEqual([
      ['14', 9],
      ['15', 3],
    ]);
  });

  it('keeps provisional players outside rank and podium and forwards stable cursors', async () => {
    const query = { ...baseQuery, bucket: 'provisional', cursor: 'opaque-cursor' } as const;
    const rpc = rpcReturning(
      response([row({ player_id: 9, sample_class: 'provisional', rank: null })], {
        provisional_count: 1,
        classified_count: 3,
        total_matching: 1,
        podium: [],
        next_cursor: 'next-page',
      }),
    );
    const result = await fetchApp11PlayerGoals(snapshot(), query, rpc);

    expect(rpc).toHaveBeenCalledWith(
      expect.objectContaining({ p_bucket: 'provisional', p_cursor: 'opaque-cursor' }),
    );
    expect(result.status).toBe('available');
    if (result.status !== 'available') return;
    expect(result.rows[0]?.rank).toBeNull();
    expect(result.rows[0]?.sampleClass).toBe('provisional');
    expect(result.podium).toEqual([]);
    expect(result.nextCursor).toBe('next-page');
  });

  it('rejects role filters because the current RPC does not implement that dimension', async () => {
    const rpc = rpcReturning(response([row()]));
    await expect(
      fetchApp11PlayerGoals(snapshot(), { ...baseQuery, roleId: '24' }, rpc),
    ).resolves.toEqual({ status: 'error', code: 'role_filter_not_supported' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('reports an unavailable snapshot coverage contract without returning rows', async () => {
    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        baseQuery,
        rpcReturning({
          snapshot_id: snapshotId,
          availability: 'partial',
          reason: 'player_goal_coverage_partial',
          items: [],
          total_matching: 0,
          classified_count: 0,
          provisional_count: 0,
          podium: [],
          next_cursor: null,
          coverage: {
            basis_known: true,
            expected_observations: 100,
            observed_observations: 90,
            missing_observations: 10,
          },
        }),
      ),
    ).resolves.toMatchObject({
      status: 'unavailable',
      reason: 'player_goal_coverage_partial',
      coverage: { expectedObservations: 100, observedObservations: 90, missingObservations: 10 },
    });
  });

  it('rejects snapshot, query, row, rank, pagination, and podium mismatches', async () => {
    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        baseQuery,
        rpcReturning(response([row()], { snapshot_id: 'other' })),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_response' });

    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        baseQuery,
        rpcReturning(response([row()], { measure: 'per_match' })),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_response' });

    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        baseQuery,
        rpcReturning(
          response([row(), row({ player_id: 7, rank: 1 })], {
            total_matching: 2,
            classified_count: 2,
          }),
        ),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_row' });

    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        baseQuery,
        rpcReturning(
          response(
            [row(), row({ player_id: 8, player_name: 'Bea', value: 13, total_goals: 13, rank: 2 })],
            { total_matching: 2, classified_count: 2 },
          ),
        ),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_order' });

    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        baseQuery,
        rpcReturning(response([row()], { next_cursor: '' })),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_counts' });

    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        baseQuery,
        rpcReturning(
          response([row()], {
            podium: [{ rank: 4, participants: [] }],
          }),
        ),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_podium' });

    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        { ...baseQuery, pageSize: 1 },
        rpcReturning(
          response(
            [row(), row({ player_id: 8, player_name: 'Bea', value: 10, total_goals: 10, rank: 2 })],
            { total_matching: 2, classified_count: 2 },
          ),
        ),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_counts' });

    await expect(
      fetchApp11PlayerGoals(
        snapshot(),
        { ...baseQuery, cursor: 'same-cursor' },
        rpcReturning(
          response([row()], {
            next_cursor: 'same-cursor',
          }),
        ),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_player_goals_counts' });
  });

  it('distinguishes undeployed backend and transport errors', async () => {
    await expect(
      fetchApp11PlayerGoals(snapshot(), baseQuery, rpcReturning(null, { code: 'PGRST202' })),
    ).resolves.toEqual({ status: 'backend_unavailable', reason: 'unknown' });
    const failingRpc: App11PlayerGoalsRpc = jest.fn(async () => {
      throw new Error('transport details stay private');
    });
    await expect(fetchApp11PlayerGoals(snapshot(), baseQuery, failingRpc)).resolves.toEqual({
      status: 'error',
      code: 'rpc_transport_error',
    });
  });
});
