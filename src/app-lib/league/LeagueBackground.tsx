// File: src/app-lib/league/LeagueBackground.tsx
// Description: Neutral background for leagues domain.

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

type LeagueBackgroundProps = {
  children: React.ReactNode;
};

export function LeagueBackground({ children }: LeagueBackgroundProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    content: { flex: 1 },
    root: { backgroundColor: theme.colors.appBackgroundBase, flex: 1 },
  });

  return (
    <View style={styles.root}>
      <View style={styles.content}>{children}</View>
    </View>
  );
}
