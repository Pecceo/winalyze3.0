// File: src/modules/team/roster/components/FiltersChips.tsx
// Descrizione: Controllo segmentato per filtro ruolo del roster.
// Responsabilità: UI filtro ruoli con i18n; tipo tecnico disaccoppiato dalla label.
// Utilizzo: <FiltersChips value={role} onChange={setRole} />

// Import librerie di base
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

// Import stili/tema
import { Text, useAppTheme } from '@/core/theme';

// Import tipi
import type { RoleFilter } from '../hooks/useRoster';
import { tr } from '../i18n/register';

export type FiltersChipsProps = {
  value: RoleFilter;
  onChange: (next: RoleFilter) => void;
};

const OPTIONS: RoleFilter[] = ['ALL', 'GK', 'DEF', 'MID', 'ATT'];

const SHORT: Record<Exclude<RoleFilter, 'ALL'>, { key: string; fallback: string }> = {
  GK: { key: 'roles.short.goalkeeper', fallback: 'P' },
  DEF: { key: 'roles.short.defender', fallback: 'D' },
  MID: { key: 'roles.short.midfielder', fallback: 'C' },
  ATT: { key: 'roles.short.attacker', fallback: 'A' },
};

const FULL: Record<Exclude<RoleFilter, 'ALL'>, { key: string; fallback: string }> = {
  GK: { key: 'roles.goalkeeper', fallback: 'Portieri' },
  DEF: { key: 'roles.defender', fallback: 'Difensori' },
  MID: { key: 'roles.midfielder', fallback: 'Centrocampisti' },
  ATT: { key: 'roles.attacker', fallback: 'Attaccanti' },
};

export function FiltersChips({ value, onChange }: FiltersChipsProps) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    label: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
    },
    labelActive: { color: theme.colors.accentContrast },
    root: {
      alignSelf: 'stretch',
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      marginBottom: theme.spacing.md,
      padding: 3,
    },
    segment: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      flex: 1,
      paddingVertical: theme.spacing.sm,
    },
    segmentActive: { backgroundColor: theme.colors.accent },
  } satisfies Record<string, TextStyle | ViewStyle>);

  return (
    <View style={styles.root} testID="team.roster.filters">
      {OPTIONS.map((opt) => {
        const active = value === opt;
        const label =
          opt === 'ALL' ? tr('filters.all', 'Tutti') : tr(SHORT[opt].key, SHORT[opt].fallback);
        const a11yLabel =
          opt === 'ALL' ? tr('filters.all', 'Tutti') : tr(FULL[opt].key, FULL[opt].fallback);
        return (
          <Pressable
            key={opt}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={a11yLabel}
            onPress={() => onChange(opt)}
            style={[styles.segment, active ? styles.segmentActive : null]}
            testID={`team.roster.filter.${opt}`}
          >
            <Text style={[styles.label, active ? styles.labelActive : null]} numberOfLines={1}>
              {label.toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
