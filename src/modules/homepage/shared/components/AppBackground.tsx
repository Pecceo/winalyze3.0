// File: src/modules/homepage/shared/components/AppBackground.tsx
// Descrizione: Background premium con base dark, glow verdi e vignette.

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Defs, RadialGradient, Rect, Stop, Svg } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';

type AppBackgroundProps = {
  children: React.ReactNode;
};

export function AppBackground({ children }: AppBackgroundProps) {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const vignetteOpacity = theme.mode === 'dark' ? 0.7 : 0.35;
  const arcOpacityStrong = theme.mode === 'dark' ? 0.22 : 0.14;
  const arcOpacitySoft = theme.mode === 'dark' ? 0.12 : 0.08;
  const maxSize = Math.max(width, height);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.appBackgroundBase }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <LinearGradient
          colors={[theme.colors.appBackgroundBase, theme.colors.surface, theme.colors.surfaceAlt]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient
              id="arcTopRight"
              cx={width * 1.08}
              cy={height * 0.05}
              r={maxSize * 1.05}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor={theme.colors.appGlow} stopOpacity={0} />
              <Stop offset="0.48" stopColor={theme.colors.appGlow} stopOpacity={0} />
              <Stop offset="0.62" stopColor={theme.colors.appGlow} stopOpacity={arcOpacitySoft} />
              <Stop
                offset="0.74"
                stopColor={theme.colors.appGlowAlt}
                stopOpacity={arcOpacityStrong}
              />
              <Stop
                offset="0.86"
                stopColor={theme.colors.appGlowAlt}
                stopOpacity={arcOpacitySoft}
              />
              <Stop offset="1" stopColor={theme.colors.appGlowAlt} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient
              id="arcBottomLeft"
              cx={width * -0.08}
              cy={height * 0.95}
              r={maxSize * 1.1}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor={theme.colors.appGlowAlt} stopOpacity={0} />
              <Stop offset="0.45" stopColor={theme.colors.appGlowAlt} stopOpacity={0} />
              <Stop offset="0.6" stopColor={theme.colors.appGlow} stopOpacity={arcOpacitySoft} />
              <Stop offset="0.74" stopColor={theme.colors.appGlow} stopOpacity={arcOpacityStrong} />
              <Stop
                offset="0.88"
                stopColor={theme.colors.appGlowAlt}
                stopOpacity={arcOpacitySoft}
              />
              <Stop offset="1" stopColor={theme.colors.appGlowAlt} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient
              id="vignette"
              cx={width / 2}
              cy={height / 2}
              r={maxSize * 0.75}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0.5" stopColor={theme.colors.appVignette} stopOpacity={0} />
              <Stop offset="1" stopColor={theme.colors.appVignette} stopOpacity={vignetteOpacity} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={width} height={height} fill="url(#arcTopRight)" />
          <Rect x={0} y={0} width={width} height={height} fill="url(#arcBottomLeft)" />
          <Rect x={0} y={0} width={width} height={height} fill="url(#vignette)" />
        </Svg>
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  root: {
    flex: 1,
  },
});
