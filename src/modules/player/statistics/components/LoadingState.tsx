// File: src/modules/player/statistics/components/LoadingState.tsx
// Descrizione: Stato di caricamento per tab Statistiche giocatore.
// Responsabilità: Mostrare skeleton durante il fetch.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/core/theme';

const ROW_HEIGHT = 48;
const BORDER_RADIUS = 8;

export function LoadingState({ rows = 8 }: { rows?: number }) {
  const items = useMemo(() => Array.from({ length: rows }), [rows]);
  const theme = useAppTheme();
  const styles = useMemo<{ container: ViewStyle; row: ViewStyle }>(
    () => ({
      container: {
        alignItems: 'stretch',
        justifyContent: 'center',
        padding: theme.spacing.lg,
      },
      row: {
        backgroundColor: theme.colors.borderStrong,
        borderRadius: BORDER_RADIUS,
        height: ROW_HEIGHT,
        marginBottom: theme.spacing.md,
      },
    }),
    [theme],
  );

  return (
    <View style={styles.container} testID="player-statistics-loading">
      {items.map((_, i) => (
        <ShimmerRow key={`sk-${i}`} style={styles.row} testID={`loading-row-${i}`} />
      ))}
    </View>
  );
}

function ShimmerRow({ style, testID }: { style: object; testID?: string }) {
  const opacity = useSharedValue(0.4);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.9, { duration: 900 }), -1, true);
  }, [opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[style, animatedStyle]} testID={testID} />;
}
