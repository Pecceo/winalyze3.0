// File: src/modules/team/roster/components/FiltersChips.tsx
// Descrizione: Chips orizzontali per filtro ruolo del roster.
// Responsabilità: Esporre UI per filtro ruoli con i18n e tipo tecnico disaccoppiato dalla label.
// Utilizzo: <FiltersChips value={role} onChange={setRole} />

// Import librerie di base
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

// Import stili/tema
import { useAppTheme } from '@/core/theme';

// Import tipi
import type { RoleFilter } from '../hooks/useRoster';
import { tr } from '../i18n/register';

export type FiltersChipsProps = {
  value: RoleFilter;
  onChange: (next: RoleFilter) => void;
};

const OPTIONS: RoleFilter[] = ['ALL', 'GK', 'DEF', 'MID', 'ATT'];

export function FiltersChips({ value, onChange }: FiltersChipsProps) {
  const theme = useAppTheme();
  const filterHeight = Math.round(theme.fontSizes.sm + theme.spacing.sm + theme.spacing.xs + 2);
  const styles = StyleSheet.create({
    container: { height: filterHeight, marginBottom: theme.spacing.md },
    containerContent: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xs,
    },
    tab: {
      alignItems: 'center',
      borderBottomColor: theme.colors.transparent,
      borderBottomWidth: 2,
      paddingBottom: theme.spacing.xs,
      paddingTop: theme.spacing.sm,
    },
    tabActive: {
      borderBottomColor: theme.colors.textPrimary,
    },
    tabLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      letterSpacing: 0.6,
      textAlign: 'center',
    },
    tabLabelActive: { color: theme.colors.textPrimary },
  });

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.containerContent}
    >
      {OPTIONS.map((opt) => {
        const active = value === opt;
        const label =
          opt === 'ALL'
            ? tr('filters.all', 'Tutti')
            : opt === 'GK'
              ? tr('roles.goalkeeper', 'Portieri')
              : opt === 'DEF'
                ? tr('roles.defender', 'Difensori')
                : opt === 'MID'
                  ? tr('roles.midfielder', 'Centrocampisti')
                  : tr('roles.attacker', 'Attaccanti');
        return (
          <Pressable
            key={opt}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
            onPress={() => onChange(opt)}
            style={[styles.tab, active ? styles.tabActive : null]}
          >
            <Text style={[styles.tabLabel, active ? styles.tabLabelActive : null]}>
              {label.toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
