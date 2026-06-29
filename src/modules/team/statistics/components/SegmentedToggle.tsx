// File: src/modules/team/statistics/components/SegmentedToggle.tsx
// Descrizione: Toggle a pill segmentate, generico sul tipo del valore.
// Responsabilità: UI selezione + accessibilità; usato da FiltersToggle e dal toggle heatmap.
// Utilizzo: <SegmentedToggle value={v} onChange={set} options={[{value,label}]} />

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

export type SegmentedOption<T extends string> = { value: T; label: string };

export function SegmentedToggle<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (next: T) => void;
  options: SegmentedOption<T>[];
}) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    label: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      letterSpacing: 0.4,
    },
    labelActive: { color: theme.colors.accentContrast },
    pill: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceElevated,
      borderRadius: theme.radius.pill,
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs + 2,
    },
    pillActive: { backgroundColor: theme.colors.accent },
    root: { alignSelf: 'stretch', flexDirection: 'row', gap: theme.spacing.sm, width: '100%' },
  });

  return (
    <View style={styles.root}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={[styles.pill, selected ? styles.pillActive : null]}
          >
            <Text style={[styles.label, selected ? styles.labelActive : null]} numberOfLines={1}>
              {option.label.toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
