// Thin route per il confronto pre-partita.
// Responsabilità: leggere parametri (da route o da props) e delegare alla Screen del modulo src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { PreMatchCompareScreen } from '@/modules/match/upcoming/compare';
import type { PreMatchCompareScreenProps } from '@/modules/match/upcoming/compare';

type RouteProps = Partial<PreMatchCompareScreenProps>;

const getParam = (value: string | string[] | undefined): string | undefined => {
  if (Array.isArray(value)) return value[0];
  return value;
};

export default function CompareRoute(props?: RouteProps) {
  const {
    homeTeamId,
    awayTeamId,
    leagueId,
    homeTeamName,
    awayTeamName,
    homeTeamLogo,
    awayTeamLogo,
  } = useLocalSearchParams();

  const resolvedHomeTeamId = props?.homeTeamId ?? getParam(homeTeamId);
  const resolvedAwayTeamId = props?.awayTeamId ?? getParam(awayTeamId);
  const resolvedLeagueId = props?.leagueId ?? getParam(leagueId);

  if (!resolvedHomeTeamId || !resolvedAwayTeamId || !resolvedLeagueId) {
    return (
      <View style={styles.safe}>
        <View />
      </View>
    );
  }

  const resolvedHomeTeam = {
    name: props?.homeTeam?.name ?? getParam(homeTeamName) ?? '',
    logo: props?.homeTeam?.logo ?? getParam(homeTeamLogo) ?? '',
  };

  const resolvedAwayTeam = {
    name: props?.awayTeam?.name ?? getParam(awayTeamName) ?? '',
    logo: props?.awayTeam?.logo ?? getParam(awayTeamLogo) ?? '',
  };

  return (
    <PreMatchCompareScreen
      homeTeamId={String(resolvedHomeTeamId)}
      awayTeamId={String(resolvedAwayTeamId)}
      leagueId={String(resolvedLeagueId)}
      homeTeam={resolvedHomeTeam}
      awayTeam={resolvedAwayTeam}
    />
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});
