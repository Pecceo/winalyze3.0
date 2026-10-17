// File: src/modules/team/statistics/components/HeatmapLegend.tsx
// Descrizione: Legenda della shot map, dipendente dalla vista (heatmap densità / pallini).
// Utilizzo: Sotto la mappa nel tab Team Statistics.

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ts } from '../i18n/register';
import { withAlpha } from '../utils/color';

import type { ShotMapMode } from './Heatmap';

const DENSITY_RAMP = ['#F7C948', '#F79A3A', '#E24B4A'] as const;

export function HeatmapLegend({ mode = 'heatmap' }: { mode?: ShotMapMode }) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    bar: { borderRadius: 4, flex: 1, height: 8, maxWidth: 90 },
    dot: { borderRadius: 5, height: 10, width: 10 },
    goalDot: {
      backgroundColor: theme.colors.success,
      borderColor: theme.colors.white,
      borderRadius: 6,
      borderWidth: 1.5,
      height: 12,
      width: 12,
    },
    item: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs },
    label: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    row: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.xs,
      paddingTop: theme.spacing.sm,
    },
    shotDot: { backgroundColor: withAlpha(theme.colors.white, 0.4) },
  });

  if (mode === 'heatmap') {
    return (
      <View style={styles.row}>
        <Text style={styles.label}>{ts('heatmap.legend.density', 'Densità tiri')}</Text>
        <Text style={styles.label}>{ts('heatmap.legend.low', 'bassa')}</Text>
        <LinearGradient
          colors={[...DENSITY_RAMP]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.bar}
        />
        <Text style={styles.label}>{ts('heatmap.legend.high', 'alta')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <View style={styles.item}>
        <View style={[styles.dot, styles.shotDot]} />
        <Text style={styles.label}>{ts('heatmap.legend.shot', 'tiro')}</Text>
      </View>
      <View style={styles.item}>
        <View style={styles.goalDot} />
        <Text style={styles.label}>{ts('heatmap.legend.goal', 'gol')}</Text>
      </View>
      <Text style={styles.label}>{ts('heatmap.legend.xgSize', '◦ grande = xG alto')}</Text>
    </View>
  );
}
