// File: src/modules/match/completed/ball-coordinates/components/TeamFilterChips.tsx
// Descrizione: Selettore segmentato Casa/Trasferta (logo + nome) per la mappa tiri.
// Utilizzo: Tab Ball Coordinates.

import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { bc } from '../i18n/register';
import type { TeamFilter } from '../types';
import { withAlpha } from '../utils/shots';

type Props = {
  filter: TeamFilter;
  onChange: (next: TeamFilter) => void;
  homeLogo?: string | null;
  awayLogo?: string | null;
  homeName?: string | null;
  awayName?: string | null;
};

export function TeamFilterChips({
  filter,
  onChange,
  homeLogo,
  awayLogo,
  homeName,
  awayName,
}: Props) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        chip: {
          alignItems: 'center',
          borderColor: theme.colors.border,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          flex: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.sm,
        },
        chipActive: {
          backgroundColor: withAlpha(theme.colors.accent, 0.14),
          borderColor: theme.colors.accent,
        },
        logo: { height: 22, width: 22 },
        name: {
          color: theme.colors.textSecondary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.sm,
          minWidth: 0,
        },
        nameActive: { color: theme.colors.textPrimary },
        row: { flexDirection: 'row', gap: theme.spacing.sm },
      }) as const,
    [theme],
  );

  const renderChip = (
    key: TeamFilter,
    logo?: string | null,
    name?: string | null,
    fallback?: string,
  ) => {
    const active = filter === key;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={name ?? fallback}
        onPress={() => onChange(key)}
        style={[styles.chip, active && styles.chipActive]}
      >
        {logo ? <Image source={{ uri: logo }} style={styles.logo} contentFit="contain" /> : null}
        <Text numberOfLines={1} style={[styles.name, active && styles.nameActive]}>
          {name ?? fallback}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.row}>
      {renderChip('home', homeLogo, homeName, bc('filters.home', 'Casa'))}
      {renderChip('away', awayLogo, awayName, bc('filters.away', 'Trasferta'))}
    </View>
  );
}
