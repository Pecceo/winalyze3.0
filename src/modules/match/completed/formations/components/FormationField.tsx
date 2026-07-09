// File: src/modules/match/completed/formations/components/FormationField.tsx
// Descrizione: Campo verde premium (fasce d'erba + linee) che ospita i due PlayersGrid come overlay.
// Responsabilità: Renderizzare lo sfondo del campo e i markings, con i giocatori sopra.
// Utilizzo: Usato da `MatchFormationsTabScreen`.

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Verdi del manto erboso (fasce alternate) — valori dinamici, non literal in StyleSheet.
const PITCH_DARK = '#0b2c1e';
const PITCH_STRIPE = '#0f3b28';
const BANDS = 8;

export function FormationField({ children }: { children?: React.ReactNode }) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        band: { height: `${100 / BANDS}%`, left: 0, position: 'absolute', right: 0 },
        centerCircle: {
          borderColor: theme.colors.white,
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
          aspectRatio: 1 / 2.4,
          borderColor: theme.colors.borderStrong,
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
          borderColor: theme.colors.white,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          height: '10%',
          position: 'absolute',
          top: 0,
          width: '40%',
        },
        goalAreaBottom: {
          alignSelf: 'center',
          borderColor: theme.colors.white,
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
          opacity: 0.4,
          position: 'absolute',
          right: 0,
          top: 0,
        },
        midline: {
          backgroundColor: theme.colors.white,
          height: 1,
          position: 'absolute',
          top: '50%',
          width: '100%',
        },
        penalty: {
          alignSelf: 'center',
          borderBottomWidth: 1,
          borderColor: theme.colors.white,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          height: '22%',
          position: 'absolute',
          top: 0,
          width: '70%',
        },
        penaltyBottom: {
          alignSelf: 'center',
          borderColor: theme.colors.white,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderTopWidth: 1,
          bottom: 0,
          height: '22%',
          position: 'absolute',
          width: '70%',
        },
        turf: { ...StyleSheet.absoluteFillObject },
      }) as const,
    [theme],
  );

  return (
    <View style={styles.container}>
      <View pointerEvents="none" style={styles.turf}>
        {Array.from({ length: BANDS }).map((_, index) => (
          <View
            key={`band-${index}`}
            style={[
              styles.band,
              {
                top: `${(index * 100) / BANDS}%`,
                backgroundColor: index % 2 === 0 ? PITCH_DARK : PITCH_STRIPE,
              },
            ]}
          />
        ))}
      </View>

      <View pointerEvents="none" style={styles.markings}>
        <View style={styles.penalty} />
        <View style={styles.goalArea} />
        <View style={styles.midline} />
        <View style={styles.penaltyBottom} />
        <View style={styles.goalAreaBottom} />
        <View style={styles.centerCircle} />
      </View>

      <View style={styles.content}>{children}</View>
    </View>
  );
}
