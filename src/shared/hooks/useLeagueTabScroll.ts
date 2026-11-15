import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import {
  cancelAnimation,
  useAnimatedScrollHandler,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import {
  advanceLeagueCollapse,
  canRevealLeagueHeader,
  COLLAPSE_DISTANCE,
  MAX_HEADER_VIEWPORT_DELTA,
  TOP_REVEAL_OFFSET,
} from './leagueScrollPolicy';

export type LeagueScrollBridge = {
  progress: SharedValue<number>;
  reduceMotion: SharedValue<boolean>;
  settling: SharedValue<boolean>;
  settleTarget: SharedValue<number | null>;
  settleGeneration: SharedValue<number>;
  focused: SharedValue<boolean>;
  offset: SharedValue<number>;
  previousOffset: SharedValue<number>;
  maxOffset: SharedValue<number>;
  suppressExpansion: SharedValue<boolean>;
  allowTopReveal: SharedValue<boolean | null>;
  interacting: SharedValue<boolean>;
  contentHeight: SharedValue<number | null>;
  viewportHeight: SharedValue<number | null>;
};
export type LeagueScrollWorkletState = LeagueScrollBridge;
type LeagueHeaderAnimationState = Pick<
  LeagueScrollBridge,
  'progress' | 'reduceMotion' | 'settling' | 'settleTarget' | 'settleGeneration'
>;

export const LeagueTabScrollContext = createContext<LeagueScrollBridge | null>(null);

function animateHeaderTo(state: LeagueHeaderAnimationState, target: number) {
  'worklet';
  if (state.settling.value && state.settleTarget.value === target) return;
  if (state.reduceMotion.value || Math.abs(state.progress.value - target) < 0.001) {
    if (state.settling.value) {
      state.settleGeneration.value += 1;
      cancelAnimation(state.progress);
      state.settling.value = false;
      state.settleTarget.value = null;
    }
    state.progress.value = target;
    return;
  }
  const generation = state.settleGeneration.value + 1;
  state.settleGeneration.value = generation;
  if (state.settling.value) cancelAnimation(state.progress);
  state.settling.value = true;
  state.settleTarget.value = target;
  state.progress.value = withTiming(target, { duration: 180 }, (finished) => {
    if (finished && state.settleGeneration.value === generation) {
      state.settling.value = false;
      state.settleTarget.value = null;
    }
  });
}

export type LeagueScrollEvent = {
  contentOffset: { y: number };
  contentSize: { height: number };
  layoutMeasurement: { height: number };
};
export type LeagueScrollEventContext = { interacting: boolean; bottomBounce: boolean };

export function applyLeagueScrollEvent(
  state: LeagueScrollWorkletState,
  event: LeagueScrollEvent,
  context: LeagueScrollEventContext,
) {
  'worklet';
  if (!state.focused.value) return;
  const { contentOffset, contentSize, layoutMeasurement } = event;
  const offset = Math.max(0, contentOffset.y);
  const maxOffset = Math.max(0, contentSize.height - layoutMeasurement.height);
  const contentChanged =
    state.contentHeight.value !== null && Math.abs(state.contentHeight.value - contentSize.height) > 1;
  const surfaceResized =
    state.viewportHeight.value !== null &&
    Math.abs(state.viewportHeight.value - layoutMeasurement.height) > MAX_HEADER_VIEWPORT_DELTA;
  const previous = state.previousOffset.value;
  state.previousOffset.value = offset;
  state.contentHeight.value = contentSize.height;
  state.viewportHeight.value = layoutMeasurement.height;

  if (offset > COLLAPSE_DISTANCE) {
    state.allowTopReveal.value = canRevealLeagueHeader(maxOffset);
  } else if (contentChanged || surfaceResized) {
    state.allowTopReveal.value = canRevealLeagueHeader(
      Math.max(0, maxOffset - MAX_HEADER_VIEWPORT_DELTA),
    );
  } else if (state.allowTopReveal.value === null) {
    state.allowTopReveal.value = canRevealLeagueHeader(
      Math.max(0, maxOffset - MAX_HEADER_VIEWPORT_DELTA),
    );
  }

  if (contentOffset.y > maxOffset + 2) context.bottomBounce = true;
  if (context.bottomBounce) state.suppressExpansion.value = true;
  state.offset.value = offset;
  state.maxOffset.value = maxOffset;

  if (state.suppressExpansion.value && offset > TOP_REVEAL_OFFSET) return;
  const allowTopReveal = state.allowTopReveal.value ?? false;
  if (
    !context.interacting &&
    offset > TOP_REVEAL_OFFSET &&
    !(allowTopReveal && offset <= COLLAPSE_DISTANCE)
  ) return;
  if (
    offset <= TOP_REVEAL_OFFSET &&
    state.settling.value &&
    state.settleTarget.value === 0
  ) return;

  if (state.settling.value) {
    state.settleGeneration.value += 1;
    state.settling.value = false;
    state.settleTarget.value = null;
    cancelAnimation(state.progress);
  }
  if (offset <= TOP_REVEAL_OFFSET && !allowTopReveal) {
    animateHeaderTo(state, 0);
    return;
  }

  const next = advanceLeagueCollapse(previous, offset, state.progress.value, allowTopReveal);
  state.progress.value = state.reduceMotion.value ? (next >= 0.5 ? 1 : 0) : next;
}

/** Attach to the owned vertical surface, never to nested horizontal carousels. */
export function useLeagueTabScroll() {
  const bridge = useContext(LeagueTabScrollContext);
  const state = useMemo<LeagueScrollWorkletState | null>(() => {
    if (!bridge) return null;
    return {
      progress: bridge.progress,
      reduceMotion: bridge.reduceMotion,
      settling: bridge.settling,
      settleTarget: bridge.settleTarget,
      settleGeneration: bridge.settleGeneration,
      focused: bridge.focused,
      offset: bridge.offset,
      previousOffset: bridge.previousOffset,
      maxOffset: bridge.maxOffset,
      suppressExpansion: bridge.suppressExpansion,
      allowTopReveal: bridge.allowTopReveal,
      interacting: bridge.interacting,
      contentHeight: bridge.contentHeight,
      viewportHeight: bridge.viewportHeight,
    };
  }, [bridge]);
  const pendingSettle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestSettleGeneration = useRef(0);
  const cancelPendingSettle = useCallback((generation?: number) => {
    if (generation !== undefined) {
      if (generation < latestSettleGeneration.current) return;
      latestSettleGeneration.current = generation;
    }
    if (pendingSettle.current) clearTimeout(pendingSettle.current);
    pendingSettle.current = null;
  }, []);
  const scheduleSettle = useCallback((expectedGeneration: number) => {
    if (expectedGeneration < latestSettleGeneration.current) return;
    latestSettleGeneration.current = expectedGeneration;
    cancelPendingSettle();
    pendingSettle.current = setTimeout(() => {
      if (!state) return;
      scheduleOnUI(
        (
          focused: SharedValue<boolean>,
          currentGeneration: SharedValue<number>,
          offsetValue: SharedValue<number>,
          allowTopRevealValue: SharedValue<boolean | null>,
          reduceMotion: SharedValue<boolean>,
          progress: SharedValue<number>,
          settling: SharedValue<boolean>,
          settleTarget: SharedValue<number | null>,
          animationGeneration: SharedValue<number>,
          expectedGeneration: number,
        ) => {
          'worklet';
          if (!focused.value || currentGeneration.value !== expectedGeneration) return;
          let target: number | null = null;
          if (offsetValue.value <= TOP_REVEAL_OFFSET) target = 0;
          else if (!(allowTopRevealValue.value && offsetValue.value <= COLLAPSE_DISTANCE)) {
            target = 1;
          }
          if (target === null) return;
          const animationState: LeagueHeaderAnimationState = {
            progress,
            reduceMotion,
            settling,
            settleTarget,
            settleGeneration: animationGeneration,
          };
          animateHeaderTo(animationState, target);
        },
        state.focused,
        state.settleGeneration,
        state.offset,
        state.allowTopReveal,
        state.reduceMotion,
        state.progress,
        state.settling,
        state.settleTarget,
        state.settleGeneration,
        expectedGeneration,
      );
    }, 100);
  }, [cancelPendingSettle, state]);
  useEffect(() => cancelPendingSettle, [cancelPendingSettle]);

  const onScroll = useAnimatedScrollHandler<{
    interacting: boolean;
    bottomBounce: boolean;
  }>({
    onBeginDrag: (_event, context) => {
      if (!state || !state.focused.value) return;
      context.interacting = true;
      context.bottomBounce = false;
      state.interacting.value = true;
      state.suppressExpansion.value = false;
      state.settleGeneration.value += 1;
      state.settling.value = false;
      state.settleTarget.value = null;
      cancelAnimation(state.progress);
      scheduleOnRN(cancelPendingSettle, state.settleGeneration.value);
    },
    onMomentumBegin: (_event, context) => {
      if (!state || !state.focused.value) return;
      context.interacting = true;
      state.interacting.value = true;
      state.settleGeneration.value += 1;
      scheduleOnRN(cancelPendingSettle, state.settleGeneration.value);
    },
    onEndDrag: (_event, context) => {
      if (!state || !state.focused.value) return;
      context.interacting = false;
      state.interacting.value = false;
      state.settleGeneration.value += 1;
      const expectedGeneration = state.settleGeneration.value;
      scheduleOnRN(scheduleSettle, expectedGeneration);
    },
    onMomentumEnd: (_event, context) => {
      if (!state || !state.focused.value) return;
      context.interacting = false;
      state.interacting.value = false;
      state.settleGeneration.value += 1;
      const expectedGeneration = state.settleGeneration.value;
      scheduleOnRN(scheduleSettle, expectedGeneration);
    },
    onScroll: (event, context) => {
      if (!state) return;
      applyLeagueScrollEvent(state, event, context);
    },
  });

  return state ? { onScroll, scrollEventThrottle: 16 } : {};
}

export { canRevealLeagueHeader } from './leagueScrollPolicy';
