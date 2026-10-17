// File: src/modules/leagues/quotes/components/LineChips.tsx
// Descrizione: Selettore orizzontale di linea (Over/Under, handicap, corner) tramite chip.
// Responsabilità: UI di selezione linea; nessuna logica dati.

import React, { memo, useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { tokens } from '../constants/tokens';

type Props = {
  label: string;
  lines: number[];
  value: number | null;
  format: (line: number) => string;
  onChange: (line: number) => void;
};

const LineChip = memo(function LineChip({
  active,
  format,
  line,
  onChange,
}: {
  active: boolean;
  format: (line: number) => string;
  line: number;
  onChange: (line: number) => void;
}) {
  const handlePress = useCallback(() => onChange(line), [line, onChange]);

  return (
    <TouchableRipple
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      borderless
      onPress={handlePress}
      style={[styles.chip, active && styles.chipActive]}
      testID={`quotes.line.${line}`}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{format(line)}</Text>
    </TouchableRipple>
  );
});

export const LineChips = memo(function LineChips({ label, lines, value, format, onChange }: Props) {
  const renderLine = useCallback(
    ({ item }: ListRenderItemInfo<number>) => (
      <LineChip active={item === value} format={format} line={item} onChange={onChange} />
    ),
    [format, onChange, value],
  );

  if (lines.length <= 1) return null;

  return (
    <View style={styles.wrap} testID="quotes.lineChips">
      <Text style={styles.label}>{label}</Text>
      <FlatList
        data={lines}
        horizontal
        keyExtractor={(line) => String(line)}
        renderItem={renderLine}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      />
    </View>
  );
});

LineChips.displayName = 'LineChips';

const styles = StyleSheet.create({
  chip: {
    borderColor: tokens.colors.border,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
  },
  chipActive: {
    backgroundColor: tokens.colors.accentSoft,
    borderColor: tokens.colors.accent,
  },
  chipText: {
    color: tokens.colors.textDim,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: tokens.colors.accent,
    fontWeight: '700',
  },
  content: {
    gap: tokens.spacing.sm,
    paddingRight: tokens.spacing.md,
  },
  label: {
    color: tokens.colors.textMuted,
    fontSize: 12,
    marginBottom: tokens.spacing.sm,
  },
  wrap: {
    marginBottom: tokens.spacing.md,
  },
});
