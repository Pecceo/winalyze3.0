// File: src/modules/team/overview/components/InsightsList.tsx
// Descrizione: Lista insight statistici con icona di trend e accento coerente alla polarità.

import { Lightbulb, TrendingDown, TrendingUp } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { to } from '../i18n/register';
import type { InsightItem } from '../types';

import { TeamCard } from './TeamCard';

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
    item: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    itemDivider: {
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
    },
    message: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontSize: theme.fontSizes.sm,
      lineHeight: 19,
    },
  });

  const resolvePositive = (insight: InsightItem) => {
    if (insight.polarity) {
      return insight.polarity === 'positive';
    }
    const msg = insight.message.toLowerCase();
    const isFoulsAgainst = msg.includes('subito') && msg.includes('falli');
    const isAgainst = msg.includes('subito') || msg.includes('commesso');
    const isIncrease = insight.type === 'increase';
    if (isFoulsAgainst) {
      return isIncrease;
    }
    return isAgainst ? !isIncrease : isIncrease;
  };

  return (
    <TeamCard
      icon={Lightbulb}
      iconColor={theme.colors.warning}
      title={to('insights.title', 'Insight statistici')}
    >
      {sorted.map((insight, idx) => {
        const isPositive = resolvePositive(insight);
        const accent = isPositive ? theme.colors.success : theme.colors.danger;
        const TrendIcon = isPositive ? TrendingUp : TrendingDown;
        return (
          <View
            key={`${insight.type}-${insight.period}-${insight.context}`}
            style={[styles.item, idx > 0 ? styles.itemDivider : null]}
          >
            <TrendIcon color={accent} size={18} strokeWidth={2.4} />
            <Text style={styles.message}>{insight.message}</Text>
          </View>
        );
      })}
    </TeamCard>
  );
}
