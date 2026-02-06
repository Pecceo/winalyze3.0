// Thin route per la tab Officials (pre-match).
// Responsabilità: leggere parametri/props minimi e delegare a OfficialsTabScreen in src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { OfficialsTabScreen } from '@/modules/match/upcoming/officials';
import type { MatchDataShape, TeamsOverride } from '@/modules/match/upcoming/officials/types';

const getParam = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

type Props = {
  matchData?: MatchDataShape;
  teams?: TeamsOverride;
};

export default function OfficialsRoute(props?: Props) {
  const {
    id,
    status,
    date,
    homeTeamId,
    awayTeamId,
    homeTeamLogo,
    awayTeamLogo,
    homeTeamName,
    awayTeamName,
  } = useLocalSearchParams();

  const resolvedMatchData: MatchDataShape | null =
    props?.matchData ??
    (id && homeTeamId && awayTeamId
      ? {
          id: getParam(id) ?? '',
          status: getParam(status) ?? 'NS',
          ...(date ? { date: getParam(date) ?? null } : {}),
          home_team_id: getParam(homeTeamId) ?? '',
          away_team_id: getParam(awayTeamId) ?? '',
          home_team: { logo: getParam(homeTeamLogo) ?? null },
          away_team: { logo: getParam(awayTeamLogo) ?? null },
        }
      : null);

  const resolvedTeams: TeamsOverride | undefined =
    props?.teams ??
    (homeTeamId && awayTeamId
      ? {
          homeTeamId: getParam(homeTeamId),
          awayTeamId: getParam(awayTeamId),
          homeTeam: {
            name: getParam(homeTeamName) ?? '',
            logo: getParam(homeTeamLogo) ?? null,
          },
          awayTeam: {
            name: getParam(awayTeamName) ?? '',
            logo: getParam(awayTeamLogo) ?? null,
          },
        }
      : undefined);

  if (!resolvedMatchData) {
    return (
      <View style={styles.safe}>
        <View />
      </View>
    );
  }

  return <OfficialsTabScreen matchData={resolvedMatchData} teams={resolvedTeams} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});
