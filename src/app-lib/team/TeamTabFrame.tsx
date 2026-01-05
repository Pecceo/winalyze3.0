import React from 'react';
import { StyleSheet, View } from 'react-native';

import { UI } from '@/src/modules/team/statistics/constants/ui';

const styles = StyleSheet.create({
  content: { flex: 1 },
  root: { backgroundColor: UI.colors.background, flex: 1 },
});

export function TeamTabFrame({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.root}>
      <View style={styles.content}>{children}</View>
    </View>
  );
}
