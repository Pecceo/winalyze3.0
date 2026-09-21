// File: src/modules/leagues/quotes/components/LineChips.tsx
// Descrizione: Selettore orizzontale di linea (Over/Under, handicap, corner) tramite chip.
// Responsabilità: UI di selezione linea; nessuna logica dati.

import React, { memo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { tokens } from '../constants/tokens';

type Props = {
  label: string;
  lines: number[];
  value: number | null;
  format: (line: number) => string;
  onChange: (line: number) => void;
};

export const LineChips = memo(function LineChips({ label, lines, value, format, onChange }: Props) {
  if (lines.length <= 1) return null;

  return (
    <View style={styles.wrap} testID="quotes.lineChips">
      <Text style={styles.label}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {lines.map((line) => {
          const active = line === value;
          return (
            <TouchableRipple
              key={line}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              borderless
              onPress={() => onChange(line)}
              style={[styles.chip, active && styles.chipActive]}
              testID={`quotes.line.${line}`}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{format(line)}</Text>
            </TouchableRipple>
          );
        })}
      </ScrollView>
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
