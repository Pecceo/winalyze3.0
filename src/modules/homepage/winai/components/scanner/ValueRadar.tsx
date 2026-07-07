// File: src/modules/homepage/winai/components/scanner/ValueRadar.tsx
// Descrizione: Il radar SVG dello scanner del valore. Anelli + mirino + nodi (quote) che si
// accendono col progredire; il fascio ruota via Animated.View (affidabile ovunque). Al reveal
// tutti i nodi si accendono e parte un "ping" che si espande.

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { Svg, Circle, Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/modules/homepage/winai/utils/color';

import type { WinAiScanValues } from './useScanChoreography';

const SIZE = 212;
const CX = 110;
const CY = 110;

// Nodi (quote) sparsi nel radar; ognuno "si accende" quando il progresso supera la soglia t.
const NODES: Array<{ x: number; y: number; t: number; gold?: boolean }> = [
  { x: 150, y: 70, t: 0.1 },
  { x: 78, y: 92, t: 0.18 },
  { x: 168, y: 128, t: 0.28, gold: true },
  { x: 96, y: 150, t: 0.34 },
  { x: 128, y: 60, t: 0.42 },
  { x: 60, y: 132, t: 0.48 },
  { x: 150, y: 168, t: 0.56 },
  { x: 188, y: 98, t: 0.62, gold: true },
  { x: 110, y: 176, t: 0.68 },
  { x: 74, y: 66, t: 0.74 },
  { x: 174, y: 172, t: 0.8 },
  { x: 48, y: 104, t: 0.86, gold: true },
  { x: 134, y: 118, t: 0.5 },
  { x: 100, y: 108, t: 0.26 },
];

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  ping: { borderRadius: 999, borderWidth: 2, height: 150, width: 150 },
  wrap: { height: SIZE, width: SIZE },
});

type Props = {
  scan: WinAiScanValues;
  progress: number;
  revealed?: boolean;
};

export function ValueRadar({ scan, progress, revealed = false }: Props): React.ReactElement {
  const theme = useAppTheme();

  const sweepStyle = useAnimatedStyle(() => ({
    opacity: 0.22 + scan.radarActive.value * 0.6,
    transform: [{ rotate: `${scan.sweep.value}deg` }],
  }));

  const pingStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scan.ping.value, [0, 0.1, 1], [0, 0.45, 0]),
    transform: [{ scale: interpolate(scan.ping.value, [0, 1], [0.45, 1.6]) }],
  }));

  const rings = useMemo(
    () => [
      { r: 96, color: withAlpha(theme.colors.accent, 0.16) },
      { r: 70, color: withAlpha(theme.colors.white, 0.07) },
      { r: 44, color: withAlpha(theme.colors.white, 0.07) },
    ],
    [theme],
  );

  return (
    <View style={styles.wrap}>
      {/* layer statico: anelli, mirino, nodi, core */}
      <Svg width={SIZE} height={SIZE} viewBox="0 0 220 220" style={StyleSheet.absoluteFill}>
        {rings.map((ring) => (
          <Circle
            key={ring.r}
            cx={CX}
            cy={CY}
            r={ring.r}
            fill="none"
            stroke={ring.color}
            strokeWidth={1}
          />
        ))}
        <Line
          x1={14}
          y1={CY}
          x2={206}
          y2={CY}
          stroke={withAlpha(theme.colors.white, 0.05)}
          strokeWidth={1}
        />
        <Line
          x1={CX}
          y1={14}
          x2={CX}
          y2={206}
          stroke={withAlpha(theme.colors.white, 0.05)}
          strokeWidth={1}
        />

        {NODES.map((node, index) => {
          // Come un radar: il punto è invisibile finché non si "accende" (e poi resta acceso).
          const lit = revealed || progress >= node.t;
          if (!lit) return null;
          const color = node.gold ? theme.colors.warning : theme.colors.accent;
          return (
            <G key={`node-${index}`}>
              <Circle cx={node.x} cy={node.y} r={7} fill={withAlpha(color, 0.22)} />
              <Circle cx={node.x} cy={node.y} r={3.4} fill={color} />
            </G>
          );
        })}

        <Circle cx={CX} cy={CY} r={34} fill={withAlpha(theme.colors.accent, 0.08)} />
        <Circle
          cx={CX}
          cy={CY}
          r={34}
          fill="none"
          stroke={withAlpha(theme.colors.accent, 0.35)}
          strokeWidth={1}
        />
      </Svg>

      {/* layer rotante: il fascio */}
      <Animated.View style={[styles.layer, sweepStyle]} pointerEvents="none">
        <Svg width={SIZE} height={SIZE} viewBox="0 0 220 220">
          <Defs>
            <LinearGradient
              id="winaiSweep"
              x1="210"
              y1="110"
              x2="110"
              y2="110"
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor={theme.colors.accent} stopOpacity={0.55} />
              <Stop offset="1" stopColor={theme.colors.accent} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d="M110 110 L210 110 A100 100 0 0 1 167.4 191.9 Z" fill="url(#winaiSweep)" />
          <Line
            x1={CX}
            y1={CY}
            x2={210}
            y2={110}
            stroke={theme.colors.accent}
            strokeWidth={1.5}
            strokeOpacity={0.7}
          />
        </Svg>
      </Animated.View>

      {/* ping al reveal */}
      <View style={styles.layer} pointerEvents="none">
        <Animated.View style={[styles.ping, { borderColor: theme.colors.accent }, pingStyle]} />
      </View>
    </View>
  );
}
