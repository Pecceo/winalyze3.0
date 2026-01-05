// File: src/modules/leagues/quotes/hooks/useQuotesFlow.ts
// Descrizione: Macchina a stati per il flusso di selezione Quote.
// Responsabilità: Gestire step, selezioni e reset con API pulita.
// Utilizzo: const { state, actions, resetToStep, breadcrumbs } = useQuotesFlow();

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as React from 'react';

import {
  type BetType,
  type Category,
  type PositionBucket,
  type QuotesStatKey,
} from '../constants/domain';
import { SCOPE_KEY } from '../constants/scope';
import type { QuoteI18nKey } from '../i18n/keys';
import type { QuoteFilter } from '../services/adapters';
import type { Fixture, Player, Team } from '../services/schemas';

export type QuotesStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;
type MatchSummary = Pick<Fixture, 'id' | 'home_team' | 'away_team'>;
type TeamSummary = Pick<Team, 'id' | 'name'>;
type PlayerSummary = Pick<Player, 'id' | 'display_name'>;

type StepField = 'match' | 'category' | 'team' | 'player' | 'stat' | 'betType' | 'filter';
type ResettableField = Exclude<keyof QuotesState, 'memories'>;

export type QuotesState = {
  step: QuotesStep;
  match: MatchSummary | null;
  category: Category | null;
  team: TeamSummary | null;
  player: PlayerSummary | null;
  stat: QuotesStatKey | null;
  betType: BetType | null;
  filter: QuoteFilter | null;
  positionFilter: PositionBucket | null;
  memories: {
    positionByTeam: Record<string, PositionBucket | null>;
    filterByScope: Record<string, QuoteFilter | null>;
  };
};

type QuotesAction =
  | { type: 'SELECT_MATCH'; payload: MatchSummary }
  | { type: 'SELECT_CATEGORY'; payload: Category }
  | { type: 'SELECT_TEAM'; payload: TeamSummary }
  | { type: 'SELECT_PLAYER'; payload: PlayerSummary }
  | { type: 'SELECT_STAT'; payload: QuotesStatKey }
  | { type: 'SELECT_BET_TYPE'; payload: BetType }
  | { type: 'SET_FILTER'; payload: QuoteFilter | null }
  | { type: 'SET_POSITION_FILTER'; payload: PositionBucket | null }
  | { type: 'RESET_ALL' }
  | { type: 'RESET_TO_STEP'; payload: QuotesStep }
  | { type: 'HYDRATE'; payload: QuotesState };

const INITIAL_STATE: QuotesState = {
  step: 1,
  match: null,
  category: null,
  team: null,
  player: null,
  stat: null,
  betType: null,
  filter: null,
  positionFilter: null,
  memories: {
    positionByTeam: {},
    filterByScope: {},
  },
};

type StepDescriptor = {
  id: QuotesStep;
  field: StepField;
  labelKey: QuoteI18nKey;
  dependsOn: (state: QuotesState) => StepField[];
  isRelevant: (state: QuotesState) => boolean;
};

const STEP_DESCRIPTORS: ReadonlyArray<StepDescriptor> = [
  {
    id: 1,
    field: 'match',
    labelKey: 'breadcrumb.match',
    dependsOn: () => [],
    isRelevant: () => true,
  },
  {
    id: 2,
    field: 'category',
    labelKey: 'breadcrumb.category',
    dependsOn: () => ['match'],
    isRelevant: () => true,
  },
  {
    id: 3,
    field: 'team',
    labelKey: 'breadcrumb.team',
    dependsOn: () => ['match', 'category'],
    isRelevant: (state) => state.category === 'Squadra' || state.category === 'Giocatore',
  },
  {
    id: 4,
    field: 'player',
    labelKey: 'breadcrumb.player',
    dependsOn: () => ['match', 'category', 'team'],
    isRelevant: (state) => state.category === 'Giocatore',
  },
  {
    id: 5,
    field: 'stat',
    labelKey: 'breadcrumb.stat',
    dependsOn: (state) =>
      state.category === 'Giocatore'
        ? ['match', 'category', 'team', 'player']
        : state.category === 'Squadra'
        ? ['match', 'category', 'team']
        : ['match', 'category'],
    isRelevant: () => true,
  },
  {
    id: 6,
    field: 'betType',
    labelKey: 'breadcrumb.betType',
    dependsOn: () => ['stat'],
    isRelevant: (state) => state.category !== 'Giocatore',
  },
  {
    id: 7,
    field: 'filter',
    labelKey: 'breadcrumb.filter',
    dependsOn: (state) => (state.category === 'Giocatore' ? ['stat'] : ['stat', 'betType']),
    isRelevant: () => true,
  },
];

