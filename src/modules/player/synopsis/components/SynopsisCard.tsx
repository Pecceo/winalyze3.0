// File: src/modules/player/synopsis/components/SynopsisCard.tsx
// Descrizione: Card coordinata del modulo synopsis (header con icona accentata + eyebrow, body, slot azione).
// Responsabilità: Fornire un contenitore visivo condiviso e coerente a tutte le sezioni della panoramica.
// Utilizzo: Wrapper di SeasonSummaryCard, SuperpowersList, PositionRatingsField, ProsCons.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useAppTheme } from '@/core/theme';

type IconComponent = React.ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;

type Props = {
  children: React.ReactNode;
  icon?: IconComponent;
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
  const accent = iconColor ?? theme.colors.accent;
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
      marginBottom: theme.spacing.md,
    },
    headerLeft: {
      alignItems: 'center',
      flexDirection: 'row',
      flexShrink: 1,
      gap: theme.spacing.sm,
      minWidth: 0,
    },
    iconChip: {
      alignItems: 'center',
      backgroundColor: theme.colors.accentSoft,
      borderRadius: theme.radius.sm,
      height: 30,
      justifyContent: 'center',
      width: 30,
    },
    title: {
      color: theme.colors.textPrimary,
      flexShrink: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
  });

  const showHeader = Boolean(title || Icon || action);
  const Container = animated ? Animated.View : View;
  const containerProps = animated ? { entering: FadeIn.duration(200) } : {};

  return (
    <Container style={[styles.card, style]} testID={testID} {...containerProps}>
      {showHeader ? (
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {Icon ? (
              <View style={styles.iconChip}>
                <Icon color={accent} size={17} strokeWidth={2.4} />
              </View>
            ) : null}
            {title ? (
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
            ) : null}
          </View>
          {action ? <View>{action}</View> : null}
        </View>
      ) : null}
      <View style={contentStyle}>{children}</View>
    </Container>
  );
}
