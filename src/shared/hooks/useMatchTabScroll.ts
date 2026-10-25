import { createContext, useCallback, useContext, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

export type MatchTabScrollBridge = {
  read: (surface: string) => number;
  write: (surface: string, offset: number) => void;
};

export const MatchTabScrollContext = createContext<MatchTabScrollBridge | null>(null);

/** Optional adapter: standalone screens retain their ordinary native scrolling. */
export function useMatchTabScroll(surface = 'main') {
  const bridge = useContext(MatchTabScrollContext);
  const initialOffset = useRef({ x: 0, y: bridge?.read(surface) ?? 0 });
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      bridge?.write(surface, Math.max(0, event.nativeEvent.contentOffset.y));
    },
    [bridge, surface],
  );
  return bridge ? { contentOffset: initialOffset.current, onScroll, scrollEventThrottle: 32 } : {};
}
