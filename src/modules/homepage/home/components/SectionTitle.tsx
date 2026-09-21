// File: src/modules/homepage/home/components/SectionTitle.tsx
// Descrizione: Titolo sezione riusabile per la Home, con chip conteggio opzionale.

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { withAlpha } from '../lib/color';

interface SectionTitleProps {
  children: string;
  count?: number;
}

export function SectionTitle({ children, count }: SectionTitleProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    chip: {
      backgroundColor: withAlpha(theme.colors.accent, 0.16),
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 1,
    },
    chipText: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    row: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
  });

  return (
    <View style={styles.row}>
      <Text variant="sectionTitle">{children}</Text>
      {typeof count === 'number' ? (
        <View style={styles.chip}>
          <Text style={styles.chipText}>{String(count)}</Text>
        </View>
      ) : null}
    </View>
  );
}
