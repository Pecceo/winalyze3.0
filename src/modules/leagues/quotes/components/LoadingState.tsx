// File: src/modules/leagues/quotes/components/LoadingState.tsx
// Descrizione: Stato di caricamento standard.
// Responsabilità: Mostrare skeleton e testo opzionale.
// Utilizzo: <LoadingState text="" size="small" />

// Core
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Constants
import { tokens } from '../constants/tokens';

export function LoadingState({
  text,
  size = 'small',
  testID,
}: {
  text?: string;
  size?: 'small' | 'large';
  testID?: string;
}) {
  const items = Array.from({ length: size === 'large' ? 4 : 2 });
  return (
    <View
      style={styles.container}
      testID={testID ?? 'loading-state'}
      accessibilityRole="progressbar"
      accessibilityLabel={text ?? 'Caricamento'}
    >
      {items.map((_, idx) => (
        <View
          key={idx}
          style={[styles.cardBase, size === 'large' ? styles.cardLarge : styles.cardSmall]}
        />
      ))}
      {!!text && <Text style={styles.text}>{text}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  cardBase: {
    backgroundColor: tokens.colors.divider,
    borderRadius: 10,
    width: '100%',
  },
  cardLarge: { height: 64 },
  cardSmall: { height: 44 },
  container: {
    alignItems: 'center',
    gap: tokens.spacing.sm,
    justifyContent: 'center',
    paddingVertical: tokens.spacing.lg,
  },
  text: { color: tokens.colors.textMuted },
});
