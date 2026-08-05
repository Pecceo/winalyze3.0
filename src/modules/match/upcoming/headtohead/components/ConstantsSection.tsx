// File: src/modules/match/upcoming/headtohead/components/ConstantsSection.tsx
// Descrizione: Sezione degli andamenti ricorrenti.
// Responsabilità: Titolo, spiegazione del meccanismo, apertura con lo scarto più grande e
// righe compatte per il resto. Nessuna logica di calcolo, nessuna nota sul campione.
// Utilizzo: Renderizzata da entrambe le views.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { ConstantsResult, EvaluatedCandidate } from '../types/constants';
import type { H2HTeamIdentity } from '../types/domain';

import { ConstantDeltaRow } from './ConstantDeltaRow';
import { ConstantHeroCard } from './ConstantHeroCard';

export type ConstantsSectionProps = {
  result: ConstantsResult;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};

export function ConstantsSection({ result, homeTeam, awayTeam }: ConstantsSectionProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    explainer: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      marginBottom: theme.spacing.md,
    },
    muted: { color: theme.colors.textMuted, marginTop: theme.spacing.xs },
    root: { marginBottom: theme.spacing.lg },
    rowDivider: { borderBottomColor: theme.colors.border, borderBottomWidth: 1 },
    rows: {
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
    },
    title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  });

  if (result.suppressed) return null;

  const translate = (candidate: EvaluatedCandidate): string =>
    mh(candidate.labelKey, candidate.predicateId, { home: homeTeam.name, away: awayTeam.name });

  const [first, ...rest] = result.constants;

  return (
    <View style={styles.root} testID="headtohead.constants">
      <Text style={styles.title}>{mh('constants.title', 'Le costanti')}</Text>
      <Text style={styles.explainer} testID="headtohead.constants.explainer">
        {mh(
          'constants.explainer',
          'Quanto spesso succede in questa sfida, contro quanto succede di solito alle due squadre. Conta la differenza.',
        )}
      </Text>

      {result.constants.length === 0 ? (
        <Text style={styles.muted} testID="headtohead.constants.none">
          {mh('constants.none', 'Nessun andamento abbastanza netto in queste sfide')}
        </Text>
      ) : (
        <>
          {first ? <ConstantHeroCard candidate={first} label={translate(first)} /> : null}
          {rest.length > 0 ? (
            <View style={styles.rows} testID="headtohead.constants.rows">
              {rest.map((candidate, index) => (
                <View
                  key={candidate.predicateId}
                  style={index < rest.length - 1 ? styles.rowDivider : undefined}
                >
                  <ConstantDeltaRow candidate={candidate} label={translate(candidate)} />
                </View>
              ))}
            </View>
          ) : null}
        </>
      )}

      <Text style={styles.muted} testID="headtohead.constants.denominator">
        {mh('constants.denominator', '{{admitted}} andamenti netti su {{checked}} verificati', {
          admitted: result.admittedCount,
          checked: result.checkedCount,
        })}
      </Text>
    </View>
  );
}
