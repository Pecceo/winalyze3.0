import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants';

type Props = {
  email?: string | null;
  username?: string | null;
  planName?: string | null;
};

export function ProfileHeaderCard({ email, username, planName }: Props) {
  const theme = useAppTheme();
  const displayName = username ?? COPY.userUnknownName;

  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      email: TextStyle;
      name: TextStyle;
      planLabel: TextStyle;
      planRow: ViewStyle;
      planValue: TextStyle;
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
      planLabel: {
        color: theme.colors.textSecondary,
        marginRight: theme.spacing.xs,
      },
      planRow: {
        flexDirection: 'row',
        marginTop: theme.spacing.sm,
      },
      planValue: { color: theme.colors.textPrimary, fontWeight: '600' },
    };

    return next;
  }, [theme]);

  return (
    <Surface style={styles.card} elevation={1}>
      <View>
        <Text variant="label" style={styles.name}>
          {displayName}
        </Text>
        <Text variant="caption" style={styles.email}>
          {email ?? COPY.demoEmail}
        </Text>
        <View style={styles.planRow}>
          <Text variant="caption" style={styles.planLabel}>
            {COPY.planLabel}
          </Text>
          <Text variant="caption" style={styles.planValue}>
            {planName ?? COPY.planUnknown}
          </Text>
        </View>
      </View>
    </Surface>
  );
}
