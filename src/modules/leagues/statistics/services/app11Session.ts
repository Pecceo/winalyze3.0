import { APP11_METRIC_DEFINITIONS, type App11Area, type App11MetricId } from './app11Catalog';
import type { App11LeaderboardRow, App11PodiumGroup } from './app11Leaderboard';
import type { App11SnapshotDescriptor } from './app11SnapshotResolver';

export type App11VenueFilter = 'all' | 'home' | 'away';
export type App11SampleFilter = 'all' | 'classified' | 'provisional';

export type App11MetricFilters = {
  roleId: string | null;
  clubId: string | null;
  venue: App11VenueFilter;
  sample: App11SampleFilter;
};

export type App11MetricPreferences = {
  measure: 'total' | 'per_match' | 'per90';
  direction: 'asc' | 'desc';
  filters: App11MetricFilters;
};

export type App11SessionScope = { leagueId: string; seasonId: string | null };
export type App11MetricPreferenceKey = `${App11Area}:${App11MetricId}`;

export type App11SnapshotView = App11SnapshotDescriptor & {
  contextKey: string;
  capturedAt: string | null;
  coverageLabel: string | null;
  availability?: 'ready' | 'partial';
  comparable?: boolean;
  availabilityReason?: string | null;
  populationSummary?: string | null;
  allValuesZero?: boolean;
  rows: readonly App11LeaderboardRow[];
  podium: readonly App11PodiumGroup<App11LeaderboardRow>[];
  nextCursor: string | null;
  consumedCursors: readonly string[];
};

export type App11PendingRequest = {
  id: string;
  token: number;
  revision: number;
  contextKey: string;
  purpose: 'initial' | 'refresh' | 'page';
  snapshotId: string | null;
  cursor: string | null;
};

export type App11DetailContext = {
  participantId: string;
  snapshotId: string;
  contextKey: string;
  returnScrollOffset: number;
};

export type App11SessionState = {
  scope: App11SessionScope;
  area: App11Area;
  metricId: App11MetricId | null;
  preferences: Partial<Record<App11MetricPreferenceKey, App11MetricPreferences>>;
  snapshot: App11SnapshotView | null;
  updateAvailable: App11SnapshotDescriptor | null;
  requestRevision: number;
  nextRequestToken: number;
  pendingRequest: App11PendingRequest | null;
  requestStatus: 'idle' | 'loading' | 'error';
  requestError: string | null;
  catalogSearch: string;
  leaderboardSearch: string;
  scrollOffset: number;
  filtersExpanded: boolean;
  detailContext: App11DetailContext | null;
};

export const initialApp11SessionState: App11SessionState = {
  scope: { leagueId: '', seasonId: null },
  area: 'teams',
  metricId: null,
  preferences: {},
  snapshot: null,
  updateAvailable: null,
  requestRevision: 0,
  nextRequestToken: 0,
  pendingRequest: null,
  requestStatus: 'idle',
  requestError: null,
  catalogSearch: '',
  leaderboardSearch: '',
  scrollOffset: 0,
  filtersExpanded: false,
  detailContext: null,
};

