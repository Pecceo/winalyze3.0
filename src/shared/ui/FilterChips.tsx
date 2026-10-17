// File: src/shared/ui/FilterChips.tsx
// Descrizione: Primitive riusabile per chip di selezione orizzontali.
// Responsabilità: mantenere un contratto visivo e accessibile comune, senza imporre
// semantica di dominio ai valori selezionati.

import React, { memo, useCallback, useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import type { ListRenderItemInfo, TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

export type FilterChipOption<T extends string | number> = {
  value: T;
  label: string;
  accessibilityLabel?: string;
};

type ChipValue = string | number;
type ChipStyles = {
  chip: ViewStyle;
  chipActive: ViewStyle;
  chipText: TextStyle;
  chipTextActive: TextStyle;
  content: ViewStyle;
  wrap: ViewStyle;
};

const FilterChip = memo(function FilterChip({
  chipTestID,
  disabled,
  onChange,
  option,
  selected,
  styles,
}: {
  chipTestID: (value: ChipValue) => string;
  disabled: boolean;
  onChange: (value: ChipValue) => void;
  option: FilterChipOption<ChipValue>;
  selected: boolean;
  styles: ChipStyles;
}) {
  const handlePress = useCallback(() => onChange(option.value), [onChange, option.value]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={option.accessibilityLabel ?? option.label}
      disabled={disabled}
      onPress={handlePress}
      style={[styles.chip, selected ? styles.chipActive : null]}
      testID={chipTestID(option.value)}
    >
      <Text style={[styles.chipText, selected ? styles.chipTextActive : null]}>{option.label}</Text>
    </Pressable>
  );
});

export function FilterChips<T extends string | number>({
  value,
  onChange,
  options,
  disabled = false,
  testID,
  chipTestID,
}: {
  value: T;
  onChange: (next: T) => void;
  options: FilterChipOption<T>[];
  disabled?: boolean;
  testID: string;
  chipTestID: (value: T) => string;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: ChipStyles = {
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
  const handleChange = useCallback((next: ChipValue) => onChange(next as T), [onChange]);
  const getChipTestID = useCallback((next: ChipValue) => chipTestID(next as T), [chipTestID]);
  const renderOption = useCallback(
    ({ item }: ListRenderItemInfo<FilterChipOption<T>>) => (
      <FilterChip
        chipTestID={getChipTestID}
        disabled={disabled}
        onChange={handleChange}
        option={item}
        selected={item.value === value}
        styles={styles}
      />
    ),
    [disabled, getChipTestID, handleChange, styles, value],
  );

  return (
    <View style={styles.wrap} testID={testID}>
      <FlatList
        data={options}
        horizontal
        keyExtractor={(option) => String(option.value)}
        renderItem={renderOption}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
        testID={`${testID}.scroll`}
      />
    </View>
  );
}
