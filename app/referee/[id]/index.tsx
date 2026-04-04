import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '@/core/theme';
import { AppEmptyState } from '@/shared/ui/states';

const getParam = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

export default function RefereeDetailScreen() {
  const { id } = useLocalSearchParams();
  const refereeId = getParam(id);
  const subtitle = refereeId
    ? `L'arbitro ${refereeId} non ha ancora una scheda dettaglio disponibile in questa release. Usa la sezione Arbitri di una lega per consultare i dati disponibili.`
    : 'La scheda dettaglio arbitro non è disponibile in questa release. Usa la sezione Arbitri di una lega per consultare i dati disponibili.';

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <AppEmptyState
          title="Dettaglio arbitro non disponibile"
          subtitle={subtitle}
          actionLabel="Apri home"
          onAction={() => router.replace('/')}
          secondaryActionLabel="Torna indietro"
          onSecondaryAction={() => router.back()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  root: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },
});
