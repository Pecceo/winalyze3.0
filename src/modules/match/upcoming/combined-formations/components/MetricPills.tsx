// File: src/modules/match/upcoming/combined-formations/components/MetricPills.tsx
// Descrizione: Selettore segmented delle metriche duello (Falli/Subiti/Contrasti/Cartellino).
// Responsabilità: Presentazionale puro; propaga il cambio metrica.
// Utilizzo: In testa alla CombinedFormationsScreen.

import React, { memo, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { cf } from '../i18n/register';
import type { DuelMetric } from '../utils/propsModel';

const METRICS: DuelMetric[] = ['FALLI_FATTI', 'FALLI_SUBITI', 'CONTRASTI', 'CARTELLINO'];

export function metricLabel(metric: DuelMetric): string {
  switch (metric) {
    case 'FALLI_FATTI':
      return cf('stats.fouls', 'Falli');
    case 'FALLI_SUBITI':
      return cf('stats.fouled', 'Subiti');
    case 'CONTRASTI':
      return cf('stats.tackles', 'Contrasti');
    case 'CARTELLINO':
    default:
      return cf('stats.card', 'Cartellino');
  }
}

export const MetricPills = memo(function MetricPills({
  active,
  onChange,
}: {
  active: DuelMetric;
  onChange: (metric: DuelMetric) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.row}>
      {METRICS.map((metric) => {
        const isActive = metric === active;
        return (
          <Pressable
            key={metric}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={metricLabel(metric)}
            onPress={() => onChange(metric)}
            style={[styles.pill, isActive ? styles.pillActive : null]}
            testID={`combined-metric-${metric.toLowerCase()}`}
          >
            <Text style={[styles.pillText, isActive ? styles.pillTextActive : null]}>
              {metricLabel(metric)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

MetricPills.displayName = 'MetricPills';

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    pill: {
      alignItems: 'center',
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      flex: 1,
      justifyContent: 'center',
      paddingVertical: theme.spacing.sm,
    },
    pillActive: {
      backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
      borderColor: theme.colors.accent,
    },
    pillText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
    },
    pillTextActive: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
    },
    row: {
      flexDirection: 'row',
      gap: theme.spacing.xs,
      marginBottom: theme.spacing.md,
    },
  }) as const;
