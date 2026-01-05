// File: src/modules/team/overview/components/InsightsList.tsx
// Import librerie di base
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import stili o tema
import { COLORS, RADII, SPACING, TYPO } from '../constants';
// Import helper/utilità
import { to } from '../i18n/register';
// Import tipi pubblici del modulo
import type { InsightItem } from '../types';

export function InsightsList({ items }: { items: InsightItem[] }) {
  const sorted = useMemo(() => {
    return [...items].sort((a, b) => {
      if (a.type === 'increase' && b.type === 'decrease') return -1;
      if (a.type === 'decrease' && b.type === 'increase') return 1;
      return 0;
    });
  }, [items]);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{to('insights.title', 'Insight Statistici')}</Text>
      {sorted.map((insight, idx) => (
        <View
          key={`${insight.type}-${insight.period}-${idx}`}
          style={[
            styles.item,
            { borderLeftColor: insight.type === 'increase' ? COLORS.success : COLORS.danger },
          ]}
        >
          <Text style={styles.message}>{insight.message}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    elevation: 2,
    padding: SPACING.md,
  },
  item: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderLeftWidth: 3,
    borderRadius: RADII.md,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  message: { color: COLORS.text, flex: 1, fontSize: TYPO.lead, fontWeight: '500' },
  title: {
    color: COLORS.text,
    fontSize: TYPO.heading,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
});
