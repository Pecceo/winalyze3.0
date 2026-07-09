// File: src/modules/homepage/duels/hooks/useCompareFlow.ts
// Descrizione: Hook che incapsula lo stato e la logica del wizard a 5 step.
// Responsabilità: Gestire step correnti, selezioni e reset coerenti.
// Utilizzo: Usato dalla Screen principale del modulo.

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useReducer, useRef } from 'react';

import { track } from '@/src/core/analytics';

import { DUELS_SCOPE } from '../constants/scope';
// SECTION: Tipi dominio importati
import { STALE_TEAMS_MS } from '../constants/timing';
import { fetchTeamsByLeague } from '../services/queries';
import { duelsQueryKeys } from '../services/queryKeys';
import { League, Team } from '../services/schemas';

// Mappa nominale degli step per leggibilità (EX-CT-12)
export const STEP = {
  HomeLeague: 1,
  HomeTeam: 2,
  AwayLeague: 3,
  AwayTeam: 4,
  Summary: 5,
} as const;
export type CompareStep = (typeof STEP)[keyof typeof STEP];

interface State {
  currentStep: CompareStep;
  homeLeague: League | null;
  homeTeam: Team | null;
  awayLeague: League | null;
  awayTeam: Team | null;
}

const initialState: State = {
  currentStep: STEP.HomeLeague,
  homeLeague: null,
  homeTeam: null,
  awayLeague: null,
  awayTeam: null,
};

// Azioni tipizzate (EX-CT-09)
type Action =
  | { type: 'SELECT_HOME_LEAGUE'; league: League }
  | { type: 'SELECT_HOME_TEAM'; team: Team }
  | { type: 'SELECT_AWAY_LEAGUE'; league: League }
  | { type: 'SELECT_AWAY_TEAM'; team: Team }
  | { type: 'NEXT' }
  | { type: 'PREV' }
  | { type: 'GOTO'; step: CompareStep }
  | { type: 'SWAP_TEAMS' }
  | { type: 'RESET_ALL' };

// Invarianti avanzamento (EX-CT-05):
function canAdvanceTo(step: CompareStep, state: State): boolean {
  switch (step) {
    case STEP.HomeLeague:
      return true;
    case STEP.HomeTeam:
      return state.homeLeague !== null;
    case STEP.AwayLeague:
      return state.homeLeague !== null && state.homeTeam !== null;
    case STEP.AwayTeam:
      return state.homeLeague !== null && state.homeTeam !== null && state.awayLeague !== null;
    case STEP.Summary:
      return (
        state.homeLeague !== null &&
        state.homeTeam !== null &&
        state.awayLeague !== null &&
        state.awayTeam !== null
      );
    default:
      return false;
  }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SELECT_HOME_LEAGUE': {
      // Se la lega è la stessa, avanza allo step successivo senza resettare selezioni.
      if (state.homeLeague && state.homeLeague.id === action.league.id) {
        return {
          ...state,
          currentStep: STEP.HomeTeam,
        };
      }
      // Reset a cascata (EX-CT-07)
      return {
        currentStep: STEP.HomeTeam,
        homeLeague: action.league,
        homeTeam: null,
        awayLeague: null,
        awayTeam: null,
      };
    }
    case 'SELECT_HOME_TEAM': {
      if (!state.homeLeague) return state; // invariant
      if (state.homeTeam && state.homeTeam.id === action.team.id) {
        return {
          ...state,
          currentStep: STEP.AwayLeague,
        };
      }
      return {
        ...state,
        homeTeam: action.team,
        currentStep: STEP.AwayLeague,
      };
    }
    case 'SELECT_AWAY_LEAGUE': {
      if (!state.homeLeague || !state.homeTeam) return state; // invariant
      if (state.awayLeague && state.awayLeague.id === action.league.id) {
        return {
          ...state,
          currentStep: STEP.AwayTeam,
        };
      }
      return {
        ...state,
        awayLeague: action.league,
        awayTeam: null,
        currentStep: STEP.AwayTeam,
      };
    }
    case 'SELECT_AWAY_TEAM': {
      if (!state.awayLeague || !state.homeTeam || !state.homeLeague) return state; // invariant
      if (state.awayTeam && state.awayTeam.id === action.team.id) {
        return {
          ...state,
          currentStep: STEP.Summary,
        };
      }
      return {
        ...state,
        awayTeam: action.team,
        currentStep: STEP.Summary,
      };
    }
    case 'NEXT': {
      const target = (state.currentStep + 1) as CompareStep;
      if (target > STEP.Summary) return state;
      if (!canAdvanceTo(target, state)) return state; // invariant guard
      return { ...state, currentStep: target };
    }
    case 'PREV': {
      const target = (state.currentStep - 1) as CompareStep;
      if (target < STEP.HomeLeague) return state;
      return { ...state, currentStep: target };
    }
    case 'GOTO': {
      if (!canAdvanceTo(action.step, state)) return state;
      return { ...state, currentStep: action.step };
    }
    case 'SWAP_TEAMS': {
      // Swap solo se completo (EX-CT-11)
      if (!canAdvanceTo(STEP.Summary, state)) return state;
      return {
        currentStep: STEP.Summary,
        homeLeague: state.awayLeague,
        homeTeam: state.awayTeam,
        awayLeague: state.homeLeague,
        awayTeam: state.homeTeam,
      };
    }
    case 'RESET_ALL': {
      return { ...initialState };
    }
    default:
      return state;
  }
}

