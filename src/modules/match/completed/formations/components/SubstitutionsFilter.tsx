// File: src/modules/match/completed/formations/components/SubstitutionsFilter.tsx
// Descrizione: Filtro a chip per visualizzare sostituzioni Home/Away/All

// Import librerie esterne
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { mf } from '../i18n/register';

export type FilterValue = 'home' | 'away' | 'all';

export function SubstitutionsFilter({
  value,
  onChange,
  homeLogo,
  awayLogo,
  showAll = true,
}: {
  value: FilterValue;
  onChange: (v: FilterValue) => void;
  homeLogo?: string;
  awayLogo?: string;
  showAll?: boolean;
}) {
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
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          borderColor: theme.colors.border,
          flexDirection: 'row',
          height: buttonSize,
          justifyContent: 'center',
          padding: 0,
          width: buttonSize,
        },
        chipActive: { borderColor: theme.colors.success, borderWidth: 2 },
        container: {
          flexDirection: 'row',
          gap: theme.spacing.md,
          justifyContent: 'center',
          marginBottom: theme.spacing.md,
        },
        emptyContent: { height: 0, width: 0 },
        logo: { height: logoSize, width: logoSize },
      }) as const,
    [buttonSize, logoSize, theme],
  );
  return (
    <View style={styles.container}>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityLabel={mf('subs.filter.home', 'Casa')}
        onPress={() => onChange('home')}
        style={[styles.chip, value === 'home' && styles.chipActive]}
      >
        {homeLogo ? (
          <Image source={{ uri: homeLogo }} style={styles.logo} />
        ) : (
          <View style={styles.logo} />
        )}
      </TouchableRipple>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityLabel={mf('subs.filter.away', 'Trasferta')}
        onPress={() => onChange('away')}
        style={[styles.chip, value === 'away' && styles.chipActive]}
      >
        {awayLogo ? (
          <Image source={{ uri: awayLogo }} style={styles.logo} />
        ) : (
          <View style={styles.logo} />
        )}
      </TouchableRipple>
      {showAll ? (
        <TouchableRipple
          accessibilityRole="button"
          accessibilityLabel={mf('subs.filter.all', 'Tutte')}
          onPress={() => onChange('all')}
          style={[styles.chip, value === 'all' && styles.chipActive]}
        >
          <View style={styles.emptyContent} />
        </TouchableRipple>
      ) : null}
    </View>
  );
}