const FILTERS_1X2: QuoteFilter[] = ['1', 'X', '2'];
const FILTERS_UNDER_OVER: QuoteFilter[] = ['Under', 'Over'];

function getFiltersForContext(state: QuotesState): QuoteFilter[] {
  if (state.category === 'Giocatore') return FILTERS_UNDER_OVER;
  if (state.betType === '1X2') return FILTERS_1X2;
  return FILTERS_UNDER_OVER;
}

function makeFilterScopeKey(state: QuotesState, overrides?: Partial<QuotesState>) {
  const matchId = overrides?.match?.id ?? state.match?.id ?? 'na';
  const category = overrides?.category ?? state.category ?? 'na';
  const stat = overrides?.stat ?? state.stat ?? 'na';
  const betType = (overrides?.betType ?? state.betType ?? 'Under/Over') || 'Under/Over';
  const player = overrides?.player?.id ?? state.player?.id ?? 'na';
  const team = overrides?.team?.id ?? state.team?.id ?? 'na';
  return [matchId, category, stat, betType, team, player].join('::');
}

const FIELD_RESET_RULES: Record<StepField, ResettableField[]> = {
  match: ['category', 'team', 'player', 'stat', 'betType', 'filter', 'positionFilter'],
  category: ['team', 'player', 'stat', 'betType', 'filter', 'positionFilter'],
  team: ['player', 'stat', 'betType', 'filter', 'positionFilter'],
  player: ['stat', 'betType', 'filter'],
  stat: ['betType', 'filter'],
  betType: ['filter'],
  filter: [],
};

const STEP_TO_FIELD: Record<QuotesStep, StepField | null> = {
  1: null,
  2: 'match',
  3: 'category',
  4: 'team',
  5: 'player',
  6: 'stat',
  7: 'betType',
};

const FIELD_TO_STEP: Partial<Record<StepField, QuotesStep>> = Object.fromEntries(
  STEP_DESCRIPTORS.map((descriptor) => [descriptor.field, descriptor.id]),
) as Partial<Record<StepField, QuotesStep>>;

function resetField<K extends ResettableField>(target: QuotesState, field: K) {
  target[field] = INITIAL_STATE[field];
}

function clearAfterField(state: QuotesState, field: StepField): QuotesState {
  const fields = FIELD_RESET_RULES[field];
  const next: QuotesState = { ...state };
  fields.forEach((key) => {
    resetField(next, key);
  });
  if (field === 'match') {
    next.memories = { positionByTeam: {}, filterByScope: {} };
  }
  if (field === 'team') {
    next.positionFilter = null;
  }
  return next;
}

function pruneIncompatibleFilter(next: QuotesState) {
  const allowed = getFiltersForContext(next);
  if (next.filter && !allowed.includes(next.filter)) {
    const scopeKey = makeFilterScopeKey(next);
    const restored = next.memories.filterByScope[scopeKey] ?? null;
    next.filter = restored && allowed.includes(restored) ? restored : null;
  }
}

