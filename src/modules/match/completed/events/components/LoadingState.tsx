// File: src/modules/match/completed/events/components/LoadingState.tsx
// Descrizione: Stato di caricamento per la tab eventi di un match completato.
// Responsabilità: Mostrare uno skeleton e un testo localizzato durante il fetch degli eventi.
// Utilizzo: Usato dalla MatchEventsTabScreen quando la query è in stato isLoading.

// Import librerie di base
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { me } from '../i18n/register';

// Nome e ruolo: LoadingState — componente presentazionale per lo stato di loading della tab.
// Quando viene usata: mentre la lista eventi viene caricata.
// Note tecniche: nessuna logica, solo UI minimale.
export function LoadingState() {
  const theme = useAppTheme();
  const label = me('loading', 'Caricamento eventi...');
  const rows = Array.from({ length: 6 });
  const styles = useMemo(
    () =>
      ({
        caption: {
          color: theme.colors.textMuted,
          marginTop: theme.spacing.md,
          textAlign: 'center',
        },
        container: {
          padding: theme.spacing.lg,
        },
        content: { flex: 1, gap: theme.spacing.sm },
        line: {
          backgroundColor: theme.colors.textMuted,
          borderRadius: theme.radius.sm,
          height: 12,
          opacity: 0.4,
          width: '80%',
        },
        lineShort: {
          backgroundColor: theme.colors.textMuted,
          borderRadius: theme.radius.sm,
          height: 10,
          opacity: 0.3,
          width: '50%',
        },
        minute: {
          backgroundColor: theme.colors.textMuted,
          borderRadius: theme.radius.md,
          height: 24,
          marginRight: theme.spacing.md,
          opacity: 0.4,
          width: 32,
        },
        row: { alignItems: 'center', flexDirection: 'row', marginBottom: theme.spacing.md },
      }) as const,
    [theme],
  );
  // Render JSX
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      {rows.map((_, idx) => (
        <View key={`match-events-skeleton-${idx}`} style={styles.row}>
          <View style={styles.minute} />
          <View style={styles.content}>
            <View style={styles.line} />
            <View style={styles.lineShort} />
          </View>
        </View>
      ))}
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

// Esportazioni: LoadingState è esportata come named export per l'uso negli screen del modulo.
