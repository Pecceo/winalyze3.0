// File: src/modules/match/upcoming/analysis/screen/PreMatchAnalysisScreen.tsx
// Descrizione: Orchestratore schermata Analysis pre-match (statistics/classic).

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { isMatchPreMatchClassicMarketsEnabled } from '@/core/flags';
import { isFirstMatchday } from '@/modules/match/shared/getFixtureRound';
import { useFixtureRoundQuery } from '@/modules/match/shared/useFixtureRoundQuery';
import type { MarketFamily } from '@/shared/markets/types';
import { AppEmptyState } from '@/shared/ui/states';

import { registerMatchAnalysisI18n, ta } from '../i18n/register';
import type { Team } from '../types';
import { ClassicAnalysisView } from '../views/ClassicAnalysisView';
import { StatisticsAnalysisView } from '../views/StatisticsAnalysisView';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});

export type PreMatchAnalysisScreenProps = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
  seasonId?: string | number | null;
  homeLeagueId?: string;
  awayLeagueId?: string;
  marketFamily?: MarketFamily;
  fixtureId?: string | number | null;
};

export function PreMatchAnalysisScreen(props: PreMatchAnalysisScreenProps) {
  registerMatchAnalysisI18n();
  const classicEnabled = isMatchPreMatchClassicMarketsEnabled();
  const requestedFamily = props.marketFamily ?? 'statistics';
  const roundQuery = useFixtureRoundQuery(props.fixtureId ?? null);
  const viewProps = {
    homeTeam: props.homeTeam,
    awayTeam: props.awayTeam,
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
    ...(props.homeLeagueId ? { homeLeagueId: props.homeLeagueId } : {}),
    ...(props.awayLeagueId ? { awayLeagueId: props.awayLeagueId } : {}),
  };

  if (isFirstMatchday(roundQuery.data)) {
    return (
      <View style={styles.screen} testID="screen.match.analysis.firstMatchday">
        <AppEmptyState
          title={ta('firstMatchday.title', 'Prima giornata di campionato')}
          subtitle={ta(
            'firstMatchday.subtitle',
            'Le statistiche stagionali non sono ancora disponibili: le predizioni saranno attive dalla 2ª giornata.',
          )}
          testID="match.analysis.firstMatchday.empty"
        />
      </View>
    );
  }

  if (requestedFamily === 'classic' && classicEnabled) {
    return (
      <View style={styles.screen} testID="screen.match.analysis">
        <ClassicAnalysisView {...viewProps} />
      </View>
    );
  }

  return (
    <View style={styles.screen} testID="screen.match.analysis">
      <StatisticsAnalysisView
        {...viewProps}
        showClassicFallbackNotice={requestedFamily === 'classic' && !classicEnabled}
      />
    </View>
  );
}
