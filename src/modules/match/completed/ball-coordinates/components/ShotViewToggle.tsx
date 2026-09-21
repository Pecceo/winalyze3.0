// File: src/modules/match/completed/ball-coordinates/components/ShotViewToggle.tsx
// Descrizione: Toggle segmentato tra vista Campo e vista Porta.
// Utilizzo: Tab Ball Coordinates.

import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import type { ShotView } from '../types';

export function ShotViewToggle({
  value,
  onChange,
}: {
  value: ShotView;
  onChange: (next: ShotView) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        item: {
          alignItems: 'center',
          borderRadius: theme.radius.md,
          flex: 1,
          paddingVertical: theme.spacing.sm,
        },
        itemActive: { backgroundColor: theme.colors.accent },
        label: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.sm,
        },
        labelActive: { color: theme.colors.accentContrast },
        row: {
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: theme.radius.md,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          padding: 3,
        },
      }) as const,
    [theme],
  );

  const options: Array<{ key: ShotView; label: string }> = [
    { key: 'pitch', label: bc('view.pitch', 'Campo') },
    { key: 'goal', label: bc('view.goal', 'Porta') },
  ];

  return (
    <View style={styles.row}>
      {options.map((option) => {
        const active = value === option.key;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.key)}
            style={[styles.item, active && styles.itemActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
