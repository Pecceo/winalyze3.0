// File: src/modules/match/completed/statistics/components/LoadingState.tsx
// Descrizione: Stato di caricamento per la tab Statistiche.
// Responsabilità: Mostrare skeleton e label i18n.
// Utilizzo: Renderizzato mentre la query è in corso.

// Import librerie di base
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Import helper/utilità
import { ms } from '../i18n/register';

// Nome e ruolo: LoadingState — componente presentazionale per loading.
// Quando viene usata: query in esecuzione o refetch in corso.
// Note tecniche: Placeholder con colori del tema.
export function LoadingState() {
  const theme = useAppTheme();
  const label = ms('loading', 'Caricamento statistiche...');
  const rows = Array.from({ length: 6 });
  const styles = useMemo(
    () =>
      ({
        bar: {
          backgroundColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          height: theme.spacing.xs,
          opacity: 0.6,
        },
        caption: {
          color: theme.colors.textMuted,
          marginTop: theme.spacing.sm,
          textAlign: 'center',
        },
        container: { padding: theme.spacing.xs },
        line: {
          backgroundColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          height: theme.spacing.xs,
          marginBottom: theme.spacing.xs,
          width: '40%',
        },
        row: { marginBottom: theme.spacing.xs },
      }) as const,
    [theme],
  );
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
