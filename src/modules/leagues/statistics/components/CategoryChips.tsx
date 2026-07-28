// File: src/modules/leagues/statistics/components/CategoryChips.tsx
// Descrizione: Selettore orizzontale delle categorie statistiche (chip scrollabili).
// Responsabilità: UI di selezione categoria; nessuna logica dati.
// Utilizzo: <CategoryChips categories={...} active={field} onChange={setField} />

import React, { memo, useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

export type CategoryChipItem = {
  field: string;
  title: string;
};

export const CategoryChips = memo(function CategoryChips({
  categories,
  active,
  onChange,
}: {
  categories: CategoryChipItem[];
  active: string;
  onChange: (field: string) => void;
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
    <View style={styles.wrap} testID="league.statistics.chips">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {categories.map((category) => {
          const isActive = category.field === active;
          return (
            <Pressable
              key={category.field}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={category.title}
              onPress={() => onChange(category.field)}
              style={[styles.chip, isActive ? styles.chipActive : null]}
              testID={`league.statistics.chip.${category.field}`}
            >
              <Text style={[styles.chipText, isActive ? styles.chipTextActive : null]}>
                {category.title}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

CategoryChips.displayName = 'CategoryChips';
