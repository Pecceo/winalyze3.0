// File: src/modules/auth/components/AuthCard.tsx
// Descrizione: Contenitore principale per le form Auth.

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

type AuthCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export function AuthCard({ title, subtitle, children }: AuthCardProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      elevation: 6,
      padding: theme.spacing.xl,
      shadowColor: theme.colors.black,
      shadowOffset: { width: 0, height: 18 },
      shadowOpacity: 0.18,
      shadowRadius: 30,
    },
    content: {
      gap: theme.spacing.md,
    },
    subtitle: {
      marginBottom: theme.spacing.lg,
    },
    title: {
      fontSize: theme.fontSizes.display,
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
