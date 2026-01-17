// File: src/modules/team/matches/components/LoadingState.tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function LoadingState({ message }: { message: string }) {
  const theme = useAppTheme();
  const rows = Array.from({ length: 4 });
  const styles = StyleSheet.create({
    caption: { color: theme.colors.textMuted, marginTop: theme.spacing.md, textAlign: 'center' },
    card: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.md,
      height: 72,
      marginBottom: theme.spacing.sm,
    },
    container: { padding: theme.spacing.lg },
  });
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      {rows.map((_, idx) => (
        <View key={`team-matches-skeleton-${idx}`} style={styles.card} />
      ))}
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}