export type App11SessionAction =
  | { type: 'scopeChanged'; scope: App11SessionScope }
  | { type: 'areaSelected'; area: App11Area }
  | { type: 'metricSelected'; metricId: App11MetricId }
  | {
      type: 'preferencesChanged';
      changes: Partial<Pick<App11MetricPreferences, 'measure' | 'direction'>>;
    }
  | { type: 'filtersChanged'; changes: Partial<App11MetricFilters> }
  | { type: 'filtersExpanded'; expanded: boolean }
  | { type: 'catalogSearchChanged'; value: string }
  | { type: 'leaderboardSearchChanged'; value: string }
  | { type: 'scrollChanged'; offset: number }
  | {
      type: 'detailOpened';
      participantId: string;
      snapshotId: string;
      contextKey: string;
    }
  | { type: 'detailClosed' }
  | { type: 'requestStarted'; id: string; contextKey: string; purpose: 'initial' }
  | {
      type: 'requestStarted';
      id: string;
      contextKey: string;
      purpose: 'refresh';
      snapshotId: string;
    }
  | {
      type: 'requestStarted';
      id: string;
      contextKey: string;
      purpose: 'page';
      snapshotId: string;
      cursor: string;
    }
  | {
      type: 'requestFailed';
      requestId: string;
      requestToken: number;
      contextKey: string;
      error: string;
    }
  | { type: 'snapshotUpdateAvailable'; snapshot: App11SnapshotDescriptor | null }
  | {
      type: 'snapshotApplied';
      requestId: string;
      requestToken: number;
      contextKey: string;
      snapshot: App11SnapshotView;
    }
  | {
      type: 'snapshotUpdateApplied';
      requestId: string;
      requestToken: number;
      contextKey: string;
      snapshot: App11SnapshotView;
    }
  | {
      type: 'pageAppended';
      requestId: string;
      requestToken: number;
      contextKey: string;
      snapshotId: string;
      cursor: string;
      rows: readonly App11LeaderboardRow[];
      nextCursor: string | null;
    };

export function getApp11MetricPreferences(
  state: App11SessionState,
  metricId: App11MetricId | null = state.metricId,
  area?: App11Area,
): App11MetricPreferences | null {
  if (!metricId) return null;
  const definition = APP11_METRIC_DEFINITIONS.find((metric) => metric.id === metricId);
  const preferenceArea = area ?? (metricId === state.metricId ? state.area : definition?.area);
  if (!preferenceArea) return null;
  const key = getApp11MetricPreferenceKey(preferenceArea, metricId);
  return state.preferences[key] ?? defaultPreferences(metricId);
}

export function getApp11MetricPreferenceKey(
  area: App11Area,
  metricId: App11MetricId,
): App11MetricPreferenceKey {
  return `${area}:${metricId}`;
}

export function getApp11SnapshotContextKey(state: App11SessionState): string | null {
  if (!state.scope.leagueId || !state.scope.seasonId || !state.metricId) return null;
  const preferences = getApp11MetricPreferences(state);
  if (!preferences) return null;
  const filters =
    state.area === 'players' ? { ...preferences.filters, venue: 'all' } : preferences.filters;
  return JSON.stringify([
    state.scope.leagueId,
    state.scope.seasonId,
    state.area,
    state.metricId,
    preferences.measure,
    preferences.direction,
    filters.roleId,
    filters.clubId,
    filters.venue,
    filters.sample,
  ]);
}

export function getApp11RequestContextKey(state: App11SessionState): string | null {
  const snapshotContextKey = getApp11SnapshotContextKey(state);
  return snapshotContextKey === null
    ? null
    : JSON.stringify([snapshotContextKey, state.leaderboardSearch]);
}

