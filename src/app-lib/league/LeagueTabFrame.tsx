import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { LeagueTabScrollContext } from '@/shared/hooks/useLeagueTabScroll';

import { useLeagueContext } from './LeagueContext';

export function LeagueTabFrame({ children }: { children: React.ReactNode }) {
  const theme = useAppTheme();
  const league = useLeagueContext();
  const focused = useRef(false);
  const offset = useRef(0);
  const maxOffset = useRef(0);
  const allowTopReveal = useRef(false);
  const previousScope = useRef(`${league?.leagueId}:${league?.leagueData?.season}`);
  const report = league?.headerScroll?.report;
  const settle = league?.headerScroll?.settle;
  const scope = `${league?.leagueId}:${league?.leagueData?.season}`;
  const rootStyle = { ...styles.root, backgroundColor: theme.colors.transparent };
  const bridge = useMemo(
    () => ({
      read: () => offset.current,
      settle: () => {
        if (focused.current) settle?.();
      },
      write: (
        y: number,
        interacting: boolean,
        maxY: number,
        suppressExpansion: boolean,
        canReveal: boolean,
      ) => {
        if (!focused.current) return;
        offset.current = y;
        maxOffset.current = maxY;
        allowTopReveal.current = canReveal;
        report?.(y, false, interacting, maxY, suppressExpansion, canReveal);
      },
    }),
    [report, scope, settle],
  );
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      if (previousScope.current !== scope) {
        offset.current = 0;
        maxOffset.current = 0;
        allowTopReveal.current = false;
        previousScope.current = scope;
      }
      report?.(offset.current, true, false, maxOffset.current, false, allowTopReveal.current);
      return () => {
        focused.current = false;
      };
    }, [report, scope]),
  );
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
