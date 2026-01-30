// File: src/modules/match/completed/ball-coordinates/components/TeamFilterChips.tsx
// Descrizione: Chip di filtro per selezionare squadra di casa/trasferta nel tab Ball Coordinates.
// Responsabilità: Permettere lo switch del filtro squadra e mostrare (se disponibili) i loghi delle squadre.
// Utilizzo: Componente presentazionale usato da MatchBallCoordinatesTabScreen.

// Import librerie di base
import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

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
  const theme = useAppTheme();
  const baseSize = theme.spacing['5xl'] ?? theme.spacing.xl * 2;
  const buttonSize = Math.round(baseSize + theme.spacing.xl);
  const logoSize = Math.round(baseSize * 0.85);
  const styles = useMemo(
    () =>
      ({
        chip: {
          alignItems: 'center',
          backgroundColor: theme.colors.transparent,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          height: buttonSize,
          justifyContent: 'center',
          padding: 0,
          width: buttonSize,
        },
        chipActive: {
          borderColor: theme.colors.success,
          borderWidth: 2,
        },
        container: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.md,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        logo: {
          height: logoSize,
          width: logoSize,
        },
        placeholder: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radius.md,
          height: logoSize,
          justifyContent: 'center',
          width: logoSize,
        },
        placeholderText: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: Math.max(theme.fontSizes.sm, 13),
        },
      }) as const,
    [baseSize, buttonSize, logoSize, theme],
  );
  const renderContent = (logo: string | null | undefined, labelKey: string, fallback: string) => {
    if (logo) return <Image source={{ uri: logo }} style={styles.logo} />;
    return (
      <View style={styles.placeholder}>
        <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.placeholderText}>
          {bc(labelKey, fallback)}
        </Text>
      </View>
    );
  };
  return (
    <View style={styles.container}>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityLabel={bc('filters.home', 'Casa')}
        onPress={() => onChange('home')}
        style={[styles.chip, filter === 'home' && styles.chipActive]}
      >
        {renderContent(homeLogo, 'filters.home', 'Casa')}
      </TouchableRipple>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityLabel={bc('filters.away', 'Trasferta')}
        onPress={() => onChange('away')}
        style={[styles.chip, filter === 'away' && styles.chipActive]}
      >
        {renderContent(awayLogo, 'filters.away', 'Trasferta')}
      </TouchableRipple>
    </View>
  );
}
