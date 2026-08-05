// File: src/modules/match/upcoming/headtohead/components/DeltaBar.tsx
// Descrizione: Mini barra divergente ad asse centrale.
// Responsabilità: Mostrare da che parte e quanto cade uno scarto. Nessuna logica.
// Utilizzo: Richiami della sezione costanti e colonna differenza delle medie.

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

export type DeltaBarProps = {
  /** Scarto grezzo. Il segno decide il lato, il valore assoluto la lunghezza. */
  delta: number;
  /** Fondo scala: uno scarto con valore assoluto >= scale riempie tutta la semibarra. */
  scale: number;
  testID: string;
};

const BAR_HEIGHT = 6;

export function DeltaBar({ delta, scale, testID }: DeltaBarProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    axis: {
      backgroundColor: withAlpha(theme.colors.white, 0.28),
      height: BAR_HEIGHT + 2,
      width: 1,
    },
    fill: { borderRadius: BAR_HEIGHT / 2, height: BAR_HEIGHT },
    halfLeft: { alignItems: 'flex-end', flex: 1 },
    halfRight: { alignItems: 'flex-start', flex: 1 },
    root: { alignItems: 'center', flexDirection: 'row' },
  });

  // scale a zero significa "qualunque scarto e' pieno": senza questa guardia
  // la divisione produrrebbe Infinity o NaN.
  const ratio = scale <= 0 ? 1 : Math.min(1, Math.abs(delta) / scale);
  const width = `${Math.round(ratio * 100)}%`;
  const color = delta > 0 ? theme.colors.accent : theme.colors.danger;

  const fillStyle =
    delta === 0
      ? undefined
      : [
          styles.fill,
          {
            backgroundColor: color,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            width: width as any,
          },
        ];

  const fill = delta === 0 ? null : <View style={fillStyle} testID={`${testID}.fill`} />;

  return (
    <View style={styles.root} testID={testID}>
      <View style={styles.halfLeft} testID={`${testID}.half.left`}>
        {delta < 0 ? fill : null}
      </View>
      <View style={styles.axis} />
      <View style={styles.halfRight} testID={`${testID}.half.right`}>
        {delta > 0 ? fill : null}
      </View>
    </View>
  );
}
