// File: src/modules/match/upcoming/headtohead/components/FirstMeetingState.tsx
// Descrizione: Stato mostrato quando le due squadre non si sono mai affrontate.
// Responsabilita: Spiegare l assenza di precedenti e mostrare come arrivano le due squadre.
// Utilizzo: Renderizzato da PreMatchHeadToHeadScreen quando non ci sono sfide.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { HeadToHeadModel } from '../types/domain';
import { orientBaselineMatch } from '../utils/baseline';

export type FirstMeetingStateProps = {
  model: HeadToHeadModel;
  homeTeamName: string;
  awayTeamName: string;
};

const averageGoals = (values: number[]): string =>
  values.length === 0
    ? '—'
    : (values.reduce((acc, value) => acc + value, 0) / values.length).toFixed(2);

export function FirstMeetingState({ model, homeTeamName, awayTeamName }: FirstMeetingStateProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: { padding: theme.spacing.xl },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        subtitle: { color: theme.colors.textSecondary, marginBottom: theme.spacing.lg },
        row: {
          borderBottomColor: theme.colors.border,
          borderBottomWidth: 1,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingVertical: theme.spacing.sm,
        },
        label: { color: theme.colors.textSecondary },
        value: { color: theme.colors.textPrimary },
      }) as const,
    [theme],
  );

  const homeGoals = model.homeBaseline.map((match) => orientBaselineMatch(match).goalsFor);
  const awayGoals = model.awayBaseline.map((match) => orientBaselineMatch(match).goalsFor);

  return (
    <View style={styles.root} testID="screen.match.headtohead.firstMeeting">
      <Text style={styles.title}>
        {mh('empty.firstMeeting.title', 'Prima sfida tra queste squadre')}
      </Text>
      <Text style={styles.subtitle}>
        {mh(
          'empty.firstMeeting.subtitle',
          'Non ci sono precedenti in archivio. Qui sotto trovi come arrivano le due squadre.',
        )}
      </Text>

      <View style={styles.row}>
        <Text style={styles.label}>{homeTeamName}</Text>
        <Text style={styles.value}>{averageGoals(homeGoals)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>{awayTeamName}</Text>
        <Text style={styles.value}>{averageGoals(awayGoals)}</Text>
      </View>
    </View>
  );
}
