import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function MatchIndex() {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Match</Text>
      <Text style={styles.subtitle}>Seleziona un match dalla Home o da una lega.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    backgroundColor: '#000000',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  subtitle: {
    color: '#9b9b9b',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
});
