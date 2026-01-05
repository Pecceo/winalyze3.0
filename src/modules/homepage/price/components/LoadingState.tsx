// File: src/modules/homepage/price/components/LoadingState.tsx
// Descrizione: Skeleton loading per la lista piani.
// Responsabilita: Mostrare placeholder coerenti con le card prezzo.

import React, { useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hp } from '../i18n/register';

type LoadingStateProps = {
  cardWidth?: number;
  cardHeight?: number;
};

type LoadingStyles = {
  card: ViewStyle;
  cardLine: ViewStyle;
  cardLineShort: ViewStyle;
  container: ViewStyle;
  label: TextStyle;
  pill: ViewStyle;
  priceRow: ViewStyle;
  spacer: ViewStyle;
};

export function LoadingState({ cardWidth, cardHeight }: LoadingStateProps) {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const safeWidth = Math.max(width, 320);
  const safeHeight = Math.max(height, 640);
  const resolvedWidth =
    cardWidth ?? Math.min(safeWidth - theme.spacing.lg * 2 - theme.spacing.xl, 420);
  const resolvedHeight = cardHeight ?? Math.min(safeHeight * 0.68, 560);
  const label = hp('loading', 'Caricamento piani...');

  const styles = useMemo(() => {
    const next: LoadingStyles = {
      card: {
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        height: resolvedHeight,
        padding: theme.spacing.xl,
        width: resolvedWidth,
      },
      cardLine: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        height: 12,
        marginTop: theme.spacing.sm,
        opacity: 0.7,
        width: '80%',
      },
      cardLineShort: { width: '55%' },
      container: {
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.xl,
      },
      label: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        marginTop: theme.spacing.lg,
        textAlign: 'center',
      },
      pill: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.xl,
        height: 24,
        opacity: 0.8,
        width: '35%',
      },
      priceRow: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.md,
        height: 24,
        marginTop: theme.spacing.lg,
        opacity: 0.8,
        width: '50%',
      },
      spacer: { width: theme.spacing.md },
    };

    return next;
  }, [theme, resolvedHeight, resolvedWidth]);

  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={styles.pill} />
          <View style={styles.priceRow} />
          <View style={styles.cardLine} />
          <View style={[styles.cardLine, styles.cardLineShort]} />
          <View style={styles.cardLine} />
        </View>
        <View style={styles.spacer} />
        <View style={styles.card} />
      </View>
      <AppText style={styles.label}>{label}</AppText>
    </View>
  );
}
