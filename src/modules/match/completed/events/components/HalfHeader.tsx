// File: src/modules/match/completed/events/components/HalfHeader.tsx
// Descrizione: Header di sezione per distinguere primo e secondo tempo nella lista eventi.
// Responsabilità: Visualizzare l'etichetta della metà (es. "Primo tempo", "Secondo tempo").
// Utilizzo: Usato come renderSectionHeader nella SectionList degli eventi.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import componenti/moduli interni
import { colors, spacing } from '../constants/ui';

// Nome e ruolo: HalfHeader — componente puramente presentazionale per separatori di tempo.
// Quando viene usata: come header di ogni sezione della lista eventi.
// Note tecniche: nessuna logica, solo stile.
export function HalfHeader({ label }: { label: string }) {
  // Render JSX
  return (
    <View style={styles.wrapper}>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  text: {
    color: colors.accent,
    fontWeight: 'bold',
  },
  wrapper: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
});

// Esportazioni: HalfHeader è esportato come named export per l'uso nella SectionList degli eventi.
