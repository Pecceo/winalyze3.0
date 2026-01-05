// File: src/modules/homepage/home/components/HomeBackground.tsx
// Descrizione: Background premium con gradient e glow soft.

import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function HomeBackground() {
  const theme = useAppTheme();

  const styles = useMemo(() => {
    const glowSize = theme.spacing['5xl'] * 5;
    const glowOffset = theme.spacing['5xl'] * -2;
    const secondarySize = theme.spacing['5xl'] * 4.5;

    const next: {
      glowPrimary: ViewStyle;
      glowSecondary: ViewStyle;
      root: ViewStyle;
    } = {
      glowPrimary: {
        backgroundColor: theme.colors.glow,
        borderRadius: glowSize,
        height: glowSize,
        opacity: 0.35,
        position: 'absolute',
        right: glowOffset,
        top: glowOffset / 1.5,
        width: glowSize,
      },
      glowSecondary: {
        backgroundColor: theme.colors.glassShadow,
        borderRadius: secondarySize,
        height: secondarySize,
        left: glowOffset,
        opacity: 0.2,
        position: 'absolute',
        top: theme.spacing['4xl'] * 3,
        width: secondarySize,
      },
      root: {
        ...StyleSheet.absoluteFillObject,
      },
    };

    return next;
  }, [theme]);

  return (
    <View style={styles.root} pointerEvents="none">
      <LinearGradient
        colors={[theme.colors.background, theme.colors.surfaceAlt]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.glowPrimary} />
      <View style={styles.glowSecondary} />
    </View>
  );
}