export function app11SessionReducer(
  state: App11SessionState,
  action: App11SessionAction,
): App11SessionState {
  switch (action.type) {
    case 'scopeChanged':
      if (
        state.scope.leagueId === action.scope.leagueId &&
        state.scope.seasonId === action.scope.seasonId
      ) {
        return state;
      }
      return {
        ...initialApp11SessionState,
        scope: action.scope,
        requestRevision: state.requestRevision + 1,
        nextRequestToken: state.nextRequestToken,
      };
    case 'areaSelected':
      if (state.area === action.area) return state;
      return invalidateContext(state, { area: action.area, metricId: null });
    case 'metricSelected': {
      const metric = APP11_METRIC_DEFINITIONS.find((item) => item.id === action.metricId);
      if (!metric) return state;
      if (state.metricId === action.metricId && state.area === metric.area) return state;
      const preferenceKey = getApp11MetricPreferenceKey(metric.area, action.metricId);
      const preferences = state.preferences[preferenceKey] ?? defaultPreferences(action.metricId);
      return invalidateContext(state, {
        area: metric.area,
        metricId: action.metricId,
        preferences: { ...state.preferences, [preferenceKey]: preferences },
        scrollOffset: 0,
      });
    }
    case 'preferencesChanged': {
      const current = getApp11MetricPreferences(state);
      if (!state.metricId || !current) return state;
      const preferenceKey = getApp11MetricPreferenceKey(state.area, state.metricId);
      const next = { ...current, ...action.changes };
      const definition = APP11_METRIC_DEFINITIONS.find((metric) => metric.id === state.metricId);
      if (!definition || !definition.measures.includes(next.measure)) return state;
      if (next.measure === current.measure && next.direction === current.direction) return state;
      return invalidateContext(state, {
        preferences: { ...state.preferences, [preferenceKey]: next },
        scrollOffset: 0,
      });
    }
    case 'filtersChanged': {
      const current = getApp11MetricPreferences(state);
      if (!state.metricId || !current) return state;
      const preferenceKey = getApp11MetricPreferenceKey(state.area, state.metricId);
      const filters = { ...current.filters, ...action.changes };
      if (state.area === 'players') filters.venue = 'all';
      else {
        filters.roleId = null;
        filters.clubId = null;
      }
      if (sameFilters(current.filters, filters)) return state;
      return invalidateContext(state, {
        preferences: {
          ...state.preferences,
          [preferenceKey]: { ...current, filters },
        },
        scrollOffset: 0,
      });
    }
    case 'filtersExpanded':
      return state.filtersExpanded === action.expanded
        ? state
        : { ...state, filtersExpanded: action.expanded };
    case 'catalogSearchChanged':
      return state.catalogSearch === action.value
        ? state
        : { ...state, catalogSearch: action.value };
    case 'leaderboardSearchChanged': {
      if (state.leaderboardSearch === action.value) return state;
      const nextState: App11SessionState = {
        ...state,
        leaderboardSearch: action.value,
        requestRevision: state.requestRevision + 1,
        pendingRequest: null,
        requestStatus: 'idle',
        requestError: null,
        snapshot: state.snapshot
          ? { ...state.snapshot, rows: [], podium: [], nextCursor: null, consumedCursors: [] }
          : null,
      };
      return nextState;
    }
    case 'scrollChanged':
      return state.scrollOffset === action.offset
        ? state
        : { ...state, scrollOffset: action.offset };
    case 'detailOpened':
      if (
        !state.snapshot ||
        state.snapshot.id !== action.snapshotId ||
        getApp11RequestContextKey(state) !== action.contextKey
      ) {
        return state;
      }
      return {
        ...state,
        detailContext: {
          participantId: action.participantId,
          snapshotId: action.snapshotId,
          contextKey: action.contextKey,
          returnScrollOffset: state.scrollOffset,
        },
      };
    case 'detailClosed':
      return state.detailContext
        ? {
            ...state,
            detailContext: null,
            scrollOffset: state.detailContext.returnScrollOffset,
          }
        : state;
    case 'requestStarted': {
      if (getApp11RequestContextKey(state) !== action.contextKey) return state;
      if (action.purpose === 'initial' && state.snapshot) return state;
      if (
        action.purpose === 'refresh' &&
        (!state.snapshot ||
          (action.snapshotId !== state.snapshot.id &&
            action.snapshotId !== state.updateAvailable?.id))
      )
        return state;
      if (action.purpose === 'page') {
        if (
          state.pendingRequest ||
          !state.snapshot ||
          state.snapshot.id !== action.snapshotId ||
          state.snapshot.contextKey !== getApp11SnapshotContextKey(state) ||
          state.snapshot.nextCursor !== action.cursor ||
          state.snapshot.consumedCursors.includes(action.cursor)
        ) {
          return state;
        }
      }
      const token = state.nextRequestToken + 1;
      return {
        ...state,
        nextRequestToken: token,
        pendingRequest: {
          id: action.id,
          token,
          revision: state.requestRevision,
          contextKey: action.contextKey,
          purpose: action.purpose,
          snapshotId: action.purpose === 'initial' ? null : action.snapshotId,
          cursor: action.purpose === 'page' ? action.cursor : null,
        },
        requestStatus: 'loading',
        requestError: null,
      };
    }
    case 'requestFailed':
      return matchesPendingRequest(state, action.requestId, action.requestToken, action.contextKey)
        ? { ...state, pendingRequest: null, requestStatus: 'error', requestError: action.error }
        : state;
    case 'snapshotUpdateAvailable': {
      if (action.snapshot === null) {
        return state.updateAvailable ? { ...state, updateAvailable: null } : state;
      }
      if (!state.snapshot) return state;
      const next = action.snapshot;
      if (
        next.scope.leagueId !== state.scope.leagueId ||
        next.scope.seasonId !== state.scope.seasonId ||
        next.id === state.snapshot.id ||
        next.generation <= state.snapshot.generation
      ) {
        return state;
      }
      if (state.updateAvailable) {
        if (
          next.id === state.updateAvailable.id &&
          next.generation === state.updateAvailable.generation
        ) {
          return state;
        }
        if (next.generation <= state.updateAvailable.generation) return state;
      }
      return { ...state, updateAvailable: next };
    }
    case 'snapshotApplied': {
      if (!matchesPendingRequest(state, action.requestId, action.requestToken, action.contextKey))
        return state;
      if (
        state.pendingRequest?.purpose === 'page' ||
        (state.pendingRequest?.purpose === 'refresh' &&
          state.pendingRequest.snapshotId !== action.snapshot.id) ||
        action.snapshot.contextKey !== getApp11SnapshotContextKey(state)
      ) {
        return requestProtocolFailure(state, 'snapshot_identity_mismatch');
      }
      return {
        ...state,
        snapshot: action.snapshot,
        updateAvailable:
          state.updateAvailable?.id === action.snapshot.id ? null : state.updateAvailable,
        pendingRequest: null,
        requestStatus: 'idle',
        requestError: null,
      };
    }
    case 'snapshotUpdateApplied': {
      if (!matchesPendingRequest(state, action.requestId, action.requestToken, action.contextKey))
        return state;
      if (
        state.pendingRequest?.purpose !== 'refresh' ||
        !state.snapshot ||
        state.pendingRequest.snapshotId !== state.snapshot.id ||
        !state.updateAvailable ||
        state.updateAvailable.id !== action.snapshot.id ||
        state.updateAvailable.generation !== action.snapshot.generation ||
        state.updateAvailable.scope.leagueId !== action.snapshot.scope.leagueId ||
        state.updateAvailable.scope.seasonId !== action.snapshot.scope.seasonId ||
        action.snapshot.contextKey !== getApp11SnapshotContextKey(state)
      ) {
        return requestProtocolFailure(state, 'snapshot_update_identity_mismatch');
      }
      return {
        ...state,
        snapshot: action.snapshot,
        updateAvailable: null,
        pendingRequest: null,
        requestStatus: 'idle',
        requestError: null,
        detailContext: null,
      };
    }
    case 'pageAppended': {
      if (!matchesPendingRequest(state, action.requestId, action.requestToken, action.contextKey))
        return state;
      if (
        state.pendingRequest?.purpose !== 'page' ||
        state.pendingRequest.cursor !== action.cursor ||
        state.pendingRequest.snapshotId !== action.snapshotId ||
        !state.snapshot ||
        state.snapshot.id !== action.snapshotId ||
        state.snapshot.contextKey !== getApp11SnapshotContextKey(state)
      )
        return requestProtocolFailure(state, 'page_identity_mismatch');
      if (
        action.nextCursor === action.cursor ||
        (action.nextCursor !== null && state.snapshot.consumedCursors.includes(action.nextCursor))
      ) {
        return {
          ...state,
          pendingRequest: null,
          requestStatus: 'error',
          requestError: 'cursor_did_not_advance',
        };
      }
      const rowsById = new Map(state.snapshot.rows.map((row) => [row.id, row]));
      const appendedRows: App11LeaderboardRow[] = [];
      for (const row of action.rows) {
        const existing = rowsById.get(row.id);
        if (existing) {
          if (hasLeaderboardRowConflict(existing, row)) {
            return {
              ...state,
              pendingRequest: null,
              requestStatus: 'error',
              requestError: 'page_row_conflict',
            };
          }
          continue;
        }
        rowsById.set(row.id, row);
        appendedRows.push(row);
      }
      const rows = [...state.snapshot.rows, ...appendedRows];
      return {
        ...state,
        snapshot: {
          ...state.snapshot,
          rows,
          nextCursor: action.nextCursor,
          consumedCursors: [...state.snapshot.consumedCursors, action.cursor],
        },
        pendingRequest: null,
        requestStatus: 'idle',
        requestError: null,
      };
    }
    default:
      return state;
  }
}

