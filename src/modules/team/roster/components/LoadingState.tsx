// File: src/modules/team/roster/components/LoadingState.tsx
// Descrizione: Stato loading.
// Utilizzo: <LoadingState />

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { rosterTokens as tokens } from '../constants/ui';
import { tr } from '../i18n/register';

export function LoadingState() {
  return (
    <View style={styles.root}>
      <View style={styles.skeletonRow}>
        <View style={styles.skeletonAvatar} />
        <View style={styles.skeletonInfo}>
          <View style={styles.skeletonLineLarge} />
          <View style={styles.skeletonLineSmall} />
        </View>
      </View>
      <View style={styles.skeletonRow}>
        <View style={styles.skeletonAvatar} />
        <View style={styles.skeletonInfo}>
          <View style={styles.skeletonLineLarge} />
          <View style={styles.skeletonLineSmall} />
        </View>
      </View>
      <Text style={styles.caption}>{tr('loading', 'Caricamento rosa...')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: tokens.colors.textMuted, marginTop: tokens.spacing.sm },
  root: {
    alignItems: 'center',
    backgroundColor: tokens.colors.bg,
    justifyContent: 'center',
    padding: tokens.spacing.lg,
  },
  skeletonAvatar: {
    backgroundColor: tokens.colors.border,
    borderRadius: tokens.sizes.radius,
    height: tokens.sizes.avatar,
    width: tokens.sizes.avatar,
  },
  skeletonInfo: { flex: 1, marginLeft: tokens.spacing.md },
  skeletonLineLarge: {
    backgroundColor: tokens.colors.border,
    borderRadius: 6,
    height: 16,
    marginBottom: 8,
    width: '80%',
  },
  skeletonLineSmall: {
    backgroundColor: tokens.colors.border,
    borderRadius: 6,
    height: 12,
    width: '50%',
  },
  skeletonRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: tokens.spacing.md,
    width: '100%',
  },
});