function quotesFlowReducer(state: QuotesState, action: QuotesAction): QuotesState {
  switch (action.type) {
    case 'SELECT_MATCH': {
      if (state.match?.id === action.payload.id) return state;
      const cleared = clearAfterField({ ...state, match: action.payload }, 'match');
      return {
        ...cleared,
        step: 2,
        match: action.payload,
        memories: { positionByTeam: {}, filterByScope: {} },
      };
    }
    case 'SELECT_CATEGORY': {
      if (!state.match) return state;
      if (state.category === action.payload) return state;
      const nextStep: QuotesStep = action.payload === 'Partita' ? 5 : 3;
      const next = clearAfterField({ ...state, category: action.payload }, 'category');
      next.category = action.payload;
      next.step = nextStep;
      pruneIncompatibleFilter(next);
      return next;
    }
    case 'SELECT_TEAM': {
      if (!state.match || !state.category || state.category === 'Partita') return state;
      if (state.team?.id === action.payload.id) return state;
      const nextStep: QuotesStep = state.category === 'Giocatore' ? 4 : 5;
      const next = clearAfterField({ ...state, team: action.payload }, 'team');
      next.team = action.payload;
      next.positionFilter = state.memories.positionByTeam[action.payload.id] ?? null;
      next.step = nextStep;
      pruneIncompatibleFilter(next);
      return next;
    }
    case 'SELECT_PLAYER': {
      if (state.category !== 'Giocatore' || !state.team) return state;
      if (state.player?.id === action.payload.id) return state;
      const next = clearAfterField({ ...state, player: action.payload }, 'player');
      next.player = action.payload;
      next.step = 5;
      pruneIncompatibleFilter(next);
      return next;
    }
    case 'SELECT_STAT': {
      if (!state.category) return state;
      if (state.stat === action.payload) return state;
      if (state.category === 'Giocatore' && !state.player) return state;
      if (state.category === 'Squadra' && !state.team) return state;
      const nextStep: QuotesStep = state.category === 'Giocatore' ? 7 : 6;
      const next = clearAfterField({ ...state, stat: action.payload }, 'stat');
      next.stat = action.payload;
      next.step = nextStep;
      if (state.category === 'Giocatore') {
        const scopeKey = makeFilterScopeKey(next, { betType: 'Under/Over' });
        next.filter = next.memories.filterByScope[scopeKey] ?? null;
      }
      pruneIncompatibleFilter(next);
      return next;
    }
    case 'SELECT_BET_TYPE': {
      if (state.category === 'Giocatore' || !state.stat) return state;
      if (state.betType === action.payload) return state;
      const next = clearAfterField({ ...state, betType: action.payload }, 'betType');
      next.betType = action.payload;
      next.step = 7;
      const scopeKey = makeFilterScopeKey(next);
      next.filter = next.memories.filterByScope[scopeKey] ?? null;
      pruneIncompatibleFilter(next);
      return next;
    }
    case 'SET_FILTER': {
      if (state.step !== 7) return state;
      if (action.payload && !getFiltersForContext(state).includes(action.payload)) {
        return state;
      }
      if (state.filter === action.payload) return state;
      const scopeKey = makeFilterScopeKey(state);
      const memories = {
        ...state.memories,
        filterByScope: {
          ...state.memories.filterByScope,
          [scopeKey]: action.payload,
        },
      };
      return { ...state, filter: action.payload, memories };
    }
    case 'SET_POSITION_FILTER': {
      if (state.category !== 'Giocatore' || !state.team) return state;
      if (state.positionFilter === action.payload) return state;
      const memories = {
        ...state.memories,
        positionByTeam: {
          ...state.memories.positionByTeam,
          [state.team.id]: action.payload,
        },
      };
      return { ...state, positionFilter: action.payload, memories };
    }
    case 'RESET_ALL': {
      return { ...INITIAL_STATE };
    }
    case 'RESET_TO_STEP': {
      const descriptor = STEP_DESCRIPTORS.find((d) => d.id === action.payload);
      if (!descriptor || !descriptor.isRelevant(state)) return state;
      if (descriptor.id === 1) {
        return { ...INITIAL_STATE };
      }
      const field = STEP_TO_FIELD[descriptor.id];
      if (!field) {
        return { ...INITIAL_STATE };
      }
      const cleared = clearAfterField(state, field);
      return { ...cleared, step: descriptor.id };
    }
    case 'HYDRATE': {
      return sanitizeHydratedState({ ...state, ...action.payload });
    }
    default:
      return state;
  }
}

function getDescriptor(step: QuotesStep) {
  return STEP_DESCRIPTORS.find((descriptor) => descriptor.id === step);
}

function getFieldValue(state: QuotesState, field: StepField) {
  return (state as Pick<QuotesState, StepField>)[field];
}

function hasFieldValue(state: QuotesState, field: StepField) {
  const value = getFieldValue(state, field);
  return value !== null && value !== undefined;
}

function getStepError(state: QuotesState): string | null {
  const descriptor = getDescriptor(state.step);
  if (!descriptor) return null;
  if (!descriptor.isRelevant(state)) return 'guards.stepNotRelevant';
  const deps = descriptor.dependsOn(state);
  for (const dep of deps) {
    if (!hasFieldValue(state, dep)) {
      return `guards.${dep}Missing`;
    }
  }
  return null;
}

function getBreadcrumbs(state: QuotesState) {
  return STEP_DESCRIPTORS.filter((descriptor) => descriptor.id < state.step)
    .filter((descriptor) => descriptor.isRelevant(state) && hasFieldValue(state, descriptor.field))
    .map((descriptor) => ({
      key: descriptor.field,
      toStep: descriptor.id,
      labelKey: descriptor.labelKey,
    }));
}

