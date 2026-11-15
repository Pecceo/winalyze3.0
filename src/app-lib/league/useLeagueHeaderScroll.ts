import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useAnimatedReaction, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  advanceLeagueCollapse,
  canRevealLeagueHeader,
  shouldSyncCollapsedState,
} from '@/shared/hooks/leagueScrollPolicy';

export { advanceLeagueCollapse, canRevealLeagueHeader, shouldSyncCollapsedState };

export function useLeagueHeaderScroll() {
  const progress = useSharedValue(0);
  const reduceMotionValue = useSharedValue(false);
  const settling = useSharedValue(false);
  const settleTarget = useSharedValue<number | null>(null);
  const settleGeneration = useSharedValue(0);
  const [collapsed, setCollapsed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const syncCollapsed = useCallback((next: boolean) => {
    setCollapsed((current) => (current === next ? current : next));
  }, []);

  useAnimatedReaction(
    () => progress.value >= 0.65,
    (next, previous) => {
      if (shouldSyncCollapsedState(next, previous)) {
        // This crosses to JS only when the discrete accessibility state changes.
        scheduleOnRN(syncCollapsed, next);
      }
    },
    [syncCollapsed],
  );

  useEffect(() => {
    let active = true;
    const update = (enabled: boolean) => {
      reduceMotionValue.value = enabled;
      setReduceMotion(enabled);
    };
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) update(enabled);
      })
      .catch(() => {
        if (active) update(true);
      });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => {
      active = false;
      subscription.remove();
    };
  }, [reduceMotionValue]);

  return {
    progress,
    reduceMotion,
    reduceMotionValue,
    collapsed,
    settling,
    settleTarget,
    settleGeneration,
  };
}
