// Background fotografico scoped alla sola tab Leghe.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Metro resolves this bundled image at build time.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const stadium = require('../../../../../assets/images/WinAlyze_APP01_Asset_Grafici_v1/sfondo_auth_stadio_v1.webp');

export function HomeBackground() {
  const theme = useAppTheme();
  const dark = theme.mode === 'dark';
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.background }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={stadium} resizeMode="cover" style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={
          dark
            ? ['rgba(3,10,18,0.25)', 'rgba(3,10,18,0.62)', '#030A12']
            : ['rgba(255,255,255,0.72)', 'rgba(255,255,255,0.9)', theme.colors.background]
        }
        locations={[0, 0.4, 0.85]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
