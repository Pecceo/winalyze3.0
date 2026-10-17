import { router } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { track } from '@/src/core/analytics';
import { Text as AppText, useAppTheme } from '@/src/core/theme';

import { hd } from '../i18n/register';

import type { DuelsScreenStyles } from './DuelsAdhocScreen';

export function DuelsAdhocLoadingState({ styles }: { styles: DuelsScreenStyles }) {
  const theme = useAppTheme();
  return (
    <View style={styles.centered} testID="screen.home.duelsAdhoc.loading">
      <ActivityIndicator size="large" color={theme.colors.accent} />
      <AppText style={styles.loadingText}>
        {hd('compare.loading', 'Caricamento confronto...')}
      </AppText>
    </View>
  );
}

export function DuelsAdhocErrorState({
  error,
  styles,
}: {
  error: string | null;
  styles: DuelsScreenStyles;
}) {
  const theme = useAppTheme();
  return (
    <View style={styles.centered} testID="screen.home.duelsAdhoc.error">
      <Text style={error ? styles.error : styles.muted}>
        {error ?? hd('compare.error.dataUnavailable', 'Dati delle squadre non disponibili')}
      </Text>
      <Button
        mode="contained"
        buttonColor={theme.colors.accent}
        textColor={theme.colors.accentContrast}
        style={styles.retry}
        labelStyle={styles.retryText}
        onPress={() => {
          track('Duels.Navigate.Official', { action: 'back' });
          router.back();
        }}
      >
        {hd('compare.back', 'Torna Indietro')}
      </Button>
    </View>
  );
}
