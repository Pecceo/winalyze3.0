// File: src/modules/match/completed/formations/components/SubstitutionsFilter.tsx
// Descrizione: Filtro a chip per visualizzare sostituzioni Home/Away/All

// Import librerie esterne
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip } from 'react-native-paper';

// Import helper/utilità
// Import stili o tema
import { tokens } from '../constants/ui';
import { mf } from '../i18n/register';

export type FilterValue = 'home' | 'away' | 'all';

export function SubstitutionsFilter({
  value,
  onChange,
  homeLogo,
  awayLogo,
}: {
  value: FilterValue;
  onChange: (v: FilterValue) => void;
  homeLogo?: string;
  awayLogo?: string;
}) {
  return (
    <View style={styles.container}>
      <Chip
        mode="outlined"
        compact
        avatar={homeLogo ? <Image source={{ uri: homeLogo }} style={styles.logo} /> : undefined}
        style={[styles.chip, value === 'home' && styles.chipActive]}
        onPress={() => onChange('home')}
        textStyle={styles.chipText}
      >
        {mf('subs.filter.home', 'Casa')}
      </Chip>
      <Chip
        mode="outlined"
        compact
        avatar={awayLogo ? <Image source={{ uri: awayLogo }} style={styles.logo} /> : undefined}
        style={[styles.chip, value === 'away' && styles.chipActive]}
        onPress={() => onChange('away')}
        textStyle={styles.chipText}
      >
        {mf('subs.filter.away', 'Trasferta')}
      </Chip>
      <Chip
        mode="outlined"
        compact
        style={[styles.chip, value === 'all' && styles.chipActive]}
        onPress={() => onChange('all')}
        textStyle={styles.chipText}
      >
        {mf('subs.filter.all', 'Tutte')}
      </Chip>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    backgroundColor: tokens.colors.muted,
    borderRadius: 20,
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: tokens.colors.brand },
  chipText: { color: tokens.colors.textPrimary },
  container: { flexDirection: 'row', gap: 12, justifyContent: 'center', marginBottom: 16 },
  logo: { height: 16, width: 16 },
});
