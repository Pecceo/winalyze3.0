// File: src/modules/player/statistics/components/StatsCard.tsx
// Descrizione: Card coordinata del modulo statistics (header icona+eyebrow, slot azione, header opzionalmente premibile).
// Responsabilità: Contenitore visivo condiviso (sfondo transparent + bordo) per scoreboard e sezioni della tabella.
// Utilizzo: Wrapper di StatsScoreboard e delle sezioni di StatsTable.

import React from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

type IconComponent = React.ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;

type Props = {
  children?: React.ReactNode;
  icon?: IconComponent;
  iconColor?: string;
  title?: string;
  action?: React.ReactNode;
  onHeaderPress?: () => void;
  headerAccessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
};

export function StatsCard({
  children,
  icon: Icon,
  iconColor,
  title,
  action,
  onHeaderPress,
  headerAccessibilityLabel,
  style,
  contentStyle,
  testID,
}: Props) {
  const theme = useAppTheme();
  const accent = iconColor ?? theme.colors.accent;
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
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
  const header = showHeader ? (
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
  ) : null;

  return (
    <View style={[styles.card, style]} testID={testID}>
      {header && onHeaderPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={headerAccessibilityLabel ?? title}
          onPress={onHeaderPress}
        >
          {header}
        </Pressable>
      ) : (
        header
      )}
      {children ? <View style={contentStyle}>{children}</View> : null}
    </View>
  );
}
