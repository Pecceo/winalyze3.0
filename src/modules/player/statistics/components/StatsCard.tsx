// File: src/modules/player/statistics/components/StatsCard.tsx
// Descrizione: Card coordinata del modulo statistics (header icona+eyebrow, slot azione, header opzionalmente premibile).
// Responsabilità: Contenitore visivo condiviso (sfondo transparent + bordo) per le sezioni della tabella.
// Utilizzo: Wrapper delle sezioni di StatsTable.

import React from 'react';
import { Pressable, View, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { CardSectionHeader, type CardSectionHeaderIcon } from '@/shared/ui/CardSectionHeader';

type Props = {
  children?: React.ReactNode;
  icon?: CardSectionHeaderIcon;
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
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
  });

  const showHeader = Boolean(title || Icon || action);
  const headerProps = {
    ...(action !== undefined ? { action } : {}),
    ...(Icon !== undefined ? { icon: Icon } : {}),
    ...(iconColor !== undefined ? { iconColor } : {}),
    ...(title !== undefined ? { title } : {}),
  };
  const header = showHeader ? (
    <CardSectionHeader {...headerProps} />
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
