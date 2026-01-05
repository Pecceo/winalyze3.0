// File: src/modules/team/formations/components/LoadingState.tsx
// Descrizione: Stato di caricamento con skeleton e label i18n.
// Responsabilità: UI standard per loading nel modulo.
// Utilizzo: if (isLoading) return <LoadingState />;

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { UI } from '../constants/ui';
import { FormationField } from './FormationField';
import { tf } from '../i18n/register';

// Nome e ruolo: LoadingState — visualizza uno skeleton durante il fetch della formazione.
// Quando viene usata: nei branch di loading del tab screen.
// Note tecniche: Placeholder coerente con lo schema campo.
export function LoadingState() {
  const label = tf('loading', 'Caricamento formazione ideale...');
  // Render JSX
  return (
    <View style={styles.wrap}>
      <FormationSkeleton />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

// Layout scelto: 1 (GK) - 4 (DF) - 3 (MF) - 3 (FW) come rappresentazione generica.
const LAYOUT = [1, 4, 3, 3];

export function FormationSkeleton() {
  return (
    <FormationField>
      <View
        style={styles.rowsWrap}
        accessibilityRole="none"
        accessibilityLabel="Skeleton formazione"
      >
        {LAYOUT.map((count, idx) => (
          <View key={idx} style={styles.row}>
            {Array.from({ length: count }).map((_, i) => (
              <View key={i} style={styles.dot} />
            ))}
          </View>
        ))}
      </View>
    </FormationField>
  );
}

const styles = StyleSheet.create({
  caption: { color: UI.colors.textMuted, marginTop: UI.spacing.md },
  dot: {
    backgroundColor: UI.colors.divider,
    borderRadius: UI.radii.round,
    height: UI.dot.size,
    opacity: 0.35,
    width: UI.dot.size,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: UI.spacing.xs,
  },
  rowsWrap: { flex: 1, justifyContent: 'space-around' },
  wrap: { alignItems: 'center', justifyContent: 'center' },
});
