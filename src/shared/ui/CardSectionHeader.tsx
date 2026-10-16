import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

export type CardSectionHeaderIcon = React.ComponentType<{
  color?: string;
  size?: number;
  strokeWidth?: number;
}>;

type CardSectionHeaderProps = {
  action?: React.ReactNode;
  icon?: CardSectionHeaderIcon;
  iconColor?: string;
  style?: StyleProp<ViewStyle>;
  title?: string;
};

export function CardSectionHeader({
  action,
  icon: Icon,
  iconColor,
  style,
  title,
}: CardSectionHeaderProps) {
  const theme = useAppTheme();
  const accent = iconColor ?? theme.colors.accent;
  const styles = StyleSheet.create({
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

  return (
    <View style={[styles.header, style]}>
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
  );
}
