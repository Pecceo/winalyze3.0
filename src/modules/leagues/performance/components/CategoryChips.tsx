// File: src/modules/leagues/performance/components/CategoryChips.tsx
// Descrizione: Selettore orizzontale delle categorie della griglia Rendimenti
//   (Attacco/Costruzione/Difesa/Disciplina): cambia le colonne mostrate.
// Responsabilità: UI di selezione categoria; nessuna logica dati.
// Utilizzo: <CategoryChips categories={...} active={key} onChange={setCategory} />

import React, { memo, useCallback, useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import type { ListRenderItemInfo, TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import type { PerfCategory, PerfCategoryKey } from '../utils/grid';

type ChipStyles = {
  chip: ViewStyle;
  chipActive: ViewStyle;
  chipText: TextStyle;
  chipTextActive: TextStyle;
  content: ViewStyle;
  wrap: ViewStyle;
};

const CategoryChip = memo(function CategoryChip({
  category,
  isActive,
  onChange,
  styles,
}: {
  category: PerfCategory;
  isActive: boolean;
  onChange: (key: PerfCategoryKey) => void;
  styles: ChipStyles;
}) {
  const handlePress = useCallback(() => onChange(category.key), [category.key, onChange]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={category.title}
      onPress={handlePress}
      style={[styles.chip, isActive ? styles.chipActive : null]}
      testID={`league.performance.category.${category.key}`}
    >
      <Text style={[styles.chipText, isActive ? styles.chipTextActive : null]}>
        {category.title}
      </Text>
    </Pressable>
  );
});

export const CategoryChips = memo(function CategoryChips({
  categories,
  active,
  onChange,
}: {
  categories: PerfCategory[];
  active: PerfCategoryKey;
  onChange: (key: PerfCategoryKey) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: ChipStyles = {
      chip: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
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
  const renderCategory = useCallback(
    ({ item }: ListRenderItemInfo<PerfCategory>) => (
      <CategoryChip
        category={item}
        isActive={item.key === active}
        onChange={onChange}
        styles={styles}
      />
    ),
    [active, onChange, styles],
  );

  return (
    <View style={styles.wrap} testID="league.performance.categories">
      <FlatList
        data={categories}
        horizontal
        keyExtractor={(category) => category.key}
        renderItem={renderCategory}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      />
    </View>
  );
});

CategoryChips.displayName = 'CategoryChips';
