import React from 'react';
import { StyleSheet, View } from 'react-native';

const styles = StyleSheet.create({
  content: { flex: 1 },
  root: { backgroundColor: '#272C32', flex: 1 },
});

export function PlayerTabFrame({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.root}>
      <View style={styles.content}>{children}</View>
    </View>
  );
}