function sanitizeHydratedState(state: QuotesState): QuotesState {
  const next = { ...state } as QuotesState;
  pruneIncompatibleFilter(next);

  for (const descriptor of STEP_DESCRIPTORS) {
    if (!descriptor.isRelevant(next)) continue;
    const deps = descriptor.dependsOn(next);
    const missingDep = deps.find((dep) => !hasFieldValue(next, dep));
    if (missingDep) {
      const cleared = clearAfterField(next, missingDep);
      const fallbackStep = FIELD_TO_STEP[missingDep] ?? descriptor.id;
      return { ...cleared, step: fallbackStep };
    }
    if (!hasFieldValue(next, descriptor.field)) {
      const cleared = clearAfterField(next, descriptor.field);
      return { ...cleared, step: descriptor.id };
    }
  }

  const currentDescriptor = getDescriptor(next.step);
  if (currentDescriptor && !currentDescriptor.isRelevant(next)) {
    const lastRelevant = STEP_DESCRIPTORS.filter((d) => d.isRelevant(next)).at(-1);
    if (lastRelevant) {
      return { ...next, step: lastRelevant.id };
    }
  }

  return next;
}

const STORAGE_PREFIX = `${SCOPE_KEY}.flow`;

async function loadPersistedState(key: string): Promise<QuotesState | null> {
  try {
    const payload = await AsyncStorage.getItem(key);
    if (!payload) return null;
    const parsed = JSON.parse(payload);
    return {
      ...INITIAL_STATE,
      ...parsed,
      memories: {
        positionByTeam: parsed.memories?.positionByTeam ?? {},
        filterByScope: parsed.memories?.filterByScope ?? {},
      },
    } satisfies QuotesState;
  } catch {
    return null;
  }
}

async function persistState(key: string, state: QuotesState) {
  try {
    await AsyncStorage.setItem(
      key,
      JSON.stringify({
        ...state,
        memories: state.memories,
      }),
    );
  } catch {
    // no-op
  }
}

type UseQuotesFlowOptions = {
  leagueId?: string;
  persistSession?: boolean;
};

export function useQuotesFlow(options?: UseQuotesFlowOptions) {
  const [state, dispatch] = React.useReducer(quotesFlowReducer, INITIAL_STATE);
  const [isHydrated, setIsHydrated] = React.useState(!options?.persistSession);

  React.useEffect(() => {
    if (!options?.persistSession || !options.leagueId) return;
    const key = `${STORAGE_PREFIX}:${options.leagueId}`;
    let mounted = true;
    loadPersistedState(key).then((persisted) => {
      if (!mounted) return;
      if (persisted) {
        dispatch({ type: 'HYDRATE', payload: persisted });
      }
      setIsHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, [options?.persistSession, options?.leagueId]);

  React.useEffect(() => {
    if (!options?.persistSession || !options.leagueId) return;
    if (!isHydrated) return;
    const key = `${STORAGE_PREFIX}:${options.leagueId}`;
    persistState(key, state);
  }, [isHydrated, options?.persistSession, options?.leagueId, state]);

  const actions = React.useMemo(
    () => ({
      selectMatch: (match: MatchSummary) => dispatch({ type: 'SELECT_MATCH', payload: match }),
      selectCategory: (category: Category) =>
        dispatch({ type: 'SELECT_CATEGORY', payload: category }),
      selectTeam: (team: TeamSummary) => dispatch({ type: 'SELECT_TEAM', payload: team }),
      selectPlayer: (player: PlayerSummary) => dispatch({ type: 'SELECT_PLAYER', payload: player }),
      selectStat: (stat: QuotesStatKey) => dispatch({ type: 'SELECT_STAT', payload: stat }),
      selectBetType: (betType: BetType) => dispatch({ type: 'SELECT_BET_TYPE', payload: betType }),
      setFilter: (filter: QuoteFilter | null) => dispatch({ type: 'SET_FILTER', payload: filter }),
      setPositionFilter: (bucket: PositionBucket | null) =>
        dispatch({ type: 'SET_POSITION_FILTER', payload: bucket }),
      resetAll: () => dispatch({ type: 'RESET_ALL' }),
    }),
    [],
  );

  const resetToStep = React.useCallback((step: QuotesStep) => {
    dispatch({ type: 'RESET_TO_STEP', payload: step });
  }, []);

  const breadcrumbs = React.useMemo(() => getBreadcrumbs(state), [state]);
  const currentStepConfig = React.useMemo(() => getDescriptor(state.step), [state.step]);
  const guardsError = React.useMemo(() => getStepError(state), [state]);
  const canProceed = !guardsError;
  const availableFilters = React.useMemo(() => getFiltersForContext(state), [state]);

  return {
    state,
    isHydrated,
    actions,
    resetToStep,
    breadcrumbs,
    canProceed,
    getStepError: () => guardsError,
    currentStepConfig,
    availableFilters,
  } as const;
}

export { INITIAL_STATE as QUOTES_FLOW_INITIAL_STATE, quotesFlowReducer };
