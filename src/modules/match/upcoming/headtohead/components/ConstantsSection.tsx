// File: src/modules/match/upcoming/headtohead/components/ConstantsSection.tsx
// Descrizione: Sezione degli andamenti ricorrenti.
// Responsabilità: Comporre le card, mostrare il denominatore e gestire soppressione e stato vuoto.
// Utilizzo: Renderizzata da entrambe le views.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { ConstantsResult } from '../types/constants';
import type { H2HTeamIdentity } from '../types/domain';

import { ConstantCard } from './ConstantCard';

export type ConstantsSectionProps = {
  result: ConstantsResult;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};

export function ConstantsSection({ result, homeTeam, awayTeam }: ConstantsSectionProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: { marginBottom: theme.spacing.lg },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        muted: { color: theme.colors.textMuted, marginTop: theme.spacing.xs },
      }) as const,
    [theme],
  );

  if (result.suppressed) return null;

  return (
    <View style={styles.root} testID="headtohead.constants">
      <Text style={styles.title}>{mh('constants.title', 'Le costanti')}</Text>

      {result.constants.length === 0 ? (
        <Text style={styles.muted} testID="headtohead.constants.none">
          {mh('constants.none', 'Nessun andamento abbastanza netto in queste sfide')}
        </Text>
      ) : (
        result.constants.map((candidate) => (
          <ConstantCard
            key={candidate.predicateId}
            candidate={candidate}
            label={mh(candidate.labelKey, candidate.predicateId, {
              home: homeTeam.name,
              away: awayTeam.name,
            })}
          />
        ))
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
