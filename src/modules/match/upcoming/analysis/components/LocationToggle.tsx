// File: src/modules/match/upcoming/analysis/components/LocationToggle.tsx
// Descrizione: Switch tra filtro "Casa/Trasferta" e "Tutte".
// Responsabilità: Permettere la selezione del filtro di location.
// Utilizzo: Barra filtri della PreMatch Analysis.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Switch } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

import { ta } from '../i18n/register';
import type { LocationFilter } from '../types';

export function LocationToggle({
  value,
  onChange,
}: {
  value: LocationFilter;
  onChange: (v: LocationFilter) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const isAll = value === 'Tutte';
  const toggle = () => onChange(value === 'Casa/Trasferta' ? 'Tutte' : 'Casa/Trasferta');
  return (
    <View style={styles.wrap}>
      <Text
        style={[styles.label, value === 'Casa/Trasferta' && styles.bold]}
        accessibilityRole="text"
        accessibilityLabel={ta('filters.location.homeAway', 'Casa/Trasferta')}
      >
        {ta('filters.location.homeAway', 'Casa/Trasferta')}
      </Text>
      <Switch
        value={isAll}
        onValueChange={toggle}
        color={theme.colors.accent}
        accessibilityLabel={
          isAll
            ? ta('filters.location.all', 'Tutte')
            : ta('filters.location.homeAway', 'Casa/Trasferta')
        }
        testID="location-toggle"
      />
      <Text
        style={[styles.label, isAll && styles.bold]}
        accessibilityRole="text"
        accessibilityLabel={ta('filters.location.all', 'Tutte')}
      >
        {ta('filters.location.all', 'Tutte')}
      </Text>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    bold: { fontFamily: theme.fonts.semibold },
    label: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      marginHorizontal: theme.spacing.lg,
    },
    wrap: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  });
