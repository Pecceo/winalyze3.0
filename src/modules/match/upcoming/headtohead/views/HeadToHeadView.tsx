// File: src/modules/match/upcoming/headtohead/views/HeadToHeadView.tsx
// Descrizione: Guscio comune del testa a testa, parametrico sulla famiglia di mercato.
// Responsabilità: Ordinare intestazione, costanti, medie, blocchi specifici e lista sfide.
// Utilizzo: Usato da ClassicHeadToHeadView e StatisticsHeadToHeadView.

import React, { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';

import { AveragesSection } from '../components/AveragesSection';
import { ConstantsSection } from '../components/ConstantsSection';
import { H2HHeaderCard } from '../components/H2HHeaderCard';
import { MeetingRow } from '../components/MeetingRow';
import { RivalryContextCard } from '../components/RivalryContextCard';
import { THRESHOLDS } from '../constants/thresholds';
import { useHeadToHeadViewModel } from '../hooks/useHeadToHeadViewModel';
import { mh } from '../i18n/register';
import type { ConstantFamily } from '../types/constants';
import type { H2HRivalryStatus, H2HTeamIdentity, HeadToHeadModel } from '../types/domain';
import { formatAverage, formatDelta } from '../utils/format';

export type HeadToHeadViewProps = {
  model: HeadToHeadModel;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
  rivalry: H2HRivalryStatus;
};

export type HeadToHeadShellProps = HeadToHeadViewProps & {
  family: ConstantFamily;
  testID: string;
  /** Blocchi specifici della famiglia, inseriti fra le medie e la lista sfide. */
  extras?: (viewModel: ReturnType<typeof useHeadToHeadViewModel>) => React.ReactNode;
};

export function HeadToHeadView({
  model,
  homeTeam,
  awayTeam,
  rivalry,
  family,
  testID,
  extras,
}: HeadToHeadShellProps) {
  const matchScroll = useMatchTabScroll('headtohead');
  const theme = useAppTheme();
  const viewModel = useHeadToHeadViewModel(model, family);
  const { constants, summary, averages, rows, scoped } = viewModel;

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
        <MeetingRow
          key={meeting.fixtureId}
          meeting={meeting}
          family={family}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
        />
      ))}
    </View>
  );

  return (
    <ScrollView {...matchScroll} contentContainerStyle={styles.content} testID={testID}>
      <RivalryContextCard rivalry={rivalry} />

      <H2HHeaderCard
        summary={summary}
        onlyUpcomingVenue={viewModel.onlyUpcomingVenue}
        onToggleVenue={viewModel.setOnlyUpcomingVenue}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
      />

      {constants.suppressed ? meetingsSection : null}

      <ConstantsSection result={constants} homeTeam={homeTeam} awayTeam={awayTeam} />

      <AveragesSection
        rows={averages.map((row) => {
          const deltaValue = row.baseline === null ? null : row.value - row.baseline;
          return {
            id: row.id,
            label: mh(row.labelKey, row.id, { home: homeTeam.name, away: awayTeam.name }),
            value: formatAverage(row.value, row),
            baseline: row.baseline === null ? null : formatAverage(row.baseline, row),
            delta: deltaValue === null ? null : formatDelta(deltaValue, row),
            deltaValue,
          };
        })}
        sampleNote={
          constants.suppressed
            ? viewModel.onlyUpcomingVenue && model.meetings.length >= THRESHOLDS.minMeetings
              ? mh(
                  'constants.sampleTooSmallFiltered',
                  'Solo {{count}} sfide in casa {{team}}: troppo poche per cercare andamenti. Torna a Tutte per vederli.',
                  { count: scoped.meetings.length, team: homeTeam.name },
                )
              : mh(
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
