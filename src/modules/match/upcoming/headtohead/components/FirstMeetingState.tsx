// File: src/modules/match/upcoming/headtohead/components/FirstMeetingState.tsx
// Descrizione: Stato mostrato quando le due squadre non si sono mai affrontate.
// Responsabilita: Spiegare l assenza di precedenti e mostrare come arrivano le due squadre.
// Utilizzo: Renderizzato da PreMatchHeadToHeadScreen quando non ci sono sfide.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { H2HRivalryStatus, H2HTeamIdentity, HeadToHeadModel } from '../types/domain';
import { orientBaselineMatch } from '../utils/baseline';

import { RivalryContextCard } from './RivalryContextCard';
import { TeamLogo } from './TeamLogo';

export type FirstMeetingStateProps = {
  model: HeadToHeadModel;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
  rivalry: H2HRivalryStatus;
};

const averageGoals = (values: number[]): string =>
  values.length === 0
    ? '—'
    : (values.reduce((acc, value) => acc + value, 0) / values.length).toFixed(2);

export function FirstMeetingState({ model, homeTeam, awayTeam, rivalry }: FirstMeetingStateProps) {
  const theme = useAppTheme();

  // StyleSheet.create resta fuori da useMemo: react-native/no-unused-styles risolve il
  // nome della stylesheet da node.parent.id, che un useMemo(() => StyleSheet.create(...))
  // non espone (l'arrow function non ha .id), e marcherebbe ogni stile come inutilizzato.
  const styles = StyleSheet.create({
    headCell: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      textAlign: 'right',
    },
    headRow: { flexDirection: 'row', marginBottom: theme.spacing.xs },
    headSpacer: { flex: 1 },
    identity: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
    label: { color: theme.colors.textSecondary },
    root: { padding: theme.spacing.xl },
    row: {
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: theme.spacing.sm,
    },
    subtitle: { color: theme.colors.textSecondary, marginBottom: theme.spacing.lg },
    title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
    value: { color: theme.colors.textPrimary },
  });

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

      <RivalryContextCard rivalry={rivalry} />

      <View style={styles.headRow}>
        <View style={styles.headSpacer} />
        <Text style={styles.headCell}>
          {mh('empty.firstMeeting.column', 'gol fatti in media nelle ultime partite')}
        </Text>
      </View>

      <View style={styles.row}>
        <View style={styles.identity}>
          <TeamLogo team={homeTeam} size={24} />
          <Text style={styles.label}>{homeTeam.name}</Text>
        </View>
        <Text style={styles.value}>{averageGoals(homeGoals)}</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.identity}>
          <TeamLogo team={awayTeam} size={24} />
          <Text style={styles.label}>{awayTeam.name}</Text>
        </View>
        <Text style={styles.value}>{averageGoals(awayGoals)}</Text>
      </View>
    </View>
  );
}
