// File: src/modules/leagues/referee/components/MetricChips.tsx
// Descrizione: Selettore metrica del ranking arbitri (chip). Il chip attivo ordina e mostra
//   la direzione (freccia); un tap sul chip attivo inverte l'ordinamento.
// Responsabilità: UI di selezione metrica; nessuna logica dati.

import { ArrowDown, ArrowUp } from 'lucide-react-native';
import React, { memo, useCallback, useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import type { ListRenderItemInfo, TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import type { SortDirection } from '../types';
import type { RefereeMetricDef, RefereeMetricKey } from '../utils/refereeMetrics';

type Props = {
  metrics: RefereeMetricDef[];
  active: RefereeMetricKey;
  direction: SortDirection;
  onSelect: (key: RefereeMetricKey) => void;
};

type ChipStyles = {
  chip: ViewStyle;
  chipActive: ViewStyle;
  chipText: TextStyle;
  chipTextActive: TextStyle;
  content: ViewStyle;
  wrap: ViewStyle;
};

const MetricChip = memo(function MetricChip({
  direction,
  isActive,
  metric,
  onSelect,
  styles,
}: {
  direction: SortDirection;
  isActive: boolean;
  metric: RefereeMetricDef;
  onSelect: (key: RefereeMetricKey) => void;
  styles: ChipStyles;
}) {
  const theme = useAppTheme();
  const handlePress = useCallback(() => onSelect(metric.key), [metric.key, onSelect]);
  const Arrow = direction === 'asc' ? ArrowUp : ArrowDown;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={metric.title}
      onPress={handlePress}
      style={[styles.chip, isActive ? styles.chipActive : null]}
      testID={`league.referee.chip.${metric.key}`}
    >
      <Text style={[styles.chipText, isActive ? styles.chipTextActive : null]}>{metric.title}</Text>
      {isActive ? <Arrow size={13} color={theme.colors.accent} /> : null}
    </Pressable>
  );
});

export const MetricChips = memo(function MetricChips({
  metrics,
  active,
  direction,
  onSelect,
}: Props) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: ChipStyles = {
      chip: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      chipActive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.accent,
      },
      chipText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      chipTextActive: { color: theme.colors.accent, fontFamily: theme.fonts.bold },
      content: { gap: theme.spacing.xs, paddingRight: theme.spacing.lg },
      wrap: { marginBottom: theme.spacing.md },
    };
    return next;
  }, [theme]);
  const renderMetric = useCallback(
    ({ item }: ListRenderItemInfo<RefereeMetricDef>) => (
      <MetricChip
        direction={direction}
        isActive={item.key === active}
        metric={item}
        onSelect={onSelect}
        styles={styles}
      />
    ),
    [active, direction, onSelect, styles],
  );

  return (
    <View style={styles.wrap} testID="league.referee.chips">
      <FlatList
        data={metrics}
        horizontal
        keyExtractor={(metric) => metric.key}
        renderItem={renderMetric}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      />
    </View>
  );
});

MetricChips.displayName = 'MetricChips';
