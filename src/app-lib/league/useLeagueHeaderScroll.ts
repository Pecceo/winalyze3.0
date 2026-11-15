import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

import { canRevealLeagueHeader } from '@/shared/hooks/useLeagueTabScroll';

// Implementation tuning, subject to native QA; these are not design-approved dp values.
const COLLAPSE_DISTANCE = 96;
const TOP_REVEAL_OFFSET = 2;
export function advanceLeagueCollapse(
  previous: number,
  offset: number,
  collapse: number,
  revealEnabled = false,
) {
  if (offset <= TOP_REVEAL_OFFSET) return 0;
  const delta = offset - previous;
  // Long surfaces reveal in reverse across the same top zone used to collapse.
  if (revealEnabled && offset <= COLLAPSE_DISTANCE) {
    return Math.max(0, Math.min(1, offset / COLLAPSE_DISTANCE));
  }
  // Short surfaces keep the header compact while scrolling up; their whole
  // range overlaps the bottom bounce zone, so they open only at the actual top.
  if (delta < 2) return collapse;
  return Math.max(0, Math.min(1, collapse + delta / COLLAPSE_DISTANCE));
}

export function useLeagueHeaderScroll() {
  const progress = useRef(new Animated.Value(0)).current;
  const value = useRef(0);
  const previous = useRef(0);
  const maxOffset = useRef(0);
  const revealEnabled = useRef(false);
  const settling = useRef(false);
  const settleTarget = useRef<number | null>(null);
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
  const animateTo = useCallback(
    (target: number) => {
      if (settling.current && settleTarget.current === target) return;
      if (reduceMotion || Math.abs(value.current - target) < 0.001) {
        if (settling.current) {
          settleGeneration.current += 1;
          progress.stopAnimation();
          settling.current = false;
          settleTarget.current = null;
        }
        value.current = target;
        progress.setValue(target);
        setCollapsed(target >= 0.65);
        return;
      }

      const generation = ++settleGeneration.current;
      if (settling.current) progress.stopAnimation();
      settling.current = true;
      settleTarget.current = target;
      Animated.timing(progress, {
        toValue: target,
        duration: reduceMotion ? 0 : 180,
        useNativeDriver: false,
      }).start(() => {
        if (settleGeneration.current === generation) {
          settling.current = false;
          settleTarget.current = null;
        }
      });
    },
    [progress, reduceMotion],
  );
  const cancelSettle = useCallback(() => {
    if (!settling.current) return;
    settleGeneration.current += 1;
    settling.current = false;
    settleTarget.current = null;
    progress.stopAnimation();
  }, [progress]);
  const settle = useCallback(() => {
    if (previous.current <= TOP_REVEAL_OFFSET) {
      animateTo(0);
      return;
    }
    if (revealEnabled.current && previous.current <= COLLAPSE_DISTANCE) return;
    animateTo(1);
  }, [animateTo]);
  const report = useCallback(
    (
      offset: number,
      reset = false,
      interacting = true,
      currentMaxOffset = 0,
      suppressExpansion = false,
      allowTopReveal = canRevealLeagueHeader(currentMaxOffset),
    ) => {
      maxOffset.current = currentMaxOffset;
      revealEnabled.current = allowTopReveal;
      // Bottom bounce/layout offsets must not reopen the header or cancel a snap.
      if (!reset && suppressExpansion && offset > TOP_REVEAL_OFFSET) {
        previous.current = offset;
        return;
      }
      // Noninteractive motion only changes the header in the reveal zone.
      if (
        !reset &&
        !interacting &&
        offset > TOP_REVEAL_OFFSET &&
        !(allowTopReveal && offset <= COLLAPSE_DISTANCE)
      ) {
        previous.current = offset;
        return;
      }

      if (!reset && offset <= TOP_REVEAL_OFFSET && settling.current && settleTarget.current === 0) {
        previous.current = offset;
        return;
      }

      // A new native offset/focus event supersedes any pending snap animation.
      cancelSettle();
      if (reset) {
        previous.current = offset;
        const next =
          offset <= TOP_REVEAL_OFFSET
            ? 0
            : allowTopReveal && offset <= COLLAPSE_DISTANCE
              ? offset / COLLAPSE_DISTANCE
              : 1;
        value.current = next;
        progress.setValue(next);
        setCollapsed(next >= 0.65);
        return;
      }

      if (offset <= TOP_REVEAL_OFFSET && !allowTopReveal) {
        previous.current = offset;
        animateTo(0);
        return;
      }

      if (!interacting && offset <= TOP_REVEAL_OFFSET && !reduceMotion) {
        previous.current = offset;
        animateTo(0);
        return;
      }

      const next = advanceLeagueCollapse(previous.current, offset, value.current, allowTopReveal);
      previous.current = offset;
      const display = reduceMotion ? (next >= 0.5 ? 1 : 0) : next;
      value.current = display;
      progress.setValue(display);
      setCollapsed(display >= 0.65);
    },
    [animateTo, cancelSettle, progress, reduceMotion],
  );
  return { progress, collapsed, reduceMotion, report, settle };
}
