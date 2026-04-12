import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

const PLAYER_INDEX_COLORS = {
  background: '#000000',
  subtitle: '#9b9b9b',
  title: '#ffffff',
} as const;

export default function PlayerIndex() {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Player</Text>
      <Text style={styles.subtitle}>Apri un player da statistiche, team o match.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    backgroundColor: PLAYER_INDEX_COLORS.background,
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  subtitle: {
    color: PLAYER_INDEX_COLORS.subtitle,
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  title: {
    color: PLAYER_INDEX_COLORS.title,
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
});
