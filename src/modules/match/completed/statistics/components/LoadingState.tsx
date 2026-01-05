// File: src/modules/match/completed/statistics/components/LoadingState.tsx
// Descrizione: Stato di caricamento per la tab Statistiche.
// Responsabilità: Mostrare skeleton e label i18n.
// Utilizzo: Renderizzato mentre la query è in corso.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { matchStatisticsTokens } from '@/core/theme/tokens';

// Import helper/utilità
import { ms } from '../i18n/register';

// Nome e ruolo: LoadingState — componente presentazionale per loading.
// Quando viene usata: query in esecuzione o refetch in corso.
// Note tecniche: Placeholder con colori del tema.
export function LoadingState() {
  const label = ms('loading', 'Caricamento statistiche...');
  const rows = Array.from({ length: 6 });
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      {rows.map((_, idx) => (
        <View key={`match-stats-skeleton-${idx}`} style={styles.row}>
          <View style={styles.line} />
          <View style={styles.bar} />
        </View>
      ))}
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: matchStatisticsTokens.colors.divider,
    borderRadius: matchStatisticsTokens.radius.sm,
    height: matchStatisticsTokens.bars.height,
    opacity: 0.6,
  },
  caption: {
    color: matchStatisticsTokens.colors.subText,
    marginTop: matchStatisticsTokens.spacing.md,
    textAlign: 'center',
  },
  container: { padding: matchStatisticsTokens.spacing.lg },
  line: {
    backgroundColor: matchStatisticsTokens.colors.divider,
    borderRadius: matchStatisticsTokens.radius.sm,
    height: 12,
    marginBottom: matchStatisticsTokens.spacing.xs,
    width: '40%',
  },
  row: { marginBottom: matchStatisticsTokens.spacing.md },
});
