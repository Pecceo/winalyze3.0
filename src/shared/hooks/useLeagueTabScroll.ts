import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

export type LeagueScrollBridge = {
  read: () => number;
  write: (offset: number, interacting: boolean) => void;
  settle?: (() => void) | undefined;
};

export const LeagueTabScrollContext = createContext<LeagueScrollBridge | null>(null);

/** Attach to the owned vertical surface, never to nested horizontal carousels. */
export function useLeagueTabScroll() {
  const bridge = useContext(LeagueTabScrollContext);
  const interacting = useRef(false);
  const pendingSettle = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (pendingSettle.current) clearTimeout(pendingSettle.current);
    },
    [bridge],
  );
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      bridge?.write(Math.max(0, event.nativeEvent.contentOffset.y), interacting.current);
    },
    [bridge],
  );
  const begin = useCallback(() => {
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
        onMomentumScrollBegin: begin,
        onMomentumScrollEnd: end,
        scrollEventThrottle: 16,
      }
    : {};
}
