// File: src/modules/match/upcoming/headtohead/components/ConstantHeroCard.tsx
// Descrizione: Apertura della sezione costanti: l'andamento con lo scarto più grande.
// Responsabilità: Dire la frase per intero — quanto succede qui, quanto succede di solito,
// e quanto vale la distanza fra le due cose. Nessuna logica.
// Utilizzo: Renderizzata da ConstantsSection come primo elemento.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

import { mh } from '../i18n/register';
import type { EvaluatedCandidate } from '../types/constants';
import { formatDelta } from '../utils/format';

import { ConstantIcon } from './ConstantIcon';
import { SurplusBar } from './SurplusBar';

export type ConstantHeroCardProps = {
  candidate: EvaluatedCandidate;
  /** Etichetta già tradotta e interpolata con i nomi squadra. */
  label: string;
};

const ICON_SIZE = 20;
/** Lo scarto di una costante è una proporzione: si legge sempre in punti percentuali. */
const POINTS = { unit: 'percent' as const, decimals: 0 };

export function ConstantHeroCard({ candidate, label }: ConstantHeroCardProps) {
  const theme = useAppTheme();
  const { baselineRate, delta } = candidate;
  const positive = delta !== null && delta >= 0;

  const styles = StyleSheet.create({
    badge: {
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    badgeText: { fontSize: Math.max(9, theme.fontSizes.xs - 2) },
    figureLabel: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
    },
    figureValue: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.lg },
    figures: { flexDirection: 'row', gap: theme.spacing.xl },
    headRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.sm,
    },
    label: { color: theme.colors.textPrimary, flex: 1, fontSize: theme.fontSizes.sm },
    note: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    plainFill: { backgroundColor: theme.colors.info, borderRadius: 5, height: '100%' },
    plainTrack: {
      backgroundColor: withAlpha(theme.colors.white, 0.08),
      borderRadius: 5,
      height: 10,
    },
    root: {
      backgroundColor: theme.colors.transparent,
      borderColor: withAlpha(theme.colors.accent, 0.35),
      borderRadius: theme.radius.md,
      borderWidth: 1,
      marginBottom: theme.spacing.sm,
      padding: theme.spacing.md,
    },
    scaleEdge: {
      color: theme.colors.textMuted,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
    },
    scaleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.md,
      marginTop: theme.spacing.sm,
    },
    scaleTick: {
      color: theme.colors.textPrimary,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
    },
    sentence: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      marginBottom: theme.spacing.md,
    },
  });

  const badgeColor = candidate.label === 'clearSignal' ? theme.colors.accent : theme.colors.warning;
  const deltaColor = positive ? theme.colors.accent : theme.colors.danger;

  return (
    <View style={styles.root} testID={`headtohead.constant.${candidate.predicateId}`}>
      <View style={styles.headRow}>
        <ConstantIcon predicateId={candidate.predicateId} size={ICON_SIZE} />
        <Text style={styles.label}>{label}</Text>
        {candidate.label !== null ? (
          <View style={[styles.badge, { backgroundColor: withAlpha(badgeColor, 0.18) }]}>
            <Text
              style={[styles.badgeText, { color: badgeColor }]}
              testID={`headtohead.constant.label.${candidate.predicateId}`}
            >
              {candidate.label === 'clearSignal'
                ? mh('constants.clearSignal', 'Segnale netto')
                : mh('constants.unconfirmed', 'Da confermare')}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.sentence}>
        {mh('constants.heroSentence', 'Si è verificato in {{hits}} sfide su {{sample}}', {
          hits: candidate.hits,
          sample: candidate.sample,
        })}
      </Text>

      {baselineRate === null ? (
        <View style={styles.plainTrack}>
          <View
            style={[styles.plainFill, { width: `${Math.round(candidate.weightedRate * 100)}%` }]}
          />
        </View>
      ) : (
        <>
          <SurplusBar
            value={candidate.weightedRate}
            baseline={baselineRate}
            testID="headtohead.constant.hero.bar"
          />
          <View style={styles.scaleRow}>
            <Text style={styles.scaleEdge}>0%</Text>
            <Text
              style={styles.scaleTick}
              testID={`headtohead.constant.baseline.${candidate.predicateId}`}
            >
              {mh('constants.normally', '{{value}}% di solito', {
                value: Math.round(baselineRate * 100),
              })}
            </Text>
            <Text style={styles.scaleEdge}>100%</Text>
          </View>
        </>
      )}

      <View style={styles.figures}>
        <View>
          <Text style={[styles.figureValue, { color: theme.colors.textPrimary }]}>
            {`${Math.round(candidate.weightedRate * 100)}%`}
          </Text>
          <Text style={styles.figureLabel}>{mh('constants.inThisFixture', 'in questa sfida')}</Text>
        </View>
        {delta === null ? null : (
          <View>
            <Text style={[styles.figureValue, { color: deltaColor }]}>
              {formatDelta(delta, POINTS)}
            </Text>
            <Text style={styles.figureLabel}>
              {positive
                ? mh('constants.pointsOverNorm', 'punti sopra la norma')
                : mh('constants.pointsUnderNorm', 'punti sotto la norma')}
            </Text>
          </View>
        )}
      </View>

      {baselineRate === null ? (
        <Text style={styles.note}>
          {mh('constants.baselineUnavailable', 'Forma recente non disponibile per il confronto')}
        </Text>
      ) : null}
    </View>
  );
}
