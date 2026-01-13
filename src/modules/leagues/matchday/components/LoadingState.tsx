// File: src/modules/leagues/matchday/components/LoadingState.tsx
// Descrizione: Stato di caricamento riutilizzabile per il modulo leagues/matchday.
// Responsabilità: Mostrare un indicatore di caricamento con messaggio coerente.
// Utilizzo: <LoadingState message={t('leagues.matchday.loading')} />

// Import librerie e risorse
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { md } from '../i18n/register';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = md('loading', 'Caricamento partite...'),
}: LoadingStateProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    caption: {
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.md,
      textAlign: 'center',
    },
    container: { paddingVertical: theme.spacing.md },
  });
  const ui = useMemo(() => createSkeletonStyles(theme), [theme]);

  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      <SkeletonMatchList theme={theme} styles={ui} />
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}

type RNDimensionValue = number | `${number}%`;

function Bar({
  w,
  h,
  r = 8,
  color,
}: {
  w: RNDimensionValue;
  h: number;
  r?: number;
  color: string;
}) {
  return (
    <View
      style={{
        width: w,
        height: h,
        borderRadius: r,
        backgroundColor: color,
      }}
    />
  );
}

function SkeletonCard({
  theme,
  styles,
}: {
  theme: ReturnType<typeof useAppTheme>;
  styles: ReturnType<typeof createSkeletonStyles>;
}) {
  return (
    <View style={styles.card}>
      <Bar w={60} h={4} r={4} color={theme.colors.surfaceAlt} />
      <View style={styles.row}>
        <View style={styles.col}>
          <View style={styles.teamRow}>
            <Bar w={24} h={24} r={12} color={theme.colors.surfaceAlt} />
            <Bar w={140} h={14} r={6} color={theme.colors.surfaceAlt} />
          </View>
          <View style={styles.teamRow}>
            <Bar w={24} h={24} r={12} color={theme.colors.surfaceAlt} />
            <Bar w={120} h={14} r={6} color={theme.colors.surfaceAlt} />
          </View>
        </View>
        <Bar w={48} h={16} r={6} color={theme.colors.surfaceAlt} />
      </View>
    </View>
  );
}

function SkeletonMatchList({
  theme,
  styles,
}: {
  theme: ReturnType<typeof useAppTheme>;
  styles: ReturnType<typeof createSkeletonStyles>;
}) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Bar w={120} h={16} r={8} color={theme.colors.surfaceAlt} />
      </View>
      <SkeletonCard theme={theme} styles={styles} />
      <SkeletonCard theme={theme} styles={styles} />
      <SkeletonCard theme={theme} styles={styles} />

      <View style={styles.header}>
        <Bar w={100} h={16} r={8} color={theme.colors.surfaceAlt} />
      </View>
      <SkeletonCard theme={theme} styles={styles} />
      <SkeletonCard theme={theme} styles={styles} />
    </View>
  );
}

type SkeletonStyles = {
  card: ViewStyle;
  col: ViewStyle;
  container: ViewStyle;
  header: ViewStyle;
  row: ViewStyle;
  teamRow: ViewStyle;
};

const createSkeletonStyles = (theme: ReturnType<typeof useAppTheme>): SkeletonStyles => ({
  card: {
    backgroundColor: theme.colors.transparent,
    borderColor: theme.colors.glassBorder,
    borderRadius: theme.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: theme.spacing.sm,
    padding: theme.spacing.md,
  },
  col: { flex: 1 },
  container: { paddingBottom: theme.spacing.md },
  header: {
    alignItems: 'center',
    backgroundColor: theme.colors.transparent,
    borderColor: theme.colors.glassBorder,
    borderRadius: theme.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
  },
  teamRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingVertical: 6,
  },
});
