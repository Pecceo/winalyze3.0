import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import {
  verifyTeamContext,
  type PreparedDuel,
  type Side,
  type TeamContext,
  type Validation,
} from '../services/preparation';

export type BrowseContext = { filter: 'all' | 'favorites' | 'leagues'; leagueId?: number };
export type Slot = {
  team: TeamContext | null;
  status: 'empty' | 'verifying' | Validation['status'];
  reason?: Validation['reason'];
};
type State = {
  revision: number;
  home: Slot;
  away: Slot;
  browsing: Record<Side, BrowseContext>;
  busy: boolean;
  feedback: 'none' | 'prepared' | 'failed' | 'unavailable';
  prepared: PreparedDuel | null;
};
const empty = (): Slot => ({ team: null, status: 'empty' });
const initial = (): State => ({
  revision: 0,
  home: empty(),
  away: empty(),
  browsing: { home: { filter: 'all' }, away: { filter: 'all' } },
  busy: false,
  feedback: 'none',
  prepared: null,
});
const other = (side: Side): Side => (side === 'home' ? 'away' : 'home');

// Runtime only: deliberately absent from AsyncStorage and the persisted query cache.
export function createDuelSession(verify = verifyTeamContext) {
  let state = initial();
  const listeners = new Set<() => void>();
  const versions = { home: 0, away: 0 };
  let pairVersion = 0;
  const publish = (next: State) => {
    state = { ...next, revision: pairVersion };
    listeners.forEach((fn) => fn());
  };
  const invalidate = () => {
    pairVersion++;
  };
  const validate = async (side: Side, team: TeamContext, replace: boolean) => {
    const previous = state[side];
    const version = ++versions[side];
    invalidate();
    publish({
      ...state,
      [side]: { ...state[side], status: 'verifying' },
      prepared: null,
      feedback: 'none',
    });
    let result: Validation;
    try {
      result = await verify(team);
    } catch {
      result = { status: 'unverifiable', reason: 'network' };
    }
    if (version !== versions[side]) return;
    if (replace && (result.status !== 'valid' || state[other(side)].team?.teamId === team.teamId)) {
      // An attempted replacement cannot destroy the previous selection.
      publish({
        ...state,
        [side]: previous,
        feedback: 'failed',
      });
      return result;
    }
    publish({
      ...state,
      [side]: { team: { ...team, verifiedAt: new Date().toISOString() }, ...result },
    });
    return result;
  };
  return {
    getSnapshot: () => state,
    subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    choose: async (side: Side, team: TeamContext) => {
      if (state.busy || state[other(side)].team?.teamId === team.teamId) return;
      return validate(side, team, true);
    },
    refresh: async () => {
      if (state.busy) return;
      await Promise.all(
        (['home', 'away'] as const).map((side) => {
          const team = state[side].team;
          return team ? validate(side, team, false) : undefined;
        }),
      );
    },
    browse: (side: Side, context: BrowseContext) =>
      publish({ ...state, browsing: { ...state.browsing, [side]: context } }),
    remove: (side: Side) => {
      if (state.busy) return;
      versions[side]++;
      invalidate();
      publish({ ...state, [side]: empty(), prepared: null, feedback: 'none' });
    },
    swap: () => {
      if (state.busy) return;
      versions.home++;
      versions.away++;
      invalidate();
      const settle = (slot: Slot): Slot =>
        slot.status === 'verifying'
          ? slot.team
            ? { ...slot, status: 'unverifiable', reason: 'seasonUnverified' }
            : empty()
          : slot;
      publish({
        ...state,
        home: settle(state.away),
        away: settle(state.home),
        prepared: null,
        feedback: 'none',
      });
    },
    reset: () => {
      if (state.busy) return;
      versions.home++;
      versions.away++;
      invalidate();
      publish(initial());
    },
    prepare: async (deliver?: (duel: PreparedDuel) => Promise<void>) => {
      if (!canPrepare(state)) return;
      invalidate();
      const home = state.home.team!,
        away = state.away.team!;
      const version = pairVersion;
      publish({ ...state, busy: true, feedback: 'none', prepared: null });
      try {
        const [h, a] = await Promise.all([verify(home), verify(away)]);
        if (version !== pairVersion) return;
        if (h.status !== 'valid' || a.status !== 'valid') {
          publish({
            ...state,
            home: { team: home, ...h },
            away: { team: away, ...a },
            busy: false,
            feedback: 'failed',
          });
          return;
        }
        const preparedAt = new Date().toISOString();
        const duel: PreparedDuel = {
          kind: 'free-duel',
          preparedAt,
          home: {
            ...home,
            verifiedAt: preparedAt,
            side: 'home',
            validation: 'verified-current-domestic-membership',
          },
          away: {
            ...away,
            verifiedAt: preparedAt,
            side: 'away',
            validation: 'verified-current-domestic-membership',
          },
        };
        if (deliver) await deliver(duel);
        publish({
          ...state,
          busy: false,
          prepared: duel,
          feedback: deliver ? 'prepared' : 'unavailable',
        });
      } catch {
        publish({ ...state, busy: false, feedback: 'failed' });
      }
    },
  };
}

export function canPrepare(state: Pick<State, 'home' | 'away' | 'busy'>) {
  return (
    !state.busy &&
    state.home.status === 'valid' &&
    state.away.status === 'valid' &&
    !!state.home.team &&
    !!state.away.team &&
    state.home.team.teamId !== state.away.team.teamId
  );
}

const session = createDuelSession();
export function useDuelPreparation() {
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  useFocusEffect(
    useCallback(() => {
      void session.refresh();
    }, []),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void session.refresh();
    });
    return () => subscription.remove();
  }, []);
  return { state, session, ready: canPrepare(state) };
}
