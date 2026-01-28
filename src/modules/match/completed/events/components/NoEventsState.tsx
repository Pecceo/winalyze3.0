// File: src/modules/match/completed/events/components/NoEventsState.tsx
// Descrizione: Stato vuoto quando non ci sono eventi per il match.
// Responsabilità: Comunicazione chiara "nessun evento" (diversa dal caso feature disabilitata).

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { me } from '../i18n/register';

export function NoEventsState() {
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
      <Text style={styles.subtitle}>{me('empty', 'Nessun evento disponibile')}</Text>
    </View>
  );
}
