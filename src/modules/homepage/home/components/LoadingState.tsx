// File: src/modules/homepage/home/components/LoadingState.tsx
// Descrizione: Placeholder di loading per la Home.

import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import { t } from '@/src/core/i18n';

import { useHomeTokens } from '../hooks/useHomeTokens';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = t('common.loading') }: LoadingStateProps) {
  const theme = useAppTheme();
  const { layout } = useHomeTokens();
  const items = Array.from({ length: 3 });

  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      caption: TextStyle;
      container: ViewStyle;
      row: ViewStyle;
      titleLine: ViewStyle;
    } = {
      card: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.lg,
        height: layout.cardSize,
        width: layout.cardSize,
      },
      caption: { color: theme.colors.textMuted, marginTop: theme.spacing.lg, textAlign: 'center' },
      container: { alignItems: 'center', padding: theme.spacing.xl },
      row: {
        flexDirection: 'row',
        gap: layout.cardSpacing,
        justifyContent: 'center',
        marginTop: theme.spacing.lg,
      },
      titleLine: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.md,
        height: theme.spacing.sm,
        width: theme.spacing['4xl'] * 4,
      },
    };

    return next;
  }, [theme, layout.cardSize, layout.cardSpacing]);

  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      <View style={styles.titleLine} />
      <View style={styles.row}>
        {items.map((_, idx) => (
          <View key={idx} style={styles.card} />
        ))}
      </View>
      <Text variant="caption" style={styles.caption}>
        {message}
      </Text>
    </View>
  );
}
