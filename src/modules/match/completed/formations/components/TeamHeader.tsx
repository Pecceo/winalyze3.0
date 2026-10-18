// File: src/modules/match/completed/formations/components/TeamHeader.tsx
// Descrizione: Header squadra (logo, nome e modulo/formazione).
// Responsabilità: Presentazione compatta dei dati squadra per la schermata Formations.
// Utilizzo: Usato da `MatchFormationsTabScreen` per Home e Away.

// Import librerie esterne
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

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
  const moduleLabel = module ? module.replace(/^\((.*)\)$/, '$1') : null;
  const styles = useMemo(
    () =>
      ({
        container: { alignItems: 'center' },
        logo: { height: resolvedLogoSize, width: resolvedLogoSize },
        moduleBadge: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.radius.pill,
          borderWidth: StyleSheet.hairlineWidth,
          marginTop: 3,
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: 1,
        },
        moduleText: {
          color: theme.colors.white,
          fontFamily: theme.fonts.semibold,
          fontSize: Math.max(9, theme.fontSizes.xs - 1),
          letterSpacing: 0.3,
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
      {moduleLabel ? (
        <View style={styles.moduleBadge}>
          <Text style={styles.moduleText} numberOfLines={1}>
            {moduleLabel}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
