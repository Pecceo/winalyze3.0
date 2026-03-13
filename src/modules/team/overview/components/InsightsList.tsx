// File: src/modules/team/overview/components/InsightsList.tsx
// Import librerie di base
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Import helper/utilità
import { to } from '../i18n/register';
// Import tipi pubblici del modulo
import type { InsightItem } from '../types';

export function InsightsList({ items }: { items: InsightItem[] }) {
  const theme = useAppTheme();
  const sorted = useMemo(() => {
    return [...items].sort((a, b) => {
      if (a.type === 'increase' && b.type === 'decrease') return -1;
      if (a.type === 'decrease' && b.type === 'increase') return 1;
      return 0;
    });
  }, [items]);
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      padding: theme.spacing.md,
    },
    item: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderLeftWidth: 3,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    message: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontSize: theme.fontSizes.md,
      fontWeight: '500',
    },
    title: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.lg,
      fontWeight: '600',
      marginBottom: theme.spacing.sm,
    },
  });

  const resolveAccent = (insight: InsightItem) => {
    if (insight.polarity) {
      return insight.polarity === 'positive' ? theme.colors.success : theme.colors.danger;
    }
    const msg = insight.message.toLowerCase();
    const isFoulsAgainst = msg.includes('subito') && msg.includes('falli');
    const isAgainst = msg.includes('subito') || msg.includes('commesso');
    const isIncrease = insight.type === 'increase';
    if (isFoulsAgainst) {
      return isIncrease ? theme.colors.success : theme.colors.danger;
    }
    const isPositive = isAgainst ? !isIncrease : isIncrease;
    return isPositive ? theme.colors.success : theme.colors.danger;
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{to('insights.title', 'Insight Statistici')}</Text>
      {sorted.map((insight, idx) => (
        <View
          key={`${insight.type}-${insight.period}-${idx}`}
          style={[styles.item, { borderLeftColor: resolveAccent(insight) }]}
        >
          <Text style={styles.message}>{insight.message}</Text>
        </View>
      ))}
    </View>
  );
}
