import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

// Implementation tuning, subject to native QA; these are not design-approved dp values.
const COLLAPSE_DISTANCE = 96;
const TOP_REVEAL_OFFSET = 2;
export function advanceLeagueCollapse(previous: number, offset: number, collapse: number) {
  if (offset <= TOP_REVEAL_OFFSET) return 0;
  const delta = offset - previous;
  // Never expand while away from the top. Freezing partial progress during the
  // gesture avoids changing the list viewport on small upward/bounce offsets;
  // settle() completes the collapse after the gesture ends.
  if (delta < 2) return collapse;
  return Math.max(0, Math.min(1, collapse + delta / COLLAPSE_DISTANCE));
}

export function useLeagueHeaderScroll() {
  const progress = useRef(new Animated.Value(0)).current;
  const value = useRef(0);
  const previous = useRef(0);
  const settling = useRef(false);
  const settleGeneration = useRef(0);
  const [collapsed, setCollapsed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {
        if (active) setReduceMotion(true);
      });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  useEffect(() => {
    const listener = progress.addListener(({ value: displayed }) => {
      value.current = displayed;
      setCollapsed(displayed >= 0.65);
    });
    return () => {
      progress.removeListener(listener);
      progress.stopAnimation();
    };
  }, [progress]);
  const settle = useCallback(() => {
    const generation = ++settleGeneration.current;
    if (settling.current) progress.stopAnimation();
    settling.current = true;
    const target = previous.current <= TOP_REVEAL_OFFSET ? 0 : 1;
    Animated.timing(progress, {
      toValue: target,
      duration: reduceMotion ? 0 : 180,
      useNativeDriver: false,
    }).start(() => {
      if (settleGeneration.current === generation) settling.current = false;
    });
  }, [progress, reduceMotion]);
  const report = useCallback(
    (offset: number, reset = false, interacting = true) => {
      // Layout/momentum offsets away from the top must not cancel a settle snap.
      if (!reset && !interacting && offset > TOP_REVEAL_OFFSET) {
        previous.current = offset;
        return;
      }

      // A new native offset/focus event supersedes any pending snap animation.
      if (settling.current) {
        settleGeneration.current += 1;
        settling.current = false;
        progress.stopAnimation();
      }
      if (reset) {
        previous.current = offset;
        const next = offset <= TOP_REVEAL_OFFSET ? 0 : 1;
        value.current = next;
        progress.setValue(next);
        setCollapsed(next >= 0.65);
        return;
      }

      const next = advanceLeagueCollapse(previous.current, offset, value.current);
      previous.current = offset;
      const display = reduceMotion ? (next >= 0.5 ? 1 : 0) : next;
      value.current = display;
      progress.setValue(display);
      setCollapsed(display >= 0.65);
    },
    [progress, reduceMotion],
  );
  return { progress, collapsed, reduceMotion, report, settle };
}
