// Thin route per Combined Formations (pre-match) dopo il refactor.
// Legge i parametri base della partita e delega alla screen del modulo in src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { CombinedFormationsScreen } from '@/src/modules/match/upcoming/combined-formations';

const Params = z.object({
  id: z.string().min(1),
  homeTeamId: z.string().min(1),
  awayTeamId: z.string().min(1),
  leagueId: z.string().min(1).optional(),
  seasonId: z.string().min(1).optional(),
});

type MatchData = {
  id: string | number;
  league_id?: string | number | null;
  season_id?: string | number | null;
  home_team_id: string | number;
  away_team_id: string | number;
};

export default function CombinedFormationsRoute(props?: { matchData?: MatchData }) {
  const { id, homeTeamId, awayTeamId, leagueId, seasonId } = useLocalSearchParams();

  const parsed = Params.safeParse({
    id: props?.matchData ? String(props.matchData.id) : Array.isArray(id) ? id[0] : (id ?? ''),
    homeTeamId: props?.matchData
      ? String(props.matchData.home_team_id)
      : Array.isArray(homeTeamId)
        ? homeTeamId[0]
        : (homeTeamId ?? ''),
    awayTeamId: props?.matchData
      ? String(props.matchData.away_team_id)
      : Array.isArray(awayTeamId)
        ? awayTeamId[0]
        : (awayTeamId ?? ''),
    leagueId: props?.matchData?.league_id
      ? String(props.matchData.league_id)
      : Array.isArray(leagueId)
        ? leagueId[0]
        : leagueId,
    seasonId: props?.matchData?.season_id
      ? String(props.matchData.season_id)
      : Array.isArray(seasonId)
        ? seasonId[0]
        : seasonId,
  });

  if (!parsed.success) {
    return (
      <View style={styles.center}>
        <Text>Parametri match non validi</Text>
      </View>
    );
  }

  const matchData: MatchData = {
    id: parsed.data.id,
    league_id: parsed.data.leagueId ?? null,
    season_id: parsed.data.seasonId ?? null,
    home_team_id: parsed.data.homeTeamId,
    away_team_id: parsed.data.awayTeamId,
  };

  return <CombinedFormationsScreen matchData={matchData} />;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
