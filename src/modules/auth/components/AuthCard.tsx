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
  const styles = createStyles(theme);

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

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.xl,
      borderWidth: 1,
      borderColor: theme.colors.border,
      shadowColor: theme.colors.black,
      shadowOpacity: 0.18,
      shadowOffset: { width: 0, height: 18 },
      shadowRadius: 30,
      elevation: 6,
    },
    title: {
      fontSize: theme.fontSizes.display,
      marginBottom: theme.spacing.xs,
    },
    subtitle: {
      marginBottom: theme.spacing.lg,
    },
    content: {
      gap: theme.spacing.md,
    },
  });
