// File: src/modules/player/synopsis/components/SynopsisCard.tsx
// Descrizione: Card coordinata del modulo synopsis (header con icona accentata + eyebrow, body, slot azione).
// Responsabilità: Fornire un contenitore visivo condiviso e coerente a tutte le sezioni della panoramica.
// Utilizzo: Wrapper di SeasonSummaryCard, SuperpowersList, PositionRatingsField, ProsCons.

import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useAppTheme } from '@/core/theme';
import { CardSectionHeader, type CardSectionHeaderIcon } from '@/shared/ui/CardSectionHeader';

type Props = {
  children: React.ReactNode;
  icon?: CardSectionHeaderIcon;
  iconColor?: string;
  title?: string;
  action?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
  animated?: boolean;
};

export function SynopsisCard({
  children,
  icon: Icon,
  iconColor,
  title,
  action,
  style,
  contentStyle,
  testID,
  animated = true,
}: Props) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
    header: {
      marginBottom: theme.spacing.md,
    },
  });

  const showHeader = Boolean(title || Icon || action);
  const Container = animated ? Animated.View : View;
  const containerProps = animated ? { entering: FadeIn.duration(200) } : {};
  const headerProps = {
    ...(action !== undefined ? { action } : {}),
    ...(Icon !== undefined ? { icon: Icon } : {}),
    ...(iconColor !== undefined ? { iconColor } : {}),
    style: styles.header,
    ...(title !== undefined ? { title } : {}),
  };

  return (
    <Container style={[styles.card, style]} testID={testID} {...containerProps}>
      {showHeader ? (
        <CardSectionHeader {...headerProps} />
      ) : null}
      <View style={contentStyle}>{children}</View>
    </Container>
  );
}
