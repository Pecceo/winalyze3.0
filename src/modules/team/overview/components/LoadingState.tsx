// File: src/modules/team/overview/components/LoadingState.tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function LoadingState({ message }: { message: string }) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    caption: { color: theme.colors.textMuted, marginTop: theme.spacing.md, textAlign: 'center' },
    container: { padding: theme.spacing.lg },
    heroCard: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.md,
      height: 140,
      marginBottom: theme.spacing.lg,
    },
    row: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      height: 44,
      marginBottom: theme.spacing.sm,
    },
    sectionTitle: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      height: 16,
      marginBottom: theme.spacing.sm,
      width: '50%',
    },
  });
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      <View style={styles.heroCard} />
      <View style={styles.sectionTitle} />
      <View style={styles.row} />
      <View style={styles.row} />
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}
