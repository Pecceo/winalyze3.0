// File: src/modules/homepage/duels/components/LoadingState.tsx
// Descrizione: Stato di caricamento generico per il modulo Compare Teams.
// Responsabilita: Mostrare skeleton e messaggio contestuale.
// Utilizzo: Step 1/2/3/4 durante fetch di leagues/teams.

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { t } from '@/src/core/i18n';
import { Text as AppText, useAppTheme } from '@/src/core/theme';

type LoadingVariant = 'cards' | 'grid';

type LoadingStateProps = {
  message?: string;
  fullScreen?: boolean;
  variant?: LoadingVariant;
  items?: number;
};

type LoadingStateStyles = {
  caption: TextStyle;
  card: ViewStyle;
  container: ViewStyle;
  fullScreen: ViewStyle;
  grid: ViewStyle;
  gridCard: ViewStyle;
  line: ViewStyle;
  lineShort: ViewStyle;
  logo: ViewStyle;
};

export function LoadingState({
  message,
  fullScreen = false,
  variant = 'cards',
  items = 6,
}: LoadingStateProps) {
  const theme = useAppTheme();
  const label = message ?? t('common.loading', 'Caricamento');

  const styles = useMemo(() => {
    const next: LoadingStateStyles = {
      caption: { color: theme.colors.textMuted, marginTop: theme.spacing.md, textAlign: 'center' },
      card: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.md,
        height: 120,
        marginBottom: theme.spacing.md,
        width: '100%',
      },
      container: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: theme.spacing.lg,
      },
      fullScreen: { flex: 1 },
      grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
      gridCard: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        marginBottom: theme.spacing.md,
        padding: theme.spacing.md,
        width: '48%',
      },
      line: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        height: 12,
        marginTop: 4,
      },
      lineShort: { width: '60%' },
      logo: {
        alignSelf: 'center',
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        height: 64,
        marginBottom: theme.spacing.sm,
        width: 64,
      },
    };

    return next;
  }, [theme]);

  return (
    <View
      style={[styles.container, fullScreen && styles.fullScreen]}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      {variant === 'grid' ? (
        <SkeletonGrid items={items} styles={styles} />
      ) : (
        <>
          <View style={styles.card} />
          <View style={styles.card} />
        </>
      )}
      {message ? (
        <AppText variant="caption" style={styles.caption}>
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

function SkeletonGrid({
  items,
  styles,
}: {
  items: number;
  styles: LoadingStateStyles;
}) {
  return (
    <View style={styles.grid} accessibilityLabel="Caricamento" accessibilityRole="progressbar">
      {Array.from({ length: items }).map((_, i) => (
        <View key={i} style={styles.gridCard}>
          <View style={styles.logo} />
          <View style={styles.line} />
          <View style={[styles.line, styles.lineShort]} />
        </View>
      ))}
    </View>
  );
}
