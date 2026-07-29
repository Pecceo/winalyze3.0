// File: src/modules/match/upcoming/headtohead/views/HeadToHeadView.tsx
// Descrizione: Guscio comune del testa a testa, parametrico sulla famiglia di mercato.
// Responsabilità: Ordinare intestazione, costanti, medie, blocchi specifici e lista sfide.
// Utilizzo: Usato da ClassicHeadToHeadView e StatisticsHeadToHeadView.

import React, { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { AveragesSection } from '../components/AveragesSection';
import { ConstantsSection } from '../components/ConstantsSection';
import { H2HHeaderCard } from '../components/H2HHeaderCard';
import { MeetingRow } from '../components/MeetingRow';
import { THRESHOLDS } from '../constants/thresholds';
import { useHeadToHeadViewModel } from '../hooks/useHeadToHeadViewModel';
import { mh } from '../i18n/register';
import type { ConstantFamily } from '../types/constants';
import type { HeadToHeadModel } from '../types/domain';
import type { AverageComputation } from '../utils/averages';

export type HeadToHeadViewProps = {
  model: HeadToHeadModel;
  homeTeamName: string;
  awayTeamName: string;
};

/**
 * Formatta un numero di AverageComputation per la vista: le metriche 'percent' sono tassi
 * 0..1 e diventano una percentuale intera; le metriche 'count' restano toFixed(decimals).
 * Arrotonda sempre prima che il numero arrivi a schermo.
 */
function formatAverage(
  value: number,
  metric: Pick<AverageComputation, 'unit' | 'decimals'>,
): string {
  if (metric.unit === 'percent') return `${Math.round(value * 100)}%`;
  return value.toFixed(metric.decimals);
}

export type HeadToHeadShellProps = HeadToHeadViewProps & {
  family: ConstantFamily;
  testID: string;
  /** Blocchi specifici della famiglia, inseriti fra le medie e la lista sfide. */
  extras?: (viewModel: ReturnType<typeof useHeadToHeadViewModel>) => React.ReactNode;
};

export function HeadToHeadView({
  model,
  homeTeamName,
  awayTeamName,
  family,
  testID,
  extras,
}: HeadToHeadShellProps) {
  const theme = useAppTheme();
  const viewModel = useHeadToHeadViewModel(model, family);
  const { constants, summary, averages, rows } = viewModel;

  const styles = useMemo(
    () =>
      ({
        content: { padding: theme.spacing.md },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        section: { marginBottom: theme.spacing.lg },
      }) as const,
    [theme],
  );

  // Sotto la soglia minima non ci sono costanti da mostrare: la lista sale in cima
  // perché diventa l'unica evidenza disponibile.
  const meetingsSection = (
    <View style={styles.section} testID="headtohead.meetings">
      <Text style={styles.title}>{mh('meetings.title', 'Le sfide')}</Text>
      {rows.map((meeting) => (
        <MeetingRow key={meeting.fixtureId} meeting={meeting} family={family} />
      ))}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.content} testID={testID}>
      <H2HHeaderCard
        summary={summary}
        onlyUpcomingVenue={viewModel.onlyUpcomingVenue}
        onToggleVenue={viewModel.setOnlyUpcomingVenue}
        homeTeamName={homeTeamName}
        awayTeamName={awayTeamName}
      />

      {constants.suppressed ? meetingsSection : null}

      <ConstantsSection
        result={constants}
        homeTeamName={homeTeamName}
        awayTeamName={awayTeamName}
      />

      <AveragesSection
        rows={averages.map((row) => ({
          id: row.id,
          label: mh(row.labelKey, row.id, { home: homeTeamName, away: awayTeamName }),
          value: formatAverage(row.value, row),
          baseline: row.baseline === null ? null : formatAverage(row.baseline, row),
        }))}
        sampleNote={
          constants.suppressed
            ? mh(
                'constants.sampleTooSmall',
                'Servono almeno {{count}} sfide per cercare andamenti ricorrenti',
                { count: THRESHOLDS.minMeetings },
              )
            : null
        }
      />

      {extras ? extras(viewModel) : null}

      {constants.suppressed ? null : meetingsSection}
    </ScrollView>
  );
}
