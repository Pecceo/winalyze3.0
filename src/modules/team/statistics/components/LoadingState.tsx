// File: src/modules/team/statistics/components/LoadingState.tsx
// Descrizione: Stato di caricamento per il modulo Team Statistics.
// Responsabilità: Comunicare caricamento con skeleton coerente col tema.
// Utilizzo: Mostrato durante fetch delle statistiche/heatmap.

// Import librerie di base
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Svg, Rect } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';

type Variant = 'generic' | 'table' | 'heatmap';

export function LoadingState({ variant = 'generic' }: { variant?: Variant }) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    skeletonCard: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
      width: '100%',
    },
    skeletonLabel: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      height: 12,
      width: '60%',
    },
    skeletonRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: theme.spacing.xs,
    },
    skeletonValue: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      height: 12,
      width: 50,
    },
    wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: theme.spacing.lg },
  });
  if (variant === 'table') {
    // Skeleton: 6 righe con etichetta + valore
    return (
      <View style={[styles.wrap, styles.skeletonCard]}>
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={i} style={styles.skeletonRow}>
            <View style={styles.skeletonLabel} />
            <View style={styles.skeletonValue} />
          </View>
        ))}
      </View>
    );
  }
  if (variant === 'heatmap') {
    // Skeleton: campo stilizzato con overlay grigio
    const width = 350;
    const height = 300;
    const skeletonStroke = theme.colors.textMuted;
    const skeletonFill = theme.colors.border;
    const backgroundFill = theme.colors.glassOverlay ?? theme.colors.surface;
    return (
      <View style={styles.wrap}>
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
          {/* bande orizzontali leggere */}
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
  // Default generic skeleton
  return (
    <View style={[styles.wrap, styles.skeletonCard]}>
      {Array.from({ length: 3 }).map((_, i) => (
        <View key={i} style={styles.skeletonRow}>
          <View style={styles.skeletonLabel} />
          <View style={styles.skeletonValue} />
        </View>
      ))}
    </View>
  );
}
