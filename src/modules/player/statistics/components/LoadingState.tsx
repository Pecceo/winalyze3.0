// File: src/modules/player/statistics/components/LoadingState.tsx
// Descrizione: Stato di caricamento per tab Statistiche giocatore.
// Responsabilità: Mostrare skeleton e messaggio localizzato durante il fetch.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import React, { useMemo, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, spacing } from '../constants/ui';

// Skeleton shimmer per stato di caricamento

export function LoadingState({ rows = 8 }: { rows?: number; messageKey?: string }) {
  const items = useMemo(() => Array.from({ length: rows }), [rows]);
  return (
    <View style={styles.container}>
      {items.map((_, i) => (
        <ShimmerRow key={`sk-${i}`} />
      ))}
    </View>
  );
}

function ShimmerRow() {
  const opacity = useSharedValue(0.4);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.9, { duration: 900 }), -1, true);
  }, [opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.row, animatedStyle]} />;
}

const ROW_HEIGHT = 48;
const BORDER_RADIUS = 8;

const styles = StyleSheet.create({
  container: { alignItems: 'stretch', justifyContent: 'center', padding: spacing.lg },
  row: {
    backgroundColor: colors.dim,
    borderRadius: BORDER_RADIUS,
    height: ROW_HEIGHT,
    marginBottom: spacing.md,
  },
});
