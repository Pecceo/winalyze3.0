import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { theme } from '@/core/theme';

export interface AppEmptyStateProps {
  title: string;
  subtitle?: string | undefined;
  icon?: ReactNode | undefined;
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
  secondaryActionLabel?: string | undefined;
  onSecondaryAction?: (() => void) | undefined;
  accessibilityLabel?: string | undefined;
  testID?: string | undefined;
}

export function AppEmptyState({
  title,
  subtitle,
  icon,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  accessibilityLabel,
  testID,
}: AppEmptyStateProps) {
  const showPrimary = !!actionLabel && !!onAction;
  const showSecondary = !!secondaryActionLabel && !!onSecondaryAction;

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={styles.container}
      testID={testID ?? 'empty-state'}
    >
      {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {showPrimary || showSecondary ? (
        <View style={styles.actions}>
          {showPrimary ? (
            <Button
              accessibilityRole="button"
              accessibilityLabel={actionLabel}
              onPress={onAction}
              style={styles.primaryButton}
              contentStyle={styles.primaryContent}
              labelStyle={styles.primaryLabel}
              buttonColor={theme.colors.accent}
              textColor={theme.colors.black}
            >
              {actionLabel}
            </Button>
          ) : null}
          {showSecondary ? (
            <Button
              accessibilityRole="button"
              accessibilityLabel={secondaryActionLabel}
              onPress={onSecondaryAction}
              style={styles.secondaryButton}
              contentStyle={styles.secondaryContent}
              labelStyle={styles.secondaryLabel}
              mode="outlined"
            >
              {secondaryActionLabel}
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  iconWrap: {
    marginBottom: theme.spacing.sm,
  },
  primaryButton: {
    borderRadius: theme.radius.md,
  },
  primaryContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  primaryLabel: {
    color: theme.colors.black,
    fontWeight: '600',
  },
  secondaryButton: {
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: 1,
  },
  secondaryContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  secondaryLabel: {
    color: theme.colors.textPrimary,
    fontWeight: '500',
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.font.body,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  title: {
    color: theme.colors.textPrimary,
    fontSize: theme.font.label,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export { AppEmptyState as EmptyState };
