import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants';

type Props = {
  email?: string | null;
  username?: string | null;
};

export function ProfileHeaderCard({ email, username }: Props) {
  const theme = useAppTheme();
  const displayName = username ?? COPY.userUnknownName;

  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      email: TextStyle;
      name: TextStyle;
    } = {
      card: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.xl,
        padding: theme.spacing.xl,
      },
      email: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSizes.sm,
        marginTop: theme.spacing.xs,
      },
      name: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg, fontWeight: '700' },
    };

    return next;
  }, [theme]);

  return (
    <Surface style={styles.card} elevation={1}>
      <View>
        <Text variant="label" style={styles.name}>
          {displayName}
        </Text>
        {email ? (
          <Text variant="caption" style={styles.email}>
            {email}
          </Text>
        ) : null}
      </View>
    </Surface>
  );
}
