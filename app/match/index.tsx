import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

export default function MatchIndex() {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          alignItems: 'center',
          backgroundColor: theme.colors.background,
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.xl,
        },
        subtitle: {
          color: theme.colors.textMuted,
          fontSize: theme.fontSizes.sm,
          marginTop: theme.spacing.sm,
          textAlign: 'center',
        },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xl,
          textAlign: 'center',
        },
      }),
    [theme],
  );
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Match</Text>
      <Text style={styles.subtitle}>Seleziona un match dalla Home o da una lega.</Text>
    </View>
  );
}
