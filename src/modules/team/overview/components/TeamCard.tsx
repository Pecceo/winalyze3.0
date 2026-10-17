// File: src/modules/team/overview/components/TeamCard.tsx
// Descrizione: Card coordinata del modulo team/overview (header icona accentata + eyebrow, body, slot azione).
// Responsabilità: Contenitore visivo condiviso (sfondo transparent) per forma/performance/leaders/insight.

import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { CardSectionHeader, type CardSectionHeaderIcon } from '@/shared/ui/CardSectionHeader';

type Props = {
  children?: React.ReactNode;
  icon?: CardSectionHeaderIcon;
  iconColor?: string;
  title?: string;
  action?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
};

export function TeamCard({
  children,
  icon: Icon,
  iconColor,
  title,
  action,
  style,
  contentStyle,
  testID,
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

  return (
    <View style={[styles.card, style]} testID={testID}>
      {showHeader ? (
        <CardSectionHeader
          action={action}
          icon={Icon}
          iconColor={iconColor}
          style={styles.header}
          title={title}
        />
      ) : null}
      {children ? <View style={contentStyle}>{children}</View> : null}
    </View>
  );
}
