// File: src/modules/leagues/performance/components/MetricChips.tsx
// Descrizione: Selettore orizzontale delle metriche performance (chip scrollabili).
// Responsabilità: UI di selezione metrica; nessuna logica dati.
// Utilizzo: <MetricChips metrics={...} active={key} onChange={setKey} />

import React, { memo, useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import type { MetricDef, MetricKey } from '../utils/metrics';

export const MetricChips = memo(function MetricChips({
  metrics,
  active,
  onChange,
}: {
  metrics: MetricDef[];
  active: MetricKey;
  onChange: (key: MetricKey) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      chip: ViewStyle;
      chipActive: ViewStyle;
      chipText: TextStyle;
      chipTextActive: TextStyle;
      content: ViewStyle;
      wrap: ViewStyle;
    } = {
      chip: {
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      chipActive: {
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.accent,
      },
      chipText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      chipTextActive: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
      },
      content: { gap: theme.spacing.xs, paddingRight: theme.spacing.lg },
      wrap: { marginBottom: theme.spacing.md },
    };
    return next;
  }, [theme]);

  return (
    <View style={styles.wrap} testID="league.performance.chips">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {metrics.map((metric) => {
          const isActive = metric.key === active;
          return (
            <Pressable
              key={metric.key}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={metric.title}
              onPress={() => onChange(metric.key)}
              style={[styles.chip, isActive ? styles.chipActive : null]}
              testID={`league.performance.chip.${metric.key}`}
            >
              <Text style={[styles.chipText, isActive ? styles.chipTextActive : null]}>
                {metric.title}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

MetricChips.displayName = 'MetricChips';
