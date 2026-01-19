// File: src/modules/team/formations/components/FormationField.tsx
// Descrizione: Metà campo da calcio con linee e aree, contenitore per le righe.
// Responsabilità: Isolare rendering del campo e posizionare le righe in colonna.
// Utilizzo: <FormationField>{rows}</FormationField>

// Import librerie di base
import React from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

// Import componenti/moduli interni
import { useAppTheme } from '@/core/theme';

type Props = { children?: React.ReactNode; onLayout?: (event: LayoutChangeEvent) => void };

// Nome e ruolo: FormationField — container grafico del campo da calcio.
// Quando viene usata: nelle schermate ideal formations per avvolgere le righe dei giocatori.
// Note tecniche: disegna overlay di linee tramite View sovrapposte e usa pointerEvents per non intercettare input.
export function FormationField({ children, onLayout }: Props) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    centerCircle: {
      borderColor: theme.colors.borderStrong,
      borderRadius: 30,
      borderWidth: 1,
      height: 60,
      left: '50%',
      position: 'absolute',
      top: '50%',
      transform: [{ translateX: -30 }, { translateY: -30 }],
      width: 60,
    },
    container: {
      alignSelf: 'center',
      aspectRatio: 2 / 3,
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.borderStrong,
      borderRadius: theme.borderRadii.lg,
      borderWidth: 1,
      overflow: 'hidden',
      position: 'relative',
      width: '100%',
    },
    content: {
      flex: 1,
      position: 'relative',
    },
    goalArea: {
      alignSelf: 'center',
      borderBottomWidth: 1,
      borderColor: theme.colors.borderStrong,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      height: '10%',
      position: 'absolute',
      top: 0,
      width: '40%',
    },
    goalAreaBottom: {
      alignSelf: 'center',
      borderColor: theme.colors.borderStrong,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderTopWidth: 1,
      bottom: 0,
      height: '10%',
      position: 'absolute',
      width: '40%',
    },
    markings: {
      alignItems: 'center',
      bottom: 0,
      justifyContent: 'center',
      left: 0,
      opacity: 0.7,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    midline: {
      backgroundColor: theme.colors.borderStrong,
      height: 1,
      position: 'absolute',
      top: '50%',
      width: '100%',
    },
    penalty: {
      alignSelf: 'center',
      borderBottomWidth: 1,
      borderColor: theme.colors.borderStrong,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      height: '22%',
      position: 'absolute',
      top: 0,
      width: '70%',
    },
    penaltyBottom: {
      alignSelf: 'center',
      borderColor: theme.colors.borderStrong,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderTopWidth: 1,
      bottom: 0,
      height: '22%',
      position: 'absolute',
      width: '70%',
    },
  });
  // Render JSX
  return (
    <View style={styles.container} onLayout={onLayout}>
      {/* Field markings */}
      <View pointerEvents="none" style={styles.markings}>
        <View style={styles.penalty} />
        <View style={styles.goalArea} />
        <View style={styles.midline} />
        <View style={styles.penaltyBottom} />
        <View style={styles.goalAreaBottom} />
        <View style={styles.centerCircle} />
      </View>

      {/* Content */}
      <View style={styles.content}>{children}</View>
    </View>
  );
}
