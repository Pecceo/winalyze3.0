import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

// File: src/modules/player/synopsis/components/LoadingState.tsx
// Descrizione: Stato di caricamento con skeleton e testo.
// Responsabilità: Visualizzare progresso durante il fetch dei dati.
// Utilizzo: Usato nella screen PlayerSynopsisTabScreen.

import { useAppTheme } from '@/core/theme';

import { psy } from '../i18n/register';

import { PositionRatingsFieldSkeleton } from './PositionRatingsFieldSkeleton';
import { StatsCardsSkeleton } from './StatsCardsSkeleton';

export function LoadingState({ messageKey = 'loading' }: { messageKey?: string }) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    container: { backgroundColor: theme.colors.transparent },
    content: { padding: theme.spacing.lg },
    listLine: {
      backgroundColor: theme.colors.surfaceElevated,
      borderRadius: theme.radius.sm,
      height: 14,
      marginTop: theme.spacing.sm,
      width: '90%',
    },
    text: { color: theme.colors.textSecondary, marginTop: theme.spacing.md, textAlign: 'center' },
    titleLine: {
      backgroundColor: theme.colors.surfaceElevated,
      borderRadius: theme.radius.sm,
      height: 18,
      marginBottom: theme.spacing.md,
      width: '50%',
    },
  });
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
