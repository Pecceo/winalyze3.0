import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

const TEAM_INDEX_COLORS = {
  background: '#000000',
  subtitle: '#9b9b9b',
  title: '#ffffff',
} as const;

export default function TeamIndex() {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Team</Text>
      <Text style={styles.subtitle}>Apri un team da una lega o da un match.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    backgroundColor: TEAM_INDEX_COLORS.background,
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  subtitle: {
    color: TEAM_INDEX_COLORS.subtitle,
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  title: {
    color: TEAM_INDEX_COLORS.title,
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
});