// Derivati API (EX-CT-10)
function getNextDisabledReason(state: State): string | null {
  const nextStep = (state.currentStep + 1) as CompareStep;
  if (nextStep > STEP.Summary) return null;
  if (canAdvanceTo(nextStep, state)) return null;
  switch (nextStep) {
    case STEP.HomeTeam:
      return 'wizard.need.homeLeague';
    case STEP.AwayLeague:
      return 'wizard.need.homeTeam';
    case STEP.AwayTeam:
      return 'wizard.need.awayLeague';
    case STEP.Summary:
      return 'wizard.need.awayTeam';
    default:
      return 'wizard.step.invalid';
  }
}

export function useCompareFlow() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const prevStepRef = useRef<CompareStep>(state.currentStep);

  // Tracciamento eventi step change (EX-CT-13)
  useEffect(() => {
    if (prevStepRef.current !== state.currentStep) {
      track('Duels.Step.Changed', {
        from: prevStepRef.current,
        to: state.currentStep,
      });
      prevStepRef.current = state.currentStep;
    }
  }, [state.currentStep]);

  // Helpers selection con tracking (EX-CT-13)
  const queryClient = useQueryClient();
  const selectHomeLeague = useCallback(
    (league: League) => {
      track('Duels.Select.HomeLeague', { leagueId: league.id });
      dispatch({ type: 'SELECT_HOME_LEAGUE', league });
      // Prefetch di squadre per lato away nella stessa lega (miglioria prefetch)
      queryClient
        .prefetchQuery({
          queryKey: duelsQueryKeys.teams.byLeague(league.id, league.seasonId, 'away'),
          queryFn: () => fetchTeamsByLeague(league.id, { seasonId: league.seasonId }),
          staleTime: STALE_TEAMS_MS,
        })
        .catch(() => {
          /* ignoriamo errori di prefetch */
        });
    },
    [queryClient],
  );
  const selectHomeTeam = useCallback((team: Team) => {
    track('Duels.Select.HomeTeam', { teamId: team.id });
    dispatch({ type: 'SELECT_HOME_TEAM', team });
  }, []);
  const selectAwayLeague = useCallback((league: League) => {
    track('Duels.Select.AwayLeague', { leagueId: league.id });
    dispatch({ type: 'SELECT_AWAY_LEAGUE', league });
  }, []);
  const selectAwayTeam = useCallback((team: Team) => {
    track('Duels.Select.AwayTeam', { teamId: team.id });
    dispatch({ type: 'SELECT_AWAY_TEAM', team });
  }, []);

  const next = useCallback(() => dispatch({ type: 'NEXT' }), []);
  const prev = useCallback(() => dispatch({ type: 'PREV' }), []);
  const goTo = useCallback((step: CompareStep) => dispatch({ type: 'GOTO', step }), []);
  const resetAll = useCallback(() => dispatch({ type: 'RESET_ALL' }), []);
  const swapTeams = useCallback(() => dispatch({ type: 'SWAP_TEAMS' }), []);

  const canPrev = state.currentStep > STEP.HomeLeague;
  const nextDisabledReason = getNextDisabledReason(state);
  const canNext = nextDisabledReason === null && state.currentStep < STEP.Summary;
  const isComplete = canAdvanceTo(STEP.Summary, state);

  return {
    currentStep: state.currentStep,
    homeLeague: state.homeLeague,
    homeTeam: state.homeTeam,
    awayLeague: state.awayLeague,
    awayTeam: state.awayTeam,
    // API azioni
    selectHomeLeague,
    selectHomeTeam,
    selectAwayLeague,
    selectAwayTeam,
    next,
    prev,
    goTo,
    resetAll,
    swapTeams,
    // Derivati
    canNext,
    canPrev,
    nextDisabledReason,
    isComplete,
    STEP,
    SCOPE: DUELS_SCOPE,
  };
}
