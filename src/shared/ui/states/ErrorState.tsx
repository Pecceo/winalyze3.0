import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { logger } from '@/core/logger/logger';
import { theme } from '@/core/theme';

export interface AppErrorStateProps {
  title?: string | undefined;
  subtitle?: string | undefined;
  onRetry?: (() => void) | undefined;
  retryLabel?: string | undefined;
  retryTestID?: string | undefined;
  secondaryActionLabel?: string | undefined;
  onSecondaryAction?: (() => void) | undefined;
  debugMessage?: string | undefined;
  accessibilityLabel?: string | undefined;
  testID?: string | undefined;
}

const DEFAULT_TITLE = 'Qualcosa e andato storto';
const RETRY_LABEL = 'Riprova';

export function AppErrorState({
  title = DEFAULT_TITLE,
  subtitle,
  onRetry,
  retryLabel,
  retryTestID,
  secondaryActionLabel,
  onSecondaryAction,
  debugMessage,
  accessibilityLabel,
  testID,
}: AppErrorStateProps) {
  useEffect(() => {
    if (debugMessage) {
      logger.debug('ui.error', debugMessage);
    }
  }, [debugMessage]);

  const showSecondary = !!secondaryActionLabel && !!onSecondaryAction;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLabel={accessibilityLabel}
      style={styles.container}
      testID={testID ?? 'error-state'}
    >
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {onRetry ? (
        <Button
          accessibilityRole="button"
          accessibilityLabel={retryLabel ?? RETRY_LABEL}
          onPress={onRetry}
          style={styles.primaryButton}
          contentStyle={styles.primaryContent}
          labelStyle={styles.primaryLabel}
          buttonColor={theme.colors.accent}
          textColor={theme.colors.black}
          testID={retryTestID ?? 'error-state-retry'}
        >
          {retryLabel ?? RETRY_LABEL}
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
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    justifyContent: 'center',
    padding: theme.spacing.lg,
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
    textAlign: 'center',
  },
  title: {
    color: theme.colors.danger,
    fontSize: theme.font.label,
    fontWeight: '700',
    textAlign: 'center',
  },
});

export { AppErrorState as ErrorState };
