import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EnvBootstrapError } from '@/core/config/env';
import { t, useLocale } from '@/core/i18n';

const BOOTSTRAP_ERROR_COLORS = {
  action: '#3b82f6',
  actionLabel: '#f8fafc',
  background: '#020617',
  border: 'rgba(148, 163, 184, 0.25)',
  card: '#0f172a',
  detail: '#cbd5e1',
  message: '#e2e8f0',
} as const;

const styles = StyleSheet.create({
  action: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: BOOTSTRAP_ERROR_COLORS.action,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  actionLabel: {
    color: BOOTSTRAP_ERROR_COLORS.actionLabel,
    fontSize: 15,
    fontWeight: '600',
  },
  card: {
    backgroundColor: BOOTSTRAP_ERROR_COLORS.card,
    borderColor: BOOTSTRAP_ERROR_COLORS.border,
    borderRadius: 24,
    borderWidth: 1,
    marginHorizontal: 24,
    padding: 24,
  },
  container: {
    backgroundColor: BOOTSTRAP_ERROR_COLORS.background,
    flex: 1,
    justifyContent: 'center',
  },
  detail: {
    color: BOOTSTRAP_ERROR_COLORS.detail,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  message: {
    color: BOOTSTRAP_ERROR_COLORS.message,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  title: {
    color: BOOTSTRAP_ERROR_COLORS.actionLabel,
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
});

function describeBootstrapError(error: unknown) {
  if (error instanceof EnvBootstrapError) {
    return {
      title: t('bootstrap.configuration.title'),
      message: t('bootstrap.configuration.message'),
      details: error.issues,
    };
  }

  if (error instanceof Error) {
    return {
      title: t('bootstrap.startup.title'),
      message: error.message,
      details: [] as string[],
    };
  }

  return {
    title: t('bootstrap.startup.title'),
    message: t('bootstrap.startup.message'),
    details: [] as string[],
  };
}

type BootstrapErrorScreenProps = {
  error: unknown;
  onRetry: () => void;
};

export function BootstrapErrorScreen({ error, onRetry }: BootstrapErrorScreenProps) {
  useLocale();
  const { title, message, details } = describeBootstrapError(error);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        {details.map((detail) => (
          <Text key={detail} style={styles.detail}>
            - {detail}
          </Text>
        ))}
        <Pressable onPress={onRetry} style={styles.action}>
          <Text style={styles.actionLabel}>{t('bootstrap.retry')}</Text>
        </Pressable>
      </View>
    </View>
  );
}
