// File: src/modules/team/formations/components/FormationField.tsx
// Descrizione: Campo da calcio scuro on-brand con righe falciate e marcature, contenitore per i giocatori.
// Responsabilità: Isolare rendering del campo e ospitare i dot posizionati in percentuale.
// Utilizzo: <FormationField>{dots}</FormationField>

// Import librerie di base
import React from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

// Import componenti/moduli interni
import { useAppTheme } from '@/core/theme';

import { withAlpha } from '../utils/color';

type Props = { children?: React.ReactNode; onLayout?: (event: LayoutChangeEvent) => void };

const STRIPES = [0, 1, 2, 3, 4, 5];

// Nome e ruolo: FormationField — container grafico del campo da calcio.
// Quando viene usata: nelle schermate ideal formations per avvolgere i dot dei giocatori.
// Note tecniche: pitch tint + righe verticali alternate + marcature, tutto guidato dai token via withAlpha.
export function FormationField({ children, onLayout }: Props) {
  const theme = useAppTheme();
  const line = withAlpha(theme.colors.white, 0.16);
  const styles = StyleSheet.create({
    centerCircle: {
      borderColor: line,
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
      backgroundColor: withAlpha(theme.colors.success, 0.13),
      borderColor: withAlpha(theme.colors.white, 0.12),
      borderRadius: theme.borderRadii.lg,
      borderWidth: 1,
      overflow: 'hidden',
      position: 'relative',
      width: '100%',
    },
    content: { flex: 1, position: 'relative' },
    goalArea: {
      alignSelf: 'center',
      borderBottomWidth: 1,
      borderColor: line,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      height: '10%',
      position: 'absolute',
      top: 0,
      width: '40%',
    },
    goalAreaBottom: {
      alignSelf: 'center',
      borderColor: line,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderTopWidth: 1,
      bottom: 0,
      height: '10%',
      position: 'absolute',
      width: '40%',
    },
    markings: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
    midline: { backgroundColor: line, height: 1, position: 'absolute', top: '50%', width: '100%' },
    penalty: {
      alignSelf: 'center',
      borderBottomWidth: 1,
      borderColor: line,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      height: '22%',
      position: 'absolute',
      top: 0,
      width: '70%',
    },
    penaltyBottom: {
      alignSelf: 'center',
      borderColor: line,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderTopWidth: 1,
      bottom: 0,
      height: '22%',
      position: 'absolute',
      width: '70%',
    },
    stripe: { flex: 1 },
    stripeAlt: { backgroundColor: withAlpha(theme.colors.success, 0.08) },
    stripes: { bottom: 0, flexDirection: 'row', left: 0, position: 'absolute', right: 0, top: 0 },
  });
  // Render JSX
  return (
    <View style={styles.container} onLayout={onLayout}>
      {/* Righe falciate */}
      <View pointerEvents="none" style={styles.stripes}>
        {STRIPES.map((index) => (
          <View key={index} style={[styles.stripe, index % 2 === 0 ? styles.stripeAlt : null]} />
        ))}
      </View>

      {/* Marcature */}
      <View pointerEvents="none" style={styles.markings}>
        <View style={styles.penalty} />
        <View style={styles.goalArea} />
        <View style={styles.midline} />
        <View style={styles.centerCircle} />
        <View style={styles.penaltyBottom} />
        <View style={styles.goalAreaBottom} />
      </View>

      {/* Content */}
      <View style={styles.content}>{children}</View>
    </View>
  );
}
