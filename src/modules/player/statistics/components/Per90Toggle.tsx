// File: src/modules/player/statistics/components/Per90Toggle.tsx
// Descrizione: Controllo segmentato per passare tra medie (Media) e valori per 90 minuti (x90').
// Responsabilità: Consentire la scelta della metrica riflettendo lo stato visivo.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { ps } from '../i18n/register';

export function Per90Toggle({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo<{
    label: TextStyle;
    labelActive: TextStyle;
    root: ViewStyle;
    segment: ViewStyle;
    segmentActive: ViewStyle;
  }>(
    () => ({
      label: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      labelActive: { color: theme.colors.accentContrast },
      root: {
        alignSelf: 'center',
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        marginBottom: theme.spacing.lg,
        padding: 3,
      },
      segment: {
        alignItems: 'center',
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.xs,
      },
      segmentActive: { backgroundColor: theme.colors.accent },
    }),
    [theme],
  );

  // onChange viene chiamato solo quando il valore cambia: compatibile sia con setter(boolean) sia con toggle().
  const select = (target: boolean) => {
    if (target !== value) onChange(target);
  };

  return (
    <View style={styles.root}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: !value }}
        onPress={() => select(false)}
        style={[styles.segment, !value ? styles.segmentActive : null]}
      >
        <Text style={[styles.label, !value ? styles.labelActive : null]}>
          {ps('toggle.avg', 'Media')}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: value }}
        onPress={() => select(true)}
        style={[styles.segment, value ? styles.segmentActive : null]}
      >
        <Text style={[styles.label, value ? styles.labelActive : null]}>x90’</Text>
      </Pressable>
    </View>
  );
}
