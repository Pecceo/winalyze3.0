// File: src/modules/match/upcoming/analysis/screen/PreMatchAnalysisScreen.tsx
// Descrizione: Orchestratore schermata Analysis pre-match (statistics/classic).

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { isMatchPreMatchClassicMarketsEnabled } from '@/core/flags';
import type { MarketFamily } from '@/shared/markets/types';

import { registerMatchAnalysisI18n } from '../i18n/register';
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
};

export function PreMatchAnalysisScreen(props: PreMatchAnalysisScreenProps) {
  registerMatchAnalysisI18n();
  const classicEnabled = isMatchPreMatchClassicMarketsEnabled();
  const requestedFamily = props.marketFamily ?? 'statistics';
  const viewProps = {
    homeTeam: props.homeTeam,
    awayTeam: props.awayTeam,
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
    ...(props.homeLeagueId ? { homeLeagueId: props.homeLeagueId } : {}),
    ...(props.awayLeagueId ? { awayLeagueId: props.awayLeagueId } : {}),
  };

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
