import {
  app11SessionReducer,
  getApp11MetricPreferenceKey,
  getApp11MetricPreferences,
  getApp11RequestContextKey,
  getApp11SnapshotContextKey,
  initialApp11SessionState,
  type App11SessionState,
  type App11SnapshotView,
} from '../services/app11Session';

function prepareSession(): App11SessionState {
  const state = app11SessionReducer(initialApp11SessionState, {
    type: 'scopeChanged',
    scope: { leagueId: 'league-1', seasonId: '2025/26' },
  });
  return app11SessionReducer(state, { type: 'metricSelected', metricId: 'team_goals_for' });
}

function makeSnapshot(
  state: App11SessionState,
  id: string,
  overrides: Partial<App11SnapshotView> = {},
): App11SnapshotView {
  return {
    id,
    scope: { leagueId: state.scope.leagueId, seasonId: state.scope.seasonId! },
    generation: 1,
    contractVersions: {
      metric: 'goals-v1',
      samplePolicy: 'sample-v1',
      eligibilityPolicy: 'eligibility-v1',
    },
    metricAvailability: {},
    contextKey: getApp11SnapshotContextKey(state)!,
    capturedAt: null,
    coverageLabel: null,
    rows: [],
    podium: [],
    nextCursor: null,
    consumedCursors: [],
    ...overrides,
  };
}

