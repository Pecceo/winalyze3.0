// File: src/modules/homepage/account/components/LoadingState.tsx
// Descrizione: Skeleton di caricamento per Account.

import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text } from '@/core/theme';
import { useAccountTheme as useAppTheme } from '@/modules/homepage/account/components/accountTheme';

import { COPY } from '../constants';

export function LoadingState() {
  const theme = useAppTheme();

  const styles = useMemo(() => {
    const next: {
      caption: TextStyle;
      container: ViewStyle;
      headerLine: ViewStyle;
      headerWrap: ViewStyle;
      item: ViewStyle;
      row: ViewStyle;
      titleLine: ViewStyle;
    } = {
      caption: {
        color: theme.colors.textSecondary,
        marginTop: theme.spacing.lg,
        textAlign: 'center',
      },
      container: { flex: 1, justifyContent: 'center', padding: theme.spacing.xl },
      headerLine: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        height: theme.spacing.sm,
        marginTop: theme.spacing.sm,
      },
      headerWrap: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.md,
        gap: theme.spacing.sm,
        marginTop: theme.spacing.lg,
        padding: theme.spacing.lg,
      },
      item: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        height: theme.spacing.sm,
      },
      row: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.md,
        marginTop: theme.spacing.lg,
        padding: theme.spacing.lg,
      },
      titleLine: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        height: theme.spacing.sm,
        width: theme.spacing['4xl'] * 2,
      },
    };

    return next;
  }, [theme]);

  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel={COPY.loading}
      testID="account.loading"
    >
      <View style={styles.titleLine} />
      <View style={styles.headerWrap}>
        <View style={styles.headerLine} />
        <View style={styles.headerLine} />
      </View>
      <View style={styles.row}>
        <View style={styles.item} />
        <View style={[styles.item, { marginTop: theme.spacing.sm }]} />
        <View style={[styles.item, { marginTop: theme.spacing.sm }]} />
      </View>
      <Text variant="caption" style={styles.caption}>
        {COPY.loading}
      </Text>
    </View>
  );
}
