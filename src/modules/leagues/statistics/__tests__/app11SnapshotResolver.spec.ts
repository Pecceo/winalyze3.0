import {
  app11SessionReducer,
  getApp11RequestContextKey,
  getApp11SnapshotContextKey,
  initialApp11SessionState,
  type App11SessionState,
} from '../services/app11Session';
import {
  resolveApp11SnapshotLocator,
  type App11SnapshotDescriptor,
  type App11SnapshotLocatorResponse,
} from '../services/app11SnapshotResolver';

const scope = { leagueId: 'league-1', seasonId: '2025/26' };

function descriptor(overrides: Partial<App11SnapshotDescriptor> = {}): App11SnapshotDescriptor {
  return {
    id: 'snapshot-a',
    scope,
    generation: 1,
    contractVersions: {
      metric: 'goals-v1',
      samplePolicy: 'sample-v1',
      eligibilityPolicy: 'eligibility-v1',
    },
    metricAvailability: {
      team_goals_for: { status: 'ready', certification: 'certified', reason: null },
      team_goals_against: { status: 'uncertified', certification: 'uncertified', reason: null },
      player_goals: { status: 'uncertified', certification: 'uncertified', reason: null },
    },
    ...overrides,
  };
}

function sessionWithSnapshot(snapshot: App11SnapshotDescriptor): App11SessionState {
  let state = app11SessionReducer(initialApp11SessionState, { type: 'scopeChanged', scope });
  state = app11SessionReducer(state, { type: 'metricSelected', metricId: 'team_goals_for' });
  const contextKey = getApp11RequestContextKey(state)!;
  state = app11SessionReducer(state, {
    type: 'requestStarted',
    id: 'initial',
    contextKey,
    purpose: 'initial',
  });
  state = app11SessionReducer(state, {
    type: 'snapshotApplied',
    requestId: 'initial',
    requestToken: state.pendingRequest!.token,
    contextKey,
    snapshot: {
      ...snapshot,
      contextKey: getApp11SnapshotContextKey(state)!,
      capturedAt: null,
      coverageLabel: null,
      rows: [],
      podium: [],
      nextCursor: null,
      consumedCursors: [],
    },
  });
  return state;
}

function locator(snapshot: App11SnapshotDescriptor): App11SnapshotLocatorResponse {
  return { status: 'available', snapshot };
}

describe('APP-11 snapshot locator contract', () => {
  it('makes the first valid snapshot available with scope, generation, contracts, and metric certification', () => {
    const snapshot = descriptor();
    const result = resolveApp11SnapshotLocator(locator(snapshot), scope, null);

    expect(result).toEqual({ kind: 'available', snapshot });
    if (result.kind === 'available') {
      const state = sessionWithSnapshot(result.snapshot);
      expect(state.snapshot).toMatchObject({ id: 'snapshot-a', generation: 1, scope });
    }
  });

  it('represents no published snapshot without inventing a ranking', () => {
    expect(resolveApp11SnapshotLocator({ status: 'not_found' }, scope, null)).toEqual({
      kind: 'not_found',
      current: null,
    });
  });

  it('announces a newer snapshot while the existing session keeps the active snapshot', () => {
    let state = sessionWithSnapshot(descriptor());
    const active = state.snapshot!;
    const next = descriptor({ id: 'snapshot-b', generation: 2 });
    const result = resolveApp11SnapshotLocator(locator(next), scope, active);

    expect(result).toEqual({ kind: 'update_available', current: active, next });
    if (result.kind === 'update_available') {
      state = app11SessionReducer(state, {
        type: 'snapshotUpdateAvailable',
        snapshot: result.next,
      });
    }
    expect(state.snapshot?.id).toBe('snapshot-a');
    expect(state.updateAvailable?.id).toBe('snapshot-b');
  });

  it('treats the same immutable snapshot as unchanged', () => {
    const active = descriptor();
    expect(resolveApp11SnapshotLocator(locator(descriptor()), scope, active)).toEqual({
      kind: 'unchanged',
      current: active,
    });
  });

  it('ignores a locator result from an older generation without regressing the session', () => {
    const state = sessionWithSnapshot(descriptor({ id: 'snapshot-b', generation: 2 }));
    const active = state.snapshot!;
    const result = resolveApp11SnapshotLocator(locator(descriptor()), scope, active);

    expect(result).toEqual({
      kind: 'stale',
      current: active,
      ignored: descriptor(),
      pendingUpdate: null,
    });
    expect(state.snapshot?.id).toBe('snapshot-b');
    expect(state.updateAvailable).toBeNull();
  });

  it('rejects a different snapshot that reuses the active generation', () => {
    const active = descriptor();
    const next = descriptor({ id: 'snapshot-conflict' });
    expect(resolveApp11SnapshotLocator(locator(next), scope, active)).toEqual({
      kind: 'error',
      code: 'snapshot_generation_conflict',
      current: active,
    });
  });

  it('does not replace a newer pending notice with a delayed intermediate generation', () => {
    let state = sessionWithSnapshot(descriptor({ id: 'snapshot-a', generation: 10 }));
    const announced = descriptor({ id: 'snapshot-c', generation: 12 });
    state = app11SessionReducer(state, { type: 'snapshotUpdateAvailable', snapshot: announced });

    const delayed = descriptor({ id: 'snapshot-b', generation: 11 });
    const result = resolveApp11SnapshotLocator(
      locator(delayed),
      scope,
      state.snapshot,
      state.updateAvailable,
    );

    expect(result).toEqual({
      kind: 'stale',
      current: state.snapshot,
      ignored: delayed,
      pendingUpdate: announced,
    });
    state = app11SessionReducer(state, { type: 'snapshotUpdateAvailable', snapshot: delayed });
    expect(state.snapshot?.id).toBe('snapshot-a');
    expect(state.updateAvailable?.id).toBe('snapshot-c');
    expect(state.updateAvailable?.generation).toBe(12);
  });

  it('rejects a snapshot reported for a different league or season', () => {
    const result = resolveApp11SnapshotLocator(
      locator(descriptor({ scope: { leagueId: 'league-2', seasonId: '2025/26' } })),
      scope,
      null,
    );

    expect(result).toMatchObject({ kind: 'error', code: 'scope_mismatch', current: null });
  });

  it('preserves the current session on a locator error', () => {
    const state = sessionWithSnapshot(descriptor());
    const result = resolveApp11SnapshotLocator(
      { status: 'error', code: 'timeout' },
      scope,
      state.snapshot,
    );

    expect(result).toEqual({ kind: 'error', code: 'timeout', current: state.snapshot });
    expect(state.snapshot?.id).toBe('snapshot-a');
    expect(state.updateAvailable).toBeNull();
  });

  it('keeps the APP-11 feature unavailable when the backend contract is not deployed or accessible', () => {
    expect(
      resolveApp11SnapshotLocator(
        { status: 'backend_unavailable', reason: 'not_deployed' },
        scope,
        null,
      ),
    ).toEqual({ kind: 'backend_unavailable', reason: 'not_deployed', current: null });
  });

  it('rejects internally inconsistent certification metadata', () => {
    const inconsistent = descriptor({
      metricAvailability: {
        player_goals: { status: 'ready', certification: 'uncertified', reason: null },
      },
    });

    expect(resolveApp11SnapshotLocator(locator(inconsistent), scope, null)).toMatchObject({
      kind: 'error',
      code: 'invalid_snapshot',
    });
  });
});
