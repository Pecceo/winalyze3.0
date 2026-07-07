// File: src/modules/team/statistics/components/SegmentedToggle.tsx
// Descrizione: Toggle a pill segmentate, generico sul tipo del valore.
// Responsabilità: UI selezione + accessibilità; usato da FiltersToggle e dal toggle heatmap.
// Utilizzo: <SegmentedToggle value={v} onChange={set} options={[{value,label}]} />

import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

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
  const styles = useMemo(() => {
    const next: {
      label: TextStyle;
      labelActive: TextStyle;
      root: ViewStyle;
      segment: ViewStyle;
      segmentActive: ViewStyle;
    } = {
      label: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        letterSpacing: 0.6,
      },
      labelActive: { color: theme.colors.accentContrast },
      root: {
        alignSelf: 'stretch',
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        marginBottom: theme.spacing.md,
        padding: 3,
        width: '100%',
      },
      segment: {
        alignItems: 'center',
        borderRadius: theme.radius.pill,
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
      },
      segmentActive: { backgroundColor: theme.colors.accent },
    };

    return next;
  }, [theme]);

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
            style={[styles.segment, selected ? styles.segmentActive : null]}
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
