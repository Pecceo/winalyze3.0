// File: src/modules/match/upcoming/headtohead/components/GoalTimingCard.tsx
// Descrizione: Blocco "quando si sblocca" della vista classica.
// Responsabilità: Mostrare primo gol, chi sblocca, 0-0 all'intervallo e le sei fasce. Nessuna logica.
// Utilizzo: Renderizzata dalla sola ClassicHeadToHeadView.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { GoalTimingSummary } from '../utils/goalTiming';

export type GoalTimingCardProps = {
  summary: GoalTimingSummary;
  homeTeamName: string;
};

const BAR_MAX_HEIGHT = 90;

export function GoalTimingCard({ summary, homeTeamName }: GoalTimingCardProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: { marginBottom: theme.spacing.lg },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        tilesRow: { flexDirection: 'row', marginBottom: theme.spacing.md },
        tile: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radius.sm,
          flex: 1,
          marginHorizontal: theme.spacing.xs,
          paddingVertical: theme.spacing.sm,
        },
        tileValue: { color: theme.colors.textPrimary },
        tileLabel: { color: theme.colors.textSecondary, textAlign: 'center' },
        bandsRow: {
          alignItems: 'flex-end',
          flexDirection: 'row',
          height: BAR_MAX_HEIGHT,
        },
        bandColumn: { flex: 1, marginHorizontal: 2 },
        bandBar: { backgroundColor: theme.colors.info, borderRadius: theme.radius.sm },
        labelsRow: { flexDirection: 'row', marginTop: theme.spacing.xs },
        bandLabel: { color: theme.colors.textMuted, flex: 1, textAlign: 'center' },
        halves: { color: theme.colors.textSecondary, marginBottom: theme.spacing.sm },
        muted: { color: theme.colors.textMuted, marginTop: theme.spacing.sm },
      }) as const,
    [theme],
  );

  if (summary.covered === 0) return null;

  const maxShare = Math.max(...summary.bands.map((band) => band.share), 0.0001);

  return (
    <View style={styles.root} testID="headtohead.timing">
      <Text style={styles.title}>{mh('timing.title', 'Quando si sblocca')}</Text>

      <View style={styles.tilesRow}>
        <View style={styles.tile}>
          <Text style={styles.tileValue}>
            {summary.firstGoalMinute === null ? '—' : `${summary.firstGoalMinute}'`}
          </Text>
          <Text style={styles.tileLabel}>{mh('timing.firstGoal', 'primo gol in media')}</Text>
        </View>
        <View style={styles.tile}>
          <Text style={styles.tileValue}>
            {`${summary.openedByHome}/${summary.openedByHome + summary.openedByAway}`}
          </Text>
          <Text style={styles.tileLabel}>
            {`${mh('timing.opener', 'sblocca')} ${homeTeamName}`}
          </Text>
        </View>
        <View style={styles.tile}>
          <Text style={styles.tileValue}>
            {`${summary.goallessHalfTime}/${summary.goallessHalfTimeSample}`}
          </Text>
          <Text style={styles.tileLabel}>
            {mh('timing.goallessHalfTime', '0-0 all’intervallo')}
          </Text>
        </View>
      </View>

      <Text style={styles.halves} testID="headtohead.timing.halves">
        {mh('timing.halves', '{{first}} gol nel primo tempo, {{second}} nel secondo', {
          first: summary.firstHalfGoals,
          second: summary.secondHalfGoals,
        })}
      </Text>

      <View style={styles.bandsRow}>
        {summary.bands.map((band) => (
          <View
            key={`${band.from}-${band.to}`}
            style={styles.bandColumn}
            testID={`headtohead.timing.band.${band.from}`}
          >
            <View
              style={[
                styles.bandBar,
                { height: Math.max(2, Math.round((band.share / maxShare) * BAR_MAX_HEIGHT)) },
              ]}
            />
          </View>
        ))}
      </View>

      <View style={styles.labelsRow}>
        {summary.bands.map((band) => (
          <Text key={`label-${band.from}`} style={styles.bandLabel}>
            {`${band.from}-${band.to}`}
          </Text>
        ))}
      </View>

      {summary.covered < summary.total ? (
        <Text style={styles.muted} testID="headtohead.timing.coverage">
          {mh('timing.coverage', 'calcolato su {{covered}} sfide su {{total}}', {
            covered: summary.covered,
            total: summary.total,
          })}
        </Text>
      ) : null}
    </View>
  );
}