function defaultPreferences(metricId: App11MetricId): App11MetricPreferences {
  const definition = APP11_METRIC_DEFINITIONS.find((metric) => metric.id === metricId);
  return {
    measure: definition?.defaultMeasure ?? 'total',
    direction: definition?.defaultDirection ?? 'desc',
    filters: { roleId: null, clubId: null, venue: 'all', sample: 'all' },
  };
}

function invalidateContext(
  state: App11SessionState,
  changes: Partial<App11SessionState>,
): App11SessionState {
  return {
    ...state,
    ...changes,
    snapshot: null,
    updateAvailable: null,
    pendingRequest: null,
    requestStatus: 'idle',
    requestError: null,
    detailContext: null,
    requestRevision: state.requestRevision + 1,
  };
}

function matchesPendingRequest(
  state: App11SessionState,
  requestId: string,
  requestToken: number,
  contextKey: string,
): boolean {
  return Boolean(
    state.pendingRequest &&
    state.pendingRequest.id === requestId &&
    state.pendingRequest.token === requestToken &&
    state.pendingRequest.revision === state.requestRevision &&
    state.pendingRequest.contextKey === contextKey &&
    getApp11RequestContextKey(state) === contextKey,
  );
}

function sameFilters(left: App11MetricFilters, right: App11MetricFilters): boolean {
  return (
    left.roleId === right.roleId &&
    left.clubId === right.clubId &&
    left.venue === right.venue &&
    left.sample === right.sample
  );
}

function requestProtocolFailure(state: App11SessionState, error: string): App11SessionState {
  return { ...state, pendingRequest: null, requestStatus: 'error', requestError: error };
}

function hasLeaderboardRowConflict(left: App11LeaderboardRow, right: App11LeaderboardRow): boolean {
  if (
    left.label !== right.label ||
    left.subLabel !== right.subLabel ||
    left.value !== right.value ||
    left.rank !== right.rank ||
    left.sampleClass !== right.sampleClass ||
    left.sampleLabel !== right.sampleLabel ||
    left.sampleReason !== right.sampleReason ||
    left.secondaryValue !== right.secondaryValue
  ) {
    return true;
  }

  if (left.evidence === right.evidence) return false;
  if (!left.evidence || !right.evidence) return true;
  return (
    left.evidence.numerator !== right.evidence.numerator ||
    left.evidence.denominator !== right.evidence.denominator ||
    left.evidence.sampleCount !== right.evidence.sampleCount ||
    left.evidence.expectedSampleCount !== right.evidence.expectedSampleCount ||
    left.evidence.coverageStatus !== right.evidence.coverageStatus ||
    left.evidence.reason !== right.evidence.reason
  );
}
