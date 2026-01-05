// File: src/modules/team/roster/components/FiltersChips.tsx
// Descrizione: Chips orizzontali per filtro ruolo del roster.
// Responsabilità: Esporre UI per filtro ruoli con i18n e tipo tecnico disaccoppiato dalla label.
// Utilizzo: <FiltersChips value={role} onChange={setRole} />

// Import librerie di base
import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

// Import stili/tema
import { rosterTokens as tokens } from '../constants/ui';
// Import tipi
import type { RoleFilter } from '../hooks/useRoster';
import { tr } from '../i18n/register';

export type FiltersChipsProps = {
  value: RoleFilter;
  onChange: (next: RoleFilter) => void;
};

const OPTIONS: RoleFilter[] = ['ALL', 'GK', 'DEF', 'MID', 'ATT'];

export function FiltersChips({ value, onChange }: FiltersChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.containerContent}
    >
      {OPTIONS.map((opt) => {
        const active = value === opt;
        return (
          <Chip
            key={opt}
            mode="outlined"
            compact
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(opt)}
            textStyle={[styles.chipText, active && styles.chipTextActive]}
          >
            {opt === 'ALL'
              ? tr('filters.all', 'Tutti')
              : opt === 'GK'
              ? tr('roles.goalkeeper', 'Portieri')
              : opt === 'DEF'
              ? tr('roles.defender', 'Difensori')
              : opt === 'MID'
              ? tr('roles.midfielder', 'Centrocampisti')
              : tr('roles.attacker', 'Attaccanti')}
          </Chip>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chip: {
    backgroundColor: tokens.colors.cardBg,
    borderRadius: tokens.sizes.chipRadius,
    marginRight: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: tokens.colors.primary },
  chipText: { color: tokens.colors.textPrimary, fontSize: 14 },
  chipTextActive: { color: tokens.colors.bg, fontWeight: '600' },
  container: { marginBottom: tokens.spacing.lg },
  containerContent: { paddingHorizontal: 4 },
});
