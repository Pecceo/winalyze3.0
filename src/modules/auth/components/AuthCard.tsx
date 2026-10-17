// File: src/modules/auth/components/AuthCard.tsx
// Descrizione: Contenitore principale per le form Auth.

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { AUTH_COLORS } from '../constants/visual';

type AuthCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export function AuthCard({ title, subtitle, children }: AuthCardProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: AUTH_COLORS.transparent,
    },
    content: {
      gap: theme.spacing.md,
    },
    subtitle: {
      color: AUTH_COLORS.textSecondary,
      marginBottom: theme.spacing.lg,
    },
    title: {
      color: AUTH_COLORS.text,
      fontSize: 29,
      lineHeight: 36,
      marginBottom: theme.spacing.xs,
    },
  });

  return (
    <View style={styles.card}>
      <Text variant="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? (
        <Text variant="bodyMuted" style={styles.subtitle}>
          {subtitle}
        </Text>
      ) : null}
      <View style={styles.content}>{children}</View>
    </View>
  );
}
