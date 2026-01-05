// File: src/modules/match/completed/events/components/NoEventsState.tsx
// Descrizione: Stato vuoto quando non ci sono eventi per il match.
// Responsabilità: Comunicazione chiara "nessun evento" (diversa dal caso feature disabilitata).

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../constants/ui';
import { me } from '../i18n/register';

export function NoEventsState() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{me('title', 'Eventi')}</Text>
      <Text style={styles.subtitle}>{me('empty', 'Nessun evento disponibile')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg,
    padding: spacing.lg,
  },
  subtitle: {
    color: colors.text,
    textAlign: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: spacing.lg,
  },
});
