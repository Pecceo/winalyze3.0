// File: src/modules/match/completed/events/components/FeatureDisabledState.tsx
// Descrizione: Stato UI quando la feature "Match Completed Events" è disabilitata via feature flag.
// Responsabilità: Comunicare all'utente che la sezione eventi non è disponibile.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../constants/ui';
import { me } from '../i18n/register';

export function FeatureDisabledState() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{me('title', 'Eventi')}</Text>
      <Text style={styles.subtitle}>
        {me('disabled', 'Funzione temporaneamente disabilitata')}
      </Text>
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
