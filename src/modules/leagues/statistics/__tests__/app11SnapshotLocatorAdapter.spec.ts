import {
  fetchApp11SnapshotLocator,
  resolveApp11SnapshotFromSupabase,
  type App11SnapshotLocatorRpc,
} from '../services/app11SnapshotLocatorAdapter';
import type { App11SnapshotDescriptor } from '../services/app11SnapshotResolver';

const scope = { leagueId: '384', seasonId: '27895' };

function row(overrides: Record<string, unknown> = {}) {
  return {
    snapshot_id: 'c330d1f6-d038-4fc6-9f31-1cc6e8d9f9e3',
    league_id: 384,
    season_id: 27895,
    generation: 4,
    metric_contract_version: 'goals-v1',
    sample_policy_version: 'team-goals-per-match-min3-pct20-v1',
    eligibility_policy_version: 'team-goals-ft-complete-v1',
    metric_availability: {
      team_goals_for: { status: 'ready', certification: 'certified', reason: null },
      team_goals_against: {
        status: 'uncertified',
        certification: 'uncertified',
        reason: 'not_certified',
      },
      player_goals: {
        status: 'unavailable',
        certification: 'uncertified',
        reason: 'provider_semantics_unverified',
      },
    },
    ...overrides,
  };
}

function rpcReturning(
  data: unknown,
  error: { code?: string | null } | null = null,
): App11SnapshotLocatorRpc {
  return jest.fn(async () => ({ data, error }));
}

function descriptor(): App11SnapshotDescriptor {
  return {
    id: 'snapshot-a',
    scope,
    generation: 3,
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
        status: 'unavailable',
        certification: 'uncertified',
        reason: 'provider_semantics_unverified',
      },
    },
  };
}

describe('APP-11 Supabase snapshot locator adapter', () => {
  it('maps the explicit RPC row to the transport-neutral descriptor', async () => {
    const rpc = rpcReturning([row()]);

    await expect(fetchApp11SnapshotLocator(scope, rpc)).resolves.toEqual({
      status: 'available',
      snapshot: {
        id: 'c330d1f6-d038-4fc6-9f31-1cc6e8d9f9e3',
        scope,
        generation: 4,
        contractVersions: {
          metric: 'goals-v1',
          samplePolicy: 'team-goals-per-match-min3-pct20-v1',
          eligibilityPolicy: 'team-goals-ft-complete-v1',
        },
        metricAvailability: row().metric_availability,
      },
    });
    expect(rpc).toHaveBeenCalledWith({ p_league_id: 384, p_season_id: 27895 });
  });

  it('reports an empty result as not_found', async () => {
    await expect(fetchApp11SnapshotLocator(scope, rpcReturning([]))).resolves.toEqual({
      status: 'not_found',
    });
  });

  it('reports an RPC missing from the schema cache as backend_unavailable without guessing why', async () => {
    await expect(
      fetchApp11SnapshotLocator(scope, rpcReturning(null, { code: 'PGRST202' })),
    ).resolves.toEqual({ status: 'backend_unavailable', reason: 'unknown' });
  });

  it('preserves authorization errors without treating them as an absent snapshot', async () => {
    await expect(
      fetchApp11SnapshotLocator(scope, rpcReturning(null, { code: '42501' })),
    ).resolves.toEqual({ status: 'error', code: '42501' });
  });

  it('converts transport exceptions to explicit errors', async () => {
    const rpc: App11SnapshotLocatorRpc = jest.fn(async () => {
      throw new Error('network details are not surfaced');
    });

    await expect(fetchApp11SnapshotLocator(scope, rpc)).resolves.toEqual({
      status: 'error',
      code: 'rpc_transport_error',
    });
  });

  it('rejects duplicate current snapshots instead of selecting one silently', async () => {
    await expect(
      fetchApp11SnapshotLocator(scope, rpcReturning([row(), row({ generation: 5 })])),
    ).resolves.toEqual({ status: 'error', code: 'duplicate_current_snapshots' });
  });

  it('rejects malformed descriptor and uncertified-status combinations', async () => {
    await expect(
      fetchApp11SnapshotLocator(scope, rpcReturning([{ ...row(), extra: 'unexpected' }])),
    ).resolves.toEqual({ status: 'error', code: 'invalid_snapshot_descriptor' });

    const invalidMetrics = {
      ...row().metric_availability,
      team_goals_for: { status: 'ready', certification: 'uncertified', reason: null },
    };
    await expect(
      fetchApp11SnapshotLocator(
        scope,
        rpcReturning([row({ metric_availability: invalidMetrics })]),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_snapshot_descriptor' });

    const invalidManifestEntry = {
      ...row().metric_availability,
      team_goals_for: {
        status: '__invalid__',
        certification: '__invalid__',
        reason: 'invalid_metric_availability_contract',
      },
    };
    await expect(
      fetchApp11SnapshotLocator(
        scope,
        rpcReturning([row({ metric_availability: invalidManifestEntry })]),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_snapshot_descriptor' });

    await expect(
      fetchApp11SnapshotLocator(scope, rpcReturning([row({ metric_availability: 'malformed' })])),
    ).resolves.toEqual({ status: 'error', code: 'invalid_snapshot_descriptor' });
  });

  it('accepts safe bigint values and rejects values outside JavaScript safe integer range', async () => {
    const safeId = Number.MAX_SAFE_INTEGER;
    await expect(
      fetchApp11SnapshotLocator(
        { leagueId: String(safeId), seasonId: '27895' },
        rpcReturning([row({ league_id: safeId })]),
      ),
    ).resolves.toMatchObject({
      status: 'available',
      snapshot: { scope: { leagueId: String(safeId) } },
    });

    await expect(
      fetchApp11SnapshotLocator(
        scope,
        rpcReturning([row({ generation: Number.MAX_SAFE_INTEGER + 1 })]),
      ),
    ).resolves.toEqual({ status: 'error', code: 'invalid_snapshot_descriptor' });

    await expect(
      fetchApp11SnapshotLocator(scope, rpcReturning([row({ league_id: '9007199254740993' })])),
    ).resolves.toEqual({ status: 'error', code: 'invalid_snapshot_descriptor' });
  });

  it('keeps generic HTTP errors distinct from PGRST202', async () => {
    await expect(
      fetchApp11SnapshotLocator(scope, rpcReturning(null, { code: 'PGRST404' })),
    ).resolves.toEqual({ status: 'error', code: 'PGRST404' });
  });

  it('rejects a row for a different league or season through the shared resolver', async () => {
    const resolution = await resolveApp11SnapshotFromSupabase(
      scope,
      null,
      null,
      rpcReturning([row({ season_id: 2026 })]),
    );

    expect(resolution).toEqual({ kind: 'error', code: 'scope_mismatch', current: null });
  });

  it('announces a newer snapshot through the shared resolver while retaining the active one', async () => {
    const resolution = await resolveApp11SnapshotFromSupabase(
      scope,
      descriptor(),
      null,
      rpcReturning([row({ generation: 4 })]),
    );

    expect(resolution.kind).toBe('update_available');
    if (resolution.kind === 'update_available') {
      expect(resolution.current.id).toBe('snapshot-a');
      expect(resolution.next.generation).toBe(4);
    }
  });
});
