// File: src/modules/leagues/quotes/hooks/useQuotesFlow.ts
// Descrizione: Stato del flusso Quotes a 3 card (match, categoria, mercato).
// Responsabilità: Gestire selezioni, reset cascata, riapertura card e persistenza opzionale.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as React from 'react';

import { logger } from '@/core/logger/logger';
import { runBestEffort, withBestEffortFallback } from '@/core/utils/bestEffort';

import type { Category } from '../constants/domain';
import { SCOPE_KEY } from '../constants/scope';
import type { Fixture, Market } from '../services/schemas';

export type QuotesCardId = 'match' | 'category' | 'market';

type MatchSummary = Pick<Fixture, 'id' | 'home_team' | 'away_team'>;
type MarketSummary = Pick<Market, 'id' | 'name' | 'developer_name'>;

export type QuotesState = {
  activeCard: QuotesCardId | null;
  match: MatchSummary | null;
  category: Category | null;
  market: MarketSummary | null;
};

type QuotesAction =
  | { type: 'SELECT_MATCH'; payload: MatchSummary }
  | { type: 'SELECT_CATEGORY'; payload: Category }
  | { type: 'SELECT_MARKET'; payload: MarketSummary }
  | { type: 'OPEN_CARD'; payload: QuotesCardId }
  | { type: 'RESET_ALL' }
  | { type: 'SANITIZE'; payload: { availableMatchIds?: string[]; availableMarketIds?: string[] } }
  | { type: 'HYDRATE'; payload: QuotesState };

const INITIAL_STATE: QuotesState = {
  activeCard: 'match',
  match: null,
  category: null,
  market: null,
};

const CARD_ORDER: ReadonlyArray<QuotesCardId> = ['match', 'category', 'market'];

function canOpenCard(state: QuotesState, card: QuotesCardId): boolean {
  if (card === 'match') return true;
  if (card === 'category') return Boolean(state.match);
  return Boolean(state.match && state.category);
}

function sanitizeState(input: QuotesState): QuotesState {
  const next: QuotesState = { ...input };

  if (!next.match) {
    next.market = null;
    next.activeCard = 'match';
    return next;
  }

  if (!next.category) {
    next.market = null;
    if (!next.activeCard || !canOpenCard(next, next.activeCard)) next.activeCard = 'category';
    return next;
  }

  if (!next.market) {
    if (!next.activeCard || !canOpenCard(next, next.activeCard)) next.activeCard = 'market';
    return next;
  }

  if (next.activeCard && !canOpenCard(next, next.activeCard)) {
    next.activeCard = 'market';
  }

  return next;
}

function quotesFlowReducer(state: QuotesState, action: QuotesAction): QuotesState {
  switch (action.type) {
    case 'SELECT_MATCH': {
      const hasChanged = state.match?.id !== action.payload.id;
      const next: QuotesState = {
        ...state,
        match: action.payload,
        activeCard: 'category',
      };
      if (hasChanged) next.market = null;
      return sanitizeState(next);
    }
    case 'SELECT_CATEGORY': {
      if (!state.match) return state;
      const hasChanged = state.category !== action.payload;
      const next: QuotesState = {
        ...state,
        category: action.payload,
        activeCard: 'market',
      };
      if (hasChanged) next.market = null;
      return sanitizeState(next);
    }
    case 'SELECT_MARKET': {
      if (!state.match || !state.category) return state;
      return sanitizeState({
        ...state,
        market: action.payload,
        activeCard: null,
      });
    }
    case 'OPEN_CARD': {
      if (!canOpenCard(state, action.payload)) return state;
      return { ...state, activeCard: action.payload };
    }
    case 'SANITIZE': {
      const availableMatchIds = new Set(action.payload.availableMatchIds ?? []);
      const availableMarketIds = new Set(action.payload.availableMarketIds ?? []);
      const next: QuotesState = { ...state };

      if (next.match && availableMatchIds.size > 0 && !availableMatchIds.has(next.match.id)) {
        next.match = null;
        next.market = null;
      }

      if (next.market && availableMarketIds.size > 0 && !availableMarketIds.has(next.market.id)) {
        next.market = null;
      }

      return sanitizeState(next);
    }
    case 'HYDRATE': {
      return sanitizeState({ ...INITIAL_STATE, ...action.payload });
    }
    case 'RESET_ALL':
      return { ...INITIAL_STATE };
    default:
      return state;
  }
}

