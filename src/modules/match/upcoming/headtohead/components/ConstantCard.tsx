// File: src/modules/match/upcoming/headtohead/components/ConstantCard.tsx
// Descrizione: Card di un singolo andamento ricorrente.
// Responsabilità: Mostrare frazione, tasso pesato e confronto con la baseline. Nessuna logica.
// Utilizzo: Renderizzata da ConstantsSection.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { EvaluatedCandidate } from '../types/constants';

export type ConstantCardProps = {
  candidate: EvaluatedCandidate;
  /** Etichetta già tradotta e interpolata con i nomi squadra. */
  label: string;
};

const asPercent = (rate: number): string => `${Math.round(rate * 100)}%`;

export function ConstantCard({ candidate, label }: ConstantCardProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          borderWidth: 1,
          marginBottom: theme.spacing.sm,
          padding: theme.spacing.md,
        },
        headerRow: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.sm,
        },
        label: { color: theme.colors.textPrimary, flexShrink: 1 },
        fraction: { color: theme.colors.textPrimary, marginLeft: theme.spacing.sm },
        track: {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radius.sm,
          height: 6,
          marginBottom: theme.spacing.xs,
          overflow: 'hidden',
        },
        h2hFill: { backgroundColor: theme.colors.info, height: '100%' },
        baselineFill: { backgroundColor: theme.colors.textMuted, height: '100%' },
        footer: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: theme.spacing.xs,
        },
        muted: { color: theme.colors.textMuted },
        badge: { color: theme.colors.textMuted, marginTop: theme.spacing.xs },
      }) as const,
    [theme],
  );

  const baseline = candidate.baselineRate;

  return (
    <View style={styles.root} testID={`headtohead.constant.${candidate.predicateId}`}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.fraction}>{`${candidate.hits}/${candidate.sample}`}</Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.h2hFill, { width: `${Math.round(candidate.weightedRate * 100)}%` }]} />
      </View>

      {baseline !== null ? (
        <View style={styles.track} testID={`headtohead.constant.baseline.${candidate.predicateId}`}>
          <View style={[styles.baselineFill, { width: `${Math.round(baseline * 100)}%` }]} />
        </View>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.muted}>
          {baseline === null
            ? null
            : mh('constants.baseline', 'forma attuale {{value}}%', {
                value: Math.round(baseline * 100),
              })}
        </Text>
        <Text style={styles.muted}>{asPercent(candidate.weightedRate)}</Text>
      </View>

      {candidate.label !== null ? (
        <Text style={styles.badge} testID={`headtohead.constant.label.${candidate.predicateId}`}>
          {candidate.label === 'clearSignal'
            ? mh('constants.clearSignal', 'Segnale netto')
            : mh('constants.unconfirmed', 'Da confermare')}
        </Text>
      ) : null}
    </View>
  );
}
