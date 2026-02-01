// File: src/modules/match/upcoming/compare/components/LoadingState.tsx
// Descrizione: Skeleton loading per la tab Compare.

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

export function LoadingState({ label }: { label?: string }) {
  const theme = useAppTheme();
  const storySize = Math.round(theme.spacing['6xl']);
  const ringSize = Math.round(theme.spacing['7xl']);
  const skeletonColor = theme.colors.surfaceAlt;
  const styles = StyleSheet.create({
    barLine: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.pill,
      height: Math.max(8, Math.round(theme.spacing.xs)),
      marginBottom: theme.spacing.lg,
      opacity: 0.3,
    },
    caption: { color: theme.colors.textMuted, marginTop: theme.spacing.lg, textAlign: 'center' },
    container: { padding: theme.spacing.lg },
    ring: {
      borderColor: skeletonColor,
      borderRadius: ringSize / 2,
      borderWidth: 6,
      height: ringSize,
      opacity: 0.35,
      width: ringSize,
    },
    ringSingle: {
      alignSelf: 'center',
      borderColor: skeletonColor,
      borderRadius: ringSize / 2,
      borderWidth: 6,
      height: ringSize,
      marginTop: theme.spacing.xl,
      opacity: 0.35,
      width: ringSize,
    },
    ringsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: theme.spacing.md,
    },
    storiesRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
    story: {
      backgroundColor: skeletonColor,
      borderRadius: storySize / 2,
      height: storySize,
      opacity: 0.3,
      width: storySize,
    },
    titleLine: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.md,
      height: 18,
      marginBottom: theme.spacing.lg,
      opacity: 0.3,
      width: '50%',
    },
  });
  const caption = label ?? 'Caricamento...';
  const storySlots = Array.from({ length: 6 });
  const barSlots = Array.from({ length: 2 });

  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={caption}>
      <View style={styles.storiesRow}>
        {storySlots.map((_, idx) => (
          <View key={`compare-skeleton-story-${idx}`} style={styles.story} />
        ))}
      </View>

      <View style={styles.titleLine} />

      {barSlots.map((_, idx) => (
        <View key={`compare-skeleton-bar-${idx}`} style={styles.barLine} />
      ))}

      <View style={styles.ringsRow}>
        <View style={styles.ring} />
        <View style={styles.ring} />
      </View>
      <View style={styles.ringSingle} />

      <Text style={styles.caption}>{caption}</Text>
    </View>
  );
}

// styles created inside component to keep theme typing + lint compatibility
