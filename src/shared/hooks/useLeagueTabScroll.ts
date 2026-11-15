import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

const TOP_REVEAL_DISTANCE = 96;
// 52dp top bar + 32dp logo size change + 28dp vertical padding change.
const MAX_HEADER_VIEWPORT_DELTA = 112;
const MIN_REVEAL_SCROLL_RANGE =
  TOP_REVEAL_DISTANCE + MAX_HEADER_VIEWPORT_DELTA + TOP_REVEAL_DISTANCE;

/** The top and bottom 96dp bands stay apart by at least the header's 112dp change. */
export function canRevealLeagueHeader(maxOffset: number) {
  return maxOffset >= MIN_REVEAL_SCROLL_RANGE;
}

export type LeagueScrollBridge = {
  read: () => number;
  write: (
    offset: number,
    interacting: boolean,
    maxOffset: number,
    suppressExpansion: boolean,
    allowTopReveal: boolean,
  ) => void;
  settle?: (() => void) | undefined;
};

export const LeagueTabScrollContext = createContext<LeagueScrollBridge | null>(null);

/** Attach to the owned vertical surface, never to nested horizontal carousels. */
export function useLeagueTabScroll() {
  const bridge = useContext(LeagueTabScrollContext);
  const interacting = useRef(false);
  const bottomBounce = useRef(false);
  const topRevealEnabled = useRef<boolean | null>(null);
  const contentHeight = useRef<number | null>(null);
  const viewportHeight = useRef<number | null>(null);
  const pendingSettle = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (pendingSettle.current) clearTimeout(pendingSettle.current);
    },
    [bridge],
  );
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      const offset = Math.max(0, contentOffset.y);
      const maxOffset = Math.max(0, contentSize.height - layoutMeasurement.height);
      const contentChanged =
        contentHeight.current !== null && Math.abs(contentHeight.current - contentSize.height) > 1;
      const surfaceResized =
        viewportHeight.current !== null &&
        Math.abs(viewportHeight.current - layoutMeasurement.height) > MAX_HEADER_VIEWPORT_DELTA;
      contentHeight.current = contentSize.height;
      viewportHeight.current = layoutMeasurement.height;
      // Sample eligibility after the header is compact. In the reveal band,
      // ignore viewport-only changes caused by the header's own animation.
      if (offset > TOP_REVEAL_DISTANCE) {
        topRevealEnabled.current = canRevealLeagueHeader(maxOffset);
      } else if (contentChanged || surfaceResized) {
        topRevealEnabled.current = canRevealLeagueHeader(
          Math.max(0, maxOffset - MAX_HEADER_VIEWPORT_DELTA),
        );
      } else if (topRevealEnabled.current === null) {
        // Before a compact sample exists, subtract the full 112dp header range
        // as a conservative estimate of the compact viewport's scroll range.
        topRevealEnabled.current = canRevealLeagueHeader(
          Math.max(0, maxOffset - MAX_HEADER_VIEWPORT_DELTA),
        );
      }
      if (contentOffset.y > maxOffset + 2) bottomBounce.current = true;
      bridge?.write(
        offset,
        interacting.current,
        maxOffset,
        bottomBounce.current,
        topRevealEnabled.current,
      );
    },
    [bridge],
  );
  const begin = useCallback(() => {
    if (pendingSettle.current) clearTimeout(pendingSettle.current);
    bottomBounce.current = false;
    interacting.current = true;
  }, []);
  const beginMomentum = useCallback(() => {
    if (pendingSettle.current) clearTimeout(pendingSettle.current);
    interacting.current = true;
  }, []);
  const end = useCallback(() => {
    interacting.current = false;
    if (pendingSettle.current) clearTimeout(pendingSettle.current);
    // Momentum begins just after drag-end. Let it cancel this pending snap.
    pendingSettle.current = setTimeout(() => bridge?.settle?.(), 100);
  }, [bridge]);
  return bridge
    ? {
        onScroll,
        onScrollBeginDrag: begin,
        onScrollEndDrag: end,
        onMomentumScrollBegin: beginMomentum,
        onMomentumScrollEnd: end,
        scrollEventThrottle: 16,
      }
    : {};
}
