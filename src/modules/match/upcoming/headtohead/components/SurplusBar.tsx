// File: src/modules/match/upcoming/headtohead/components/SurplusBar.tsx
// Descrizione: Barra che mostra il solo sorpasso rispetto alla normalità delle due squadre.
// Responsabilità: Traccia 0-100%, tacca sulla baseline, riempimento limitato al tratto
// fra baseline e valore. Nessuna logica.
// Utilizzo: Apertura della sezione costanti.

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

export type SurplusBarProps = {
  /** Tasso osservato negli scontri diretti, proporzione 0..1. */
  value: number;
  /** Tasso di riferimento dalla forma recente, proporzione 0..1. */
  baseline: number;
  testID: string;
};

const TRACK_HEIGHT = 10;
const TICK_OVERHANG = 4;

const clamp01 = (ratio: number): number => Math.min(1, Math.max(0, ratio));
const pct = (ratio: number): string => `${Math.round(clamp01(ratio) * 100)}%`;

export function SurplusBar({ value, baseline, testID }: SurplusBarProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    fill: {
      borderRadius: TRACK_HEIGHT / 2,
      bottom: 0,
      position: 'absolute',
      top: 0,
    },
    tick: {
      backgroundColor: theme.colors.white,
      bottom: -TICK_OVERHANG,
      position: 'absolute',
      top: -TICK_OVERHANG,
      width: 2,
    },
    // Nessun overflow hidden: la tacca sporge sopra e sotto la traccia di proposito.
    track: {
      backgroundColor: withAlpha(theme.colors.white, 0.08),
      borderRadius: TRACK_HEIGHT / 2,
      height: TRACK_HEIGHT,
    },
  });

  const low = Math.min(clamp01(value), clamp01(baseline));
  const high = Math.max(clamp01(value), clamp01(baseline));
  const fillColor = value >= baseline ? theme.colors.accent : theme.colors.danger;

  const fillStyle = [
    styles.fill,
    {
      backgroundColor: fillColor,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      left: pct(low) as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      width: pct(high - low) as any,
    },
  ];

  const tickStyle = [
    styles.tick,
    {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      left: pct(baseline) as any,
    },
  ];

  return (
    <View style={styles.track} testID={testID}>
      <View style={fillStyle} testID={`${testID}.fill`} />
      <View style={tickStyle} testID={`${testID}.tick`} />
    </View>
  );
}
