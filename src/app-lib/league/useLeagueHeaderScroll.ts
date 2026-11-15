import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

// Implementation tuning, subject to native QA; these are not design-approved dp values.
const COLLAPSE_DISTANCE = 96;
export function advanceLeagueCollapse(previous: number, offset: number, collapse: number) {
  if (offset <= 0) return 0;
  const delta = offset - previous;
  return Math.abs(delta) < 2
    ? collapse
    : Math.max(0, Math.min(1, collapse + delta / COLLAPSE_DISTANCE));
}

export function useLeagueHeaderScroll() {
  const progress = useRef(new Animated.Value(0)).current;
  const value = useRef(0);
  const previous = useRef(0);
  const direction = useRef(0);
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
    if (!direction.current) return;
    const target = previous.current <= 0 || direction.current < 0 ? 0 : 1;
    Animated.timing(progress, {
      toValue: target,
      duration: reduceMotion ? 0 : 180,
      useNativeDriver: false,
    }).start();
  }, [progress, reduceMotion]);
  const report = useCallback(
    (offset: number, reset = false, interacting = true) => {
      const delta = offset - previous.current;
      if (reset) direction.current = 0;
      else if (interacting && Math.abs(delta) >= 2) direction.current = Math.sign(delta);
      const next = reset ? 0 : advanceLeagueCollapse(previous.current, offset, value.current);
      previous.current = offset;
      if (!reset && !interacting) return;
      const display = reduceMotion ? (next >= 0.5 ? 1 : 0) : next;
      value.current = display;
      progress.setValue(display);
      setCollapsed(display >= 0.65);
    },
    [progress, reduceMotion],
  );
  return { progress, collapsed, reduceMotion, report, settle };
}
