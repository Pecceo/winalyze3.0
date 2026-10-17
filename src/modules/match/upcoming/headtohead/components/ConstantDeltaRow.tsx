// File: src/modules/match/upcoming/headtohead/components/ConstantDeltaRow.tsx
// Descrizione: Riga compatta di un andamento ricorrente secondario.
// Responsabilità: Etichetta, frazione, barra divergente e scarto. Nessuna logica.
// Utilizzo: Renderizzata da ConstantsSection dopo l'apertura.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { EvaluatedCandidate } from '../types/constants';
import { formatDelta } from '../utils/format';

import { ConstantIcon } from './ConstantIcon';
import { DeltaBar } from './DeltaBar';

export type ConstantDeltaRowProps = {
  candidate: EvaluatedCandidate;
  label: string;
};

const ICON_SIZE = 17;
const BAR_WIDTH = 90;
/**
 * Fondo scala della barra: uno scarto di 50 punti percentuali è già enorme,
 * oltre non serve risoluzione.
 */
const DELTA_SCALE = 0.5;
const POINTS = { unit: 'percent' as const, decimals: 0 };

export function ConstantDeltaRow({ candidate, label }: ConstantDeltaRowProps) {
  const theme = useAppTheme();
  const { delta } = candidate;
  const fraction = `${candidate.hits}/${candidate.sample}`;
  const deltaText = delta === null ? null : formatDelta(delta, POINTS);

  const styles = StyleSheet.create({
    barWrap: { width: BAR_WIDTH },
    delta: { fontSize: theme.fontSizes.xs, textAlign: 'right', width: 36 },
    fraction: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    label: { color: theme.colors.textPrimary, flexShrink: 1, fontSize: theme.fontSizes.xs },
    labelWrap: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: theme.spacing.xs },
    root: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
  });

  return (
    <View
      style={styles.root}
      testID={`headtohead.constant.row.${candidate.predicateId}`}
      accessibilityLabel={
        deltaText === null ? `${label} ${fraction}` : `${label} ${fraction} ${deltaText}`
      }
    >
      <ConstantIcon predicateId={candidate.predicateId} size={ICON_SIZE} />
      <View style={styles.labelWrap}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.fraction}>{fraction}</Text>
      </View>
      {delta === null ? null : (
        <>
          <View style={styles.barWrap}>
            <DeltaBar
              delta={delta}
              scale={DELTA_SCALE}
              testID={`headtohead.constant.delta.${candidate.predicateId}`}
            />
          </View>
          <Text
            style={[
              styles.delta,
              { color: delta >= 0 ? theme.colors.accent : theme.colors.danger },
            ]}
          >
            {deltaText}
          </Text>
        </>
      )}
    </View>
  );
}
