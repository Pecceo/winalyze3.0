// File: src/modules/match/upcoming/analysis/components/LocationToggle.tsx
// Descrizione: Switch tra filtro "Casa/Trasferta" e "Tutte".
// Responsabilità: Permettere la selezione del filtro di location.
// Utilizzo: Barra filtri della PreMatch Analysis.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Switch } from 'react-native-paper';

import { UI_COLORS } from '@/modules/match/upcoming/compare/constants/ui';

import { ta } from '../i18n/register';
import type { LocationFilter } from '../types';

export function LocationToggle({
  value,
  onChange,
}: {
  value: LocationFilter;
  onChange: (v: LocationFilter) => void;
}) {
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
        color={UI_COLORS.accent}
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

const styles = StyleSheet.create({
  bold: { fontWeight: '600' },
  label: { color: UI_COLORS.text, fontSize: 14, marginHorizontal: 12 },
  wrap: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
});