describe('APP-11 session state', () => {
  it('starts in Teams, keys preferences by area and metric, and resets on scope changes', () => {
    expect(getApp11RequestContextKey(initialApp11SessionState)).toBeNull();
    let state = prepareSession();
    expect(state.area).toBe('teams');

    state = app11SessionReducer(state, { type: 'filtersChanged', changes: { venue: 'home' } });
    state = app11SessionReducer(state, {
      type: 'preferencesChanged',
      changes: { measure: 'per_match', direction: 'asc' },
    });
    state = app11SessionReducer(state, { type: 'metricSelected', metricId: 'team_goals_against' });
    state = app11SessionReducer(state, { type: 'metricSelected', metricId: 'team_goals_for' });
    expect(getApp11MetricPreferences(state)).toMatchObject({
      measure: 'per_match',
      direction: 'asc',
      filters: { venue: 'home' },
    });

    state = app11SessionReducer(state, { type: 'areaSelected', area: 'players' });
    state = app11SessionReducer(state, { type: 'metricSelected', metricId: 'player_goals' });
    state = app11SessionReducer(state, {
      type: 'preferencesChanged',
      changes: { direction: 'asc' },
    });
    expect(getApp11MetricPreferences(state, 'team_goals_for', 'teams')?.direction).toBe('asc');
    expect(
      state.preferences[getApp11MetricPreferenceKey('players', 'player_goals')]?.direction,
    ).toBe('asc');

    state = app11SessionReducer(state, {
      type: 'scopeChanged',
      scope: { leagueId: 'league-2', seasonId: '2026/27' },
    });
    expect(state).toMatchObject({ area: 'teams', metricId: null, preferences: {}, snapshot: null });
  });

  it('keeps drawer and catalog search independent while leaderboard search changes query identity', () => {
    let state = prepareSession();
    const requestContextBefore = getApp11RequestContextKey(state);
    const snapshotContextBefore = getApp11SnapshotContextKey(state);
    state = app11SessionReducer(state, { type: 'filtersExpanded', expanded: true });
    state = app11SessionReducer(state, { type: 'filtersExpanded', expanded: false });
    state = app11SessionReducer(state, { type: 'catalogSearchChanged', value: 'gol' });
    expect(getApp11RequestContextKey(state)).toBe(requestContextBefore);
    expect(getApp11SnapshotContextKey(state)).toBe(snapshotContextBefore);

    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'initial',
      contextKey: requestContextBefore!,
      purpose: 'initial',
    });
    const requestToken = state.pendingRequest!.token;
    state = app11SessionReducer(state, {
      type: 'snapshotApplied',
      requestId: 'initial',
      requestToken,
      contextKey: requestContextBefore!,
      snapshot: makeSnapshot(state, 'snapshot-a', {
        rows: [{ id: 'team-1', label: 'Lazio', value: 30, rank: 1, sampleClass: 'classified' }],
        nextCursor: 'cursor-1',
      }),
    });
    state = app11SessionReducer(state, { type: 'leaderboardSearchChanged', value: 'lazio' });
    expect(state.snapshot).toMatchObject({ id: 'snapshot-a', rows: [], nextCursor: null });
    expect(getApp11SnapshotContextKey(state)).toBe(snapshotContextBefore);
    expect(getApp11RequestContextKey(state)).not.toBe(requestContextBefore);
  });

  it('never applies a venue filter to the player area', () => {
    let state = prepareSession();
    state = app11SessionReducer(state, { type: 'filtersChanged', changes: { venue: 'home' } });
    state = app11SessionReducer(state, { type: 'areaSelected', area: 'players' });
    state = app11SessionReducer(state, { type: 'metricSelected', metricId: 'player_goals' });
    state = app11SessionReducer(state, { type: 'filtersChanged', changes: { venue: 'away' } });
    expect(getApp11MetricPreferences(state)?.filters.venue).toBe('all');
    expect(getApp11RequestContextKey(state)).toContain('all');
  });

  it('uses monotonic request tokens for A→B→A and ignores stale errors and reset-session responses', () => {
    let state = prepareSession();
    const contextA = getApp11RequestContextKey(state)!;
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'reused',
      contextKey: contextA,
      purpose: 'initial',
    });
    const tokenA1 = state.pendingRequest!.token;

    state = app11SessionReducer(state, {
      type: 'preferencesChanged',
      changes: { direction: 'asc' },
    });
    const contextB = getApp11RequestContextKey(state)!;
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'middle',
      contextKey: contextB,
      purpose: 'initial',
    });
    const tokenB = state.pendingRequest!.token;
    state = app11SessionReducer(state, {
      type: 'preferencesChanged',
      changes: { direction: 'desc' },
    });
    expect(getApp11RequestContextKey(state)).toBe(contextA);

    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'reused',
      contextKey: contextA,
      purpose: 'initial',
    });
    const tokenA2 = state.pendingRequest!.token;
    expect(tokenA2).toBeGreaterThan(tokenB);
    state = app11SessionReducer(state, {
      type: 'snapshotApplied',
      requestId: 'reused',
      requestToken: tokenA2,
      contextKey: contextA,
      snapshot: makeSnapshot(state, 'snapshot-current'),
    });
    expect(state.snapshot?.id).toBe('snapshot-current');

    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'newer',
      contextKey: contextA,
      purpose: 'refresh',
      snapshotId: 'snapshot-current',
    });
    const tokenNewer = state.pendingRequest!.token;
    const staleFailure = app11SessionReducer(state, {
      type: 'requestFailed',
      requestId: 'reused',
      requestToken: tokenA1,
      contextKey: contextA,
      error: 'old failure',
    });
    expect(staleFailure.pendingRequest?.token).toBe(tokenNewer);
    expect(staleFailure.requestStatus).toBe('loading');

    state = app11SessionReducer(state, {
      type: 'scopeChanged',
      scope: { leagueId: 'league-2', seasonId: '2026/27' },
    });
    state = app11SessionReducer(state, { type: 'metricSelected', metricId: 'team_goals_for' });
    const newScopeContext = getApp11RequestContextKey(state)!;
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'reused',
      contextKey: newScopeContext,
      purpose: 'initial',
    });
    expect(state.pendingRequest!.token).toBeGreaterThan(tokenNewer);
    const afterResetFailure = app11SessionReducer(state, {
      type: 'requestFailed',
      requestId: 'reused',
      requestToken: tokenA1,
      contextKey: newScopeContext,
      error: 'stale after reset',
    });
    expect(afterResetFailure.requestStatus).toBe('loading');
  });

  it('retains the consulted snapshot on refresh failure and preserves a newer update notice', () => {
    let state = prepareSession();
    const contextKey = getApp11RequestContextKey(state)!;
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'initial',
      contextKey,
      purpose: 'initial',
    });
    const initialToken = state.pendingRequest!.token;
    state = app11SessionReducer(state, {
      type: 'snapshotApplied',
      requestId: 'initial',
      requestToken: initialToken,
      contextKey,
      snapshot: makeSnapshot(state, 'snapshot-a'),
    });
    state = app11SessionReducer(state, {
      type: 'snapshotUpdateAvailable',
      snapshot: makeSnapshot(state, 'snapshot-b', { generation: 2 }),
    });
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'refresh-b',
      contextKey,
      purpose: 'refresh',
      snapshotId: 'snapshot-b',
    });
    const refreshToken = state.pendingRequest!.token;
    state = app11SessionReducer(state, {
      type: 'requestFailed',
      requestId: 'refresh-b',
      requestToken: refreshToken,
      contextKey,
      error: 'offline',
    });
    expect(state.snapshot?.id).toBe('snapshot-a');
    expect(state.updateAvailable?.id).toBe('snapshot-b');
    expect(state.requestStatus).toBe('error');

    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'refresh-b-2',
      contextKey,
      purpose: 'refresh',
      snapshotId: 'snapshot-b',
    });
    const secondToken = state.pendingRequest!.token;
    state = app11SessionReducer(state, {
      type: 'snapshotUpdateAvailable',
      snapshot: makeSnapshot(state, 'snapshot-c', { generation: 3 }),
    });
    state = app11SessionReducer(state, {
      type: 'snapshotApplied',
      requestId: 'refresh-b-2',
      requestToken: secondToken,
      contextKey,
      snapshot: makeSnapshot(state, 'snapshot-b', { generation: 2 }),
    });
    expect(state.snapshot?.id).toBe('snapshot-b');
    expect(state.updateAvailable?.id).toBe('snapshot-c');
    expect(getApp11MetricPreferences(state)?.filters).toEqual({
      roleId: null,
      clubId: null,
      venue: 'all',
      sample: 'all',
    });
  });

  it('rejects a response carrying a different snapshot than the refresh request', () => {
    let state = prepareSession();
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
      snapshot: makeSnapshot(state, 'snapshot-a'),
    });
    state = app11SessionReducer(state, {
      type: 'snapshotUpdateAvailable',
      snapshot: makeSnapshot(state, 'snapshot-b', { generation: 2 }),
    });
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'refresh-b',
      contextKey,
      purpose: 'refresh',
      snapshotId: 'snapshot-b',
    });
    const refreshToken = state.pendingRequest!.token;
    const mismatchedResponse = app11SessionReducer(state, {
      type: 'snapshotApplied',
      requestId: 'refresh-b',
      requestToken: refreshToken,
      contextKey,
      snapshot: makeSnapshot(state, 'snapshot-c'),
    });
    expect(mismatchedResponse.snapshot?.id).toBe('snapshot-a');
    expect(mismatchedResponse.pendingRequest).toBeNull();
    expect(mismatchedResponse.requestStatus).toBe('error');
    expect(mismatchedResponse.requestError).toBe('snapshot_identity_mismatch');
    expect(mismatchedResponse.updateAvailable?.id).toBe('snapshot-b');
  });

  it('pins an open detail to its original snapshot and restores list scroll on close', () => {
    let state = prepareSession();
    state = app11SessionReducer(state, { type: 'scrollChanged', offset: 286 });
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
      snapshot: makeSnapshot(state, 'snapshot-a'),
    });
    state = app11SessionReducer(state, {
      type: 'detailOpened',
      participantId: 'team-1',
      snapshotId: 'snapshot-a',
      contextKey,
    });
    state = app11SessionReducer(state, {
      type: 'snapshotUpdateAvailable',
      snapshot: makeSnapshot(state, 'snapshot-b', { generation: 2 }),
    });
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'refresh',
      contextKey,
      purpose: 'refresh',
      snapshotId: 'snapshot-b',
    });
    state = app11SessionReducer(state, {
      type: 'snapshotApplied',
      requestId: 'refresh',
      requestToken: state.pendingRequest!.token,
      contextKey,
      snapshot: makeSnapshot(state, 'snapshot-b', { generation: 2 }),
    });

    expect(state.snapshot?.id).toBe('snapshot-b');
    expect(state.detailContext).toMatchObject({
      participantId: 'team-1',
      snapshotId: 'snapshot-a',
    });
    state = app11SessionReducer(state, { type: 'detailClosed' });
    expect(state.detailContext).toBeNull();
    expect(state.scrollOffset).toBe(286);
  });

  it('ignores a page response when a refresh supersedes pagination', () => {
    let state = prepareSession();
    const contextKey = getApp11RequestContextKey(state)!;
    const oldRow = {
      id: 'team-1',
      label: 'Lazio',
      value: 30,
      rank: 1,
      sampleClass: 'classified' as const,
    };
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
      snapshot: makeSnapshot(state, 'snapshot-a', { rows: [oldRow], nextCursor: 'cursor-a' }),
    });
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'page-a',
      contextKey,
      purpose: 'page',
      snapshotId: 'snapshot-a',
      cursor: 'cursor-a',
    });
    const pageToken = state.pendingRequest!.token;
    state = app11SessionReducer(state, {
      type: 'snapshotUpdateAvailable',
      snapshot: makeSnapshot(state, 'snapshot-b', { generation: 2 }),
    });
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'refresh-b',
      contextKey,
      purpose: 'refresh',
      snapshotId: 'snapshot-b',
    });
    const refreshToken = state.pendingRequest!.token;
    const latePage = app11SessionReducer(state, {
      type: 'pageAppended',
      requestId: 'page-a',
      requestToken: pageToken,
      contextKey,
      snapshotId: 'snapshot-a',
      cursor: 'cursor-a',
      rows: [{ id: 'team-2', label: 'Roma', value: 28, rank: 2, sampleClass: 'classified' }],
      nextCursor: null,
    });
    expect(latePage.pendingRequest?.token).toBe(refreshToken);
    expect(latePage.snapshot?.rows).toEqual([oldRow]);

    state = app11SessionReducer(state, {
      type: 'snapshotApplied',
      requestId: 'refresh-b',
      requestToken: refreshToken,
      contextKey,
      snapshot: makeSnapshot(state, 'snapshot-b'),
    });
    expect(state.snapshot).toMatchObject({ id: 'snapshot-b', rows: [] });
  });

  it('deduplicates consistent page rows, rejects conflicts, and prevents duplicate cursor requests', () => {
    let state = prepareSession();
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
      snapshot: makeSnapshot(state, 'snapshot-a', {
        rows: [{ id: 'team-1', label: 'Lazio', value: 30, rank: 1, sampleClass: 'classified' }],
        nextCursor: 'cursor-1',
      }),
    });
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'page-1',
      contextKey,
      purpose: 'page',
      snapshotId: 'snapshot-a',
      cursor: 'cursor-1',
    });
    const pageToken = state.pendingRequest!.token;
    const duplicateRequest = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'page-duplicate',
      contextKey,
      purpose: 'page',
      snapshotId: 'snapshot-a',
      cursor: 'cursor-1',
    });
    expect(duplicateRequest.pendingRequest?.token).toBe(pageToken);

    state = app11SessionReducer(state, {
      type: 'pageAppended',
      requestId: 'page-1',
      requestToken: pageToken,
      contextKey,
      snapshotId: 'snapshot-a',
      cursor: 'cursor-1',
      rows: [
        { id: 'team-1', label: 'Lazio', value: 30, rank: 1, sampleClass: 'classified' },
        { id: 'team-2', label: 'Roma', value: 28, rank: 2, sampleClass: 'classified' },
        { id: 'team-2', label: 'Roma', value: 28, rank: 2, sampleClass: 'classified' },
      ],
      nextCursor: null,
    });
    expect(state.snapshot?.rows.map(({ id }) => id)).toEqual(['team-1', 'team-2']);
    expect(state.snapshot?.consumedCursors).toEqual(['cursor-1']);

    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'refresh',
      contextKey,
      purpose: 'refresh',
      snapshotId: 'snapshot-a',
    });
    const evidencedRow = {
      id: 'team-1',
      label: 'Lazio',
      value: 30,
      rank: 1,
      sampleClass: 'classified' as const,
      secondaryValue: '2.0 per gara',
      sampleLabel: '15 gare',
      evidence: {
        numerator: 30,
        denominator: 15,
        sampleCount: 15,
        expectedSampleCount: 15,
        coverageStatus: 'complete' as const,
        reason: null,
      },
    };
    state = app11SessionReducer(state, {
      type: 'snapshotApplied',
      requestId: 'refresh',
      requestToken: state.pendingRequest!.token,
      contextKey,
      snapshot: makeSnapshot(state, 'snapshot-a', {
        rows: [evidencedRow],
        nextCursor: 'cursor-2',
      }),
    });
    state = app11SessionReducer(state, {
      type: 'requestStarted',
      id: 'page-conflict',
      contextKey,
      purpose: 'page',
      snapshotId: 'snapshot-a',
      cursor: 'cursor-2',
    });
    const conflictToken = state.pendingRequest!.token;
    state = app11SessionReducer(state, {
      type: 'pageAppended',
      requestId: 'page-conflict',
      requestToken: conflictToken,
      contextKey,
      snapshotId: 'snapshot-a',
      cursor: 'cursor-2',
      rows: [
        {
          ...evidencedRow,
          evidence: {
            numerator: 30,
            denominator: 18,
            sampleCount: 18,
            expectedSampleCount: 20,
            coverageStatus: 'partial',
            reason: 'player_goal_coverage_partial',
          },
        },
      ],
      nextCursor: null,
    });
    expect(state.snapshot?.rows).toHaveLength(1);
    expect(state.requestStatus).toBe('error');
    expect(state.requestError).toBe('page_row_conflict');
  });
});
