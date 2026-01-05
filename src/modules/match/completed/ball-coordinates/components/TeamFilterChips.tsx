// File: src/modules/match/completed/ball-coordinates/components/TeamFilterChips.tsx
// Descrizione: Chip di filtro per selezionare squadra di casa/trasferta nel tab Ball Coordinates.
// Responsabilità: Permettere lo switch del filtro squadra e mostrare (se disponibili) i loghi delle squadre.
// Utilizzo: Componente presentazionale usato da MatchBallCoordinatesTabScreen.

// Import librerie di base
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip } from 'react-native-paper';

// Import stili o tema
import { colors, radius, spacing, typography } from '../constants/ui';
// Import componenti/moduli interni
import { bc } from '../i18n/register';
import type { TeamFilter } from '../types';

type Props = {
  filter: TeamFilter;
  onChange: (next: TeamFilter) => void;
  homeLogo?: string | null;
  awayLogo?: string | null;
};

// Nome e ruolo: TeamFilterChips — selettore squadra (home/away) con chip e logo.
// Quando viene usata: nella schermata del tab Ball Coordinates.
// Note tecniche: usa token di stile e i18n; a11y tramite accessibilityRole="button".
export function TeamFilterChips({ filter, onChange, homeLogo, awayLogo }: Props) {
  return (
    <View style={styles.container}>
      <Chip
        accessibilityRole="button"
        accessibilityLabel={bc('filters.home', 'Casa')}
        onPress={() => onChange('home')}
        mode="outlined"
        compact
        avatar={homeLogo ? <Image source={{ uri: homeLogo }} style={styles.logo} /> : undefined}
        style={[styles.chip, filter === 'home' && styles.chipActive]}
        textStyle={[styles.chipText, filter === 'home' && styles.chipTextActive]}
      >
        {bc('filters.home', 'Casa')}
      </Chip>
      <Chip
        accessibilityRole="button"
        accessibilityLabel={bc('filters.away', 'Trasferta')}
        onPress={() => onChange('away')}
        mode="outlined"
        compact
        avatar={awayLogo ? <Image source={{ uri: awayLogo }} style={styles.logo} /> : undefined}
        style={[styles.chip, filter === 'away' && styles.chipActive]}
        textStyle={[styles.chipText, filter === 'away' && styles.chipTextActive]}
      >
        {bc('filters.away', 'Trasferta')}
      </Chip>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    flexGrow: 1,
    minWidth: 140,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipText: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.indicator,
    fontWeight: '700',
  },
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  logo: {
    borderRadius: 9,
    height: 18,
    marginRight: spacing.xs,
    width: 18,
  },
});
