// File: src/modules/match/completed/formations/components/TeamHeader.tsx
// Descrizione: Header squadra (logo, nome e modulo/formazione).
// Responsabilità: Presentazione compatta dei dati squadra per la schermata Formations.
// Utilizzo: Usato da `MatchFormationsTabScreen` per Home e Away.

// Import librerie esterne
import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function TeamHeader({
  logo,
  name,
  module,
  showName = true,
  logoSize,
}: {
  logo?: string;
  name?: string;
  module?: string;
  showName?: boolean;
  logoSize?: number;
}) {
  const theme = useAppTheme();
  const resolvedLogoSize = logoSize ?? theme.spacing['4xl'];
  const styles = useMemo(
    () =>
      ({
        container: { alignItems: 'center' },
        logo: { height: resolvedLogoSize, width: resolvedLogoSize },
        module: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: theme.fontSizes.xs,
          marginTop: 2,
        },
        name: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          marginTop: theme.spacing.xs,
        },
      }) as const,
    [resolvedLogoSize, theme],
  );
  return (
    <View style={styles.container}>
      {logo ? <Image source={{ uri: logo }} style={styles.logo} contentFit="contain" /> : null}
      {showName && name ? (
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
      ) : null}
      {module ? (
        <Text style={styles.module} numberOfLines={1}>
          {module}
        </Text>
      ) : null}
    </View>
  );
}
