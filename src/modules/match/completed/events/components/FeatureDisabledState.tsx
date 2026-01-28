// File: src/modules/match/completed/events/components/FeatureDisabledState.tsx
// Descrizione: Stato UI quando la feature "Match Completed Events" è disabilitata via feature flag.
// Responsabilità: Comunicare all'utente che la sezione eventi non è disponibile.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { me } from '../i18n/register';

export function FeatureDisabledState() {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        container: {
          padding: theme.spacing.lg,
        },
        subtitle: {
          color: theme.colors.textPrimary,
          textAlign: 'center',
        },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.lg,
          marginBottom: theme.spacing.lg,
        },
      }) as const,
    [theme],
  );
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{me('title', 'Eventi')}</Text>
      <Text style={styles.subtitle}>{me('disabled', 'Funzione temporaneamente disabilitata')}</Text>
    </View>
  );
}
