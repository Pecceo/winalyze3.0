// File: src/modules/player/common/components/FilterChips.tsx
// Descrizione: Riga riusabile di chip per filtri nel dominio Player.
// Responsabilità: mantenere coerente il pattern outline/scroll con League Statistics,
// senza assumere nulla sulla semantica dei valori filtrati.

import React, { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

export type PlayerFilterChipOption<T extends string | number> = {
  value: T;
  label: string;
  accessibilityLabel?: string;
};

export function PlayerFilterChips<T extends string | number>({
  value,
  onChange,
  options,
  disabled = false,
  testID,
  chipTestID,
}: {
  value: T;
  onChange: (next: T) => void;
  options: PlayerFilterChipOption<T>[];
  disabled?: boolean;
  testID: string;
  chipTestID: (value: T) => string;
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
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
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

  return (
    <View style={styles.wrap} testID={testID}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
        testID={`${testID}.scroll`}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled }}
              accessibilityLabel={option.accessibilityLabel ?? option.label}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              style={[styles.chip, selected ? styles.chipActive : null]}
              testID={chipTestID(option.value)}
            >
              <Text style={[styles.chipText, selected ? styles.chipTextActive : null]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
