// File: src/modules/match/completed/events/components/LoadingState.tsx
// Descrizione: Stato di caricamento per la tab eventi di un match completato.
// Responsabilità: Mostrare uno skeleton e un testo localizzato durante il fetch degli eventi.
// Utilizzo: Usato dalla MatchEventsTabScreen quando la query è in stato isLoading.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import componenti/moduli interni
import { colors, radius, sizes, spacing } from '../constants/ui';
import { me } from '../i18n/register';

// Nome e ruolo: LoadingState — componente presentazionale per lo stato di loading della tab.
// Quando viene usata: mentre la lista eventi viene caricata.
// Note tecniche: nessuna logica, solo UI minimale.
export function LoadingState() {
  const label = me('loading', 'Caricamento eventi...');
  const rows = Array.from({ length: 6 });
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

const styles = StyleSheet.create({
  caption: { color: colors.subText, marginTop: spacing.md, textAlign: 'center' },
  container: {
    padding: spacing.lg,
  },
  content: { flex: 1, gap: spacing.sm },
  line: {
    backgroundColor: colors.subText,
    borderRadius: radius.sm,
    height: 12,
    opacity: 0.4,
    width: '80%',
  },
  lineShort: {
    backgroundColor: colors.subText,
    borderRadius: radius.sm,
    height: 10,
    opacity: 0.3,
    width: '50%',
  },
  minute: {
    backgroundColor: colors.subText,
    borderRadius: radius.md,
    height: 24,
    marginRight: spacing.md,
    opacity: 0.4,
    width: sizes.minuteCol - 8,
  },
  row: { alignItems: 'center', flexDirection: 'row', marginBottom: spacing.md },
});

// Esportazioni: LoadingState è esportata come named export per l'uso negli screen del modulo.
