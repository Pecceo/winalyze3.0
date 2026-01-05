import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

// File: src/modules/player/synopsis/components/LoadingState.tsx
// Descrizione: Stato di caricamento con skeleton e testo.
// Responsabilità: Visualizzare progresso durante il fetch dei dati.
// Utilizzo: Usato nella screen PlayerSynopsisTabScreen.

import { colors, spacing } from '../constants/ui';
import { psy } from '../i18n/register';
import { PositionRatingsFieldSkeleton } from './PositionRatingsFieldSkeleton';
import { StatsCardsSkeleton } from './StatsCardsSkeleton';

export function LoadingState({ messageKey = 'loading' }: { messageKey?: string }) {
  const label = psy(messageKey, 'Caricamento panoramica...');
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <View testID="loading-indicator">
        <View style={styles.titleLine} />
        <StatsCardsSkeleton />
        <PositionRatingsFieldSkeleton />
        <View style={styles.listLine} />
        <View style={styles.listLine} />
        <Text style={styles.text}>{label}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.bg },
  content: { padding: spacing.lg },
  listLine: {
    backgroundColor: colors.card,
    borderRadius: 8,
    height: 14,
    marginTop: spacing.sm,
    width: '90%',
  },
  text: { color: colors.muted, marginTop: spacing.md, textAlign: 'center' },
  titleLine: {
    backgroundColor: colors.card,
    borderRadius: 10,
    height: 18,
    marginBottom: spacing.md,
    width: '50%',
  },
});
