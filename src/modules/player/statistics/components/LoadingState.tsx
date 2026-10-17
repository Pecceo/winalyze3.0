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
import { Rect, Svg } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';

const ROW_HEIGHT = 48;
const BORDER_RADIUS = 8;

type LoadingStateVariant = 'generic' | 'heatmap';

export function LoadingState({
  rows = 8,
  variant = 'generic',
}: {
  rows?: number;
  variant?: LoadingStateVariant;
}) {
  const items = useMemo(
    () =>
      Array.from({ length: rows }, (_, index) => ({
        key: `skeleton-row-${index + 1}`,
        testID: `loading-row-${index}`,
      })),
    [rows],
  );
  const theme = useAppTheme();
  const styles = useMemo<{ container: ViewStyle; heatmapWrap: ViewStyle; row: ViewStyle }>(
    () => ({
      container: {
        alignItems: 'stretch',
        justifyContent: 'center',
        padding: theme.spacing.lg,
      },
      heatmapWrap: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: theme.spacing.lg,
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

  if (variant === 'heatmap') {
    const width = 350;
    const height = 300;
    const skeletonStroke = theme.colors.textMuted;
    const skeletonFill = theme.colors.border;
    const backgroundFill = theme.colors.glassOverlay ?? theme.colors.surface;
    return (
      <View style={styles.heatmapWrap} testID="player-statistics-heatmap-loading">
        <Svg width={width} height={height}>
          <Rect x={0} y={0} width={width} height={height} fill={backgroundFill} />
          <Rect
            x={12}
            y={12}
            width={width - 24}
            height={height - 24}
            fill="none"
            stroke={skeletonStroke}
          />
          {Array.from({ length: 6 }).map((_, i) => (
            <Rect
              key={i}
              x={20}
              y={30 + i * 40}
              width={width - 40}
              height={12}
              fill={skeletonFill}
              rx={6}
              ry={6}
            />
          ))}
        </Svg>
      </View>
    );
  }

  return (
    <View style={styles.container} testID="player-statistics-loading">
      {items.map((item) => (
        <ShimmerRow key={item.key} style={styles.row} testID={item.testID} />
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