const STORAGE_PREFIX = `${SCOPE_KEY}.flow.v2`;

function buildStorageKey(leagueId?: string, seasonId?: string | number | null | undefined) {
  if (!leagueId) return null;
  const normalizedSeason =
    seasonId === null || seasonId === undefined || seasonId === '' ? null : String(seasonId);
  if (!normalizedSeason) return `${STORAGE_PREFIX}:${leagueId}`;
  return `${STORAGE_PREFIX}:${leagueId}:season:${normalizedSeason}`;
}

async function loadPersistedState(key: string): Promise<QuotesState | null> {
  return withBestEffortFallback(
    async () => {
      const payload = await AsyncStorage.getItem(key);
      if (!payload) return null;
      const parsed = JSON.parse(payload) as Partial<QuotesState>;
      return sanitizeState({
        ...INITIAL_STATE,
        ...parsed,
      });
    },
    {
      fallback: null,
      onFailure: (error) => {
        logger.warn('leagues.quotes.flow.load_failed', { error, key });
      },
    },
  );
}

async function persistState(key: string, state: QuotesState) {
  await runBestEffort(
    async () => {
      await AsyncStorage.setItem(key, JSON.stringify(state));
    },
    (error) => {
      logger.warn('leagues.quotes.flow.save_failed', { error, key });
    },
  );
}

type UseQuotesFlowOptions = {
  leagueId?: string;
  persistSession?: boolean;
  seasonId?: string | number | null | undefined;
};

export function useQuotesFlow(options?: UseQuotesFlowOptions) {
  const [state, dispatch] = React.useReducer(quotesFlowReducer, INITIAL_STATE);
  const [isHydrated, setIsHydrated] = React.useState(!options?.persistSession);
  const storageKey = React.useMemo(
    () => buildStorageKey(options?.leagueId, options?.seasonId),
    [options?.leagueId, options?.seasonId],
  );

  React.useEffect(() => {
    if (!options?.persistSession) {
      setIsHydrated(true);
      return;
    }

    dispatch({ type: 'RESET_ALL' });

    if (!storageKey) {
      setIsHydrated(true);
      return;
    }

    setIsHydrated(false);
    let mounted = true;

    void (async () => {
      const persisted = await loadPersistedState(storageKey);
      if (!mounted) return;
      if (persisted) {
        dispatch({ type: 'HYDRATE', payload: persisted });
      }
      setIsHydrated(true);
    })();

    return () => {
      mounted = false;
    };
  }, [options?.persistSession, storageKey]);

  React.useEffect(() => {
    if (!options?.persistSession || !storageKey || !isHydrated) return;
    persistState(storageKey, state);
  }, [isHydrated, options?.persistSession, state, storageKey]);

  const actions = React.useMemo(
    () => ({
      selectMatch: (match: MatchSummary) => dispatch({ type: 'SELECT_MATCH', payload: match }),
      selectCategory: (category: Category) =>
        dispatch({ type: 'SELECT_CATEGORY', payload: category }),
      selectMarket: (market: MarketSummary) => dispatch({ type: 'SELECT_MARKET', payload: market }),
      openCard: (card: QuotesCardId) => dispatch({ type: 'OPEN_CARD', payload: card }),
      sanitizeSelections: (payload: {
        availableMatchIds?: string[];
        availableMarketIds?: string[];
      }) => dispatch({ type: 'SANITIZE', payload }),
      resetAll: () => dispatch({ type: 'RESET_ALL' }),
    }),
    [],
  );

  const cards = React.useMemo(
    () =>
      CARD_ORDER.map((card) => {
        const enabled = canOpenCard(state, card);
        const completed =
          card === 'match'
            ? Boolean(state.match)
            : card === 'category'
              ? Boolean(state.category)
              : Boolean(state.market);
        return {
          id: card,
          enabled,
          completed,
          active: state.activeCard === card,
        };
      }),
    [state],
  );

  const summaries = React.useMemo(() => {
    const matchLabel = state.match
      ? `${state.match.home_team?.name ?? '—'} vs ${state.match.away_team?.name ?? '—'}`
      : null;

    return {
      match: matchLabel,
      category: state.category,
      market: state.market?.name ?? null,
    } as const;
  }, [state.category, state.market?.name, state.match]);

  return {
    state,
    isHydrated,
    actions,
    cards,
    summaries,
  } as const;
}

export { INITIAL_STATE as QUOTES_FLOW_INITIAL_STATE, quotesFlowReducer };
