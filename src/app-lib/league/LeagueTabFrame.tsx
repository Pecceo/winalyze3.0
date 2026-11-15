import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { cancelAnimation, useSharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { useAppTheme } from '@/core/theme';
import { LeagueTabScrollContext, type LeagueScrollBridge } from '@/shared/hooks/useLeagueTabScroll';

import { useLeagueContext } from './LeagueContext';

export function LeagueTabFrame({ children }: { children: React.ReactNode }) {
  const theme = useAppTheme();
  const league = useLeagueContext();
  const focused = useSharedValue(false);
  const offset = useSharedValue(0);
  const previousOffset = useSharedValue(0);
  const maxOffset = useSharedValue(0);
  const suppressExpansion = useSharedValue(false);
  const allowTopReveal = useSharedValue<boolean | null>(null);
  const interacting = useSharedValue(false);
  const contentHeight = useSharedValue<number | null>(null);
  const viewportHeight = useSharedValue<number | null>(null);
  const focusRequest = useSharedValue(0);
  const focusRequestRef = useRef(0);
  const previousScope = useRef(`${league?.leagueId}:${league?.leagueData?.season}`);
  const scope = `${league?.leagueId}:${league?.leagueData?.season}`;
  const header = league?.headerScroll;
  const progress = header?.progress;
  const reduceMotion = header?.reduceMotionValue;
  const settling = header?.settling;
  const settleTarget = header?.settleTarget;
  const settleGeneration = header?.settleGeneration;

  const bridge = useMemo<LeagueScrollBridge | null>(() => {
    if (!progress || !reduceMotion || !settling || !settleTarget || !settleGeneration) return null;
    return {
      progress,
      reduceMotion,
      settling,
      settleTarget,
      settleGeneration,
      focused,
      offset,
      previousOffset,
      maxOffset,
      suppressExpansion,
      allowTopReveal,
      interacting,
      contentHeight,
      viewportHeight,
    };
  }, [
    allowTopReveal,
    contentHeight,
    focused,
    interacting,
    maxOffset,
    offset,
    previousOffset,
    progress,
    reduceMotion,
    settleGeneration,
    settleTarget,
    settling,
    suppressExpansion,
    viewportHeight,
  ]);

  useFocusEffect(
    useCallback(() => {
      const scopeChanged = previousScope.current !== scope;
      if (scopeChanged) previousScope.current = scope;
      const request = ++focusRequestRef.current;
      focusRequest.value = request;
      if (bridge) {
        scheduleOnUI(
          (
            state: LeagueScrollBridge,
            currentFocusRequest: typeof focusRequest,
            expectedFocusRequest: number,
            resetScope: boolean,
          ) => {
            'worklet';
            if (currentFocusRequest.value !== expectedFocusRequest) return;
            cancelAnimation(state.progress);
            state.settleGeneration.value += 1;
            state.settling.value = false;
            state.settleTarget.value = null;
            state.focused.value = true;
            if (resetScope) {
              state.offset.value = 0;
              state.previousOffset.value = 0;
              state.maxOffset.value = 0;
              state.allowTopReveal.value = false;
              state.contentHeight.value = null;
              state.viewportHeight.value = null;
            }
            state.suppressExpansion.value = false;
            state.interacting.value = false;
            const currentOffset = state.offset.value;
            const canReveal = state.allowTopReveal.value ?? false;
            state.progress.value =
              currentOffset <= 2
                ? 0
                : canReveal && currentOffset <= 96
                  ? currentOffset / 96
                  : 1;
          },
          bridge,
          focusRequest,
          request,
          scopeChanged,
        );
      }
      return () => {
        focusRequest.value = ++focusRequestRef.current;
        focused.value = false;
      };
    }, [bridge, focusRequest, focused, scope]),
  );

  const rootStyle = { ...styles.root, backgroundColor: theme.colors.transparent };
  return (
    <LeagueTabScrollContext.Provider value={bridge}>
      <View style={rootStyle}>
        {/* Reset child query/local state on season commit, preserving the tab navigator. */}
        <View key={scope} style={rootStyle}>
          {children}
        </View>
      </View>
    </LeagueTabScrollContext.Provider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
