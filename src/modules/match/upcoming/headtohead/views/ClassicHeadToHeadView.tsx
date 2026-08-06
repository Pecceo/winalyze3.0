// File: src/modules/match/upcoming/headtohead/views/ClassicHeadToHeadView.tsx
// Descrizione: Testa a testa per i mercati classici.
// Responsabilità: Aggiungere al guscio comune i blocchi che esistono solo qui.
// Utilizzo: Selezionata da PreMatchHeadToHeadScreen quando la famiglia è 'classic'.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { GoalTimingCard } from '../components/GoalTimingCard';
import { mh } from '../i18n/register';
import { computeGoalTiming } from '../utils/goalTiming';

import type { HeadToHeadViewProps } from './HeadToHeadView';
import { HeadToHeadView } from './HeadToHeadView';

export type { HeadToHeadViewProps } from './HeadToHeadView';

export function ClassicHeadToHeadView({ model, homeTeam, awayTeam }: HeadToHeadViewProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        section: { marginBottom: theme.spacing.lg },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        muted: { color: theme.colors.textMuted },
      }) as const,
    [theme],
  );

  return (
    <HeadToHeadView
      model={model}
      homeTeam={homeTeam}
      awayTeam={awayTeam}
      family="classic"
      testID="headtohead.view.classic"
      extras={({ scoped, summary }) => (
        <>
          <GoalTimingCard
            summary={computeGoalTiming(scoped)}
            homeTeam={homeTeam}
            awayTeam={awayTeam}
          />

          {summary.repeatedScorelines.length > 0 ? (
            <View style={styles.section} testID="headtohead.scorelines">
              <Text style={styles.title}>{mh('scorelines.title', 'Risultati ripetuti')}</Text>
              {summary.repeatedScorelines.map((entry) => (
                <Text key={entry.scoreline} style={styles.muted}>
                  {mh('scorelines.repeated', '{{score}} uscito {{count}} volte', {
                    score: entry.scoreline,
                    count: entry.count,
                  })}
                </Text>
              ))}
            </View>
          ) : null}
        </>
      )}
    />
  );
}
