// File: src/modules/team/formations/components/FormationField.tsx
// Descrizione: Metà campo da calcio con linee e aree, contenitore per le righe.
// Responsabilità: Isolare rendering del campo e posizionare le righe in colonna.
// Utilizzo: <FormationField>{rows}</FormationField>

// Import librerie di base
import React from 'react';
import { View, StyleSheet } from 'react-native';

// Import componenti/moduli interni
import { UI } from '../constants/ui';

type Props = { children?: React.ReactNode };

// Nome e ruolo: FormationField — container grafico del campo da calcio.
// Quando viene usata: nelle schermate ideal formations per avvolgere le righe dei giocatori.
// Note tecniche: disegna overlay di linee tramite View sovrapposte e usa pointerEvents per non intercettare input.
export function FormationField({ children }: Props) {
  // Render JSX
  return (
    <View style={styles.container}>
      {/* Field markings */}
      <View pointerEvents="none" style={styles.markings}>
        <View style={styles.penalty} />
        <View style={styles.goalArea} />
        <View style={styles.midline} />
        <View style={styles.centerCircle} />
      </View>

      {/* Content */}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerCircle: {
    borderColor: UI.colors.fieldLine,
    borderRadius: 30,
    borderWidth: 1,
    bottom: -30,
    height: 60,
    position: 'absolute',
    width: 60,
  },
  container: {
    backgroundColor: UI.colors.surface,
    borderRadius: UI.radii.sm,
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  content: { flex: 1, justifyContent: 'space-around', paddingVertical: UI.spacing.lg },
  goalArea: {
    borderBottomWidth: 1,
    borderColor: UI.colors.fieldLine,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    height: 40,
    position: 'absolute',
    top: 0,
    width: '40%',
  },
  markings: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  midline: {
    backgroundColor: UI.colors.fieldLine,
    bottom: 0,
    height: 1,
    position: 'absolute',
    width: '100%',
  },
  penalty: {
    borderBottomWidth: 1,
    borderColor: UI.colors.fieldLine,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    height: 80,
    position: 'absolute',
    top: 0,
    width: '70%',
  },
});
