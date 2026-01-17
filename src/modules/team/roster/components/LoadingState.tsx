// File: src/modules/team/roster/components/LoadingState.tsx
// Descrizione: Stato loading.
// Utilizzo: <LoadingState />

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { tr } from '../i18n/register';

export function LoadingState() {
  const theme = useAppTheme();
  const avatarSize = theme.spacing['6xl'] + theme.spacing.xs;
  const styles = StyleSheet.create({
    caption: { color: theme.colors.textMuted, marginTop: theme.spacing.sm },
    root: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      justifyContent: 'center',
      padding: theme.spacing.lg,
    },
    skeletonAvatar: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.md,
      height: avatarSize,
      width: avatarSize,
    },
    skeletonInfo: { flex: 1, marginLeft: theme.spacing.md },
    skeletonLineLarge: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      height: 16,
      marginBottom: theme.spacing.sm,
      width: '80%',
    },
    skeletonLineSmall: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      height: 12,
      width: '50%',
    },
    skeletonRow: {
      alignItems: 'center',
      flexDirection: 'row',
      marginBottom: theme.spacing.md,
      width: '100%',
    },
  });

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
