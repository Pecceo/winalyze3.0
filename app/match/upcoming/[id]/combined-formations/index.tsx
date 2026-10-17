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

type RouteParams = {
  id?: string | string[];
  homeTeamId?: string | string[];
  awayTeamId?: string | string[];
  leagueId?: string | string[];
  seasonId?: string | string[];
};

function firstParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function resolveRouteParams(raw: RouteParams, matchData?: MatchData) {
  return Params.safeParse({
    id: matchData ? String(matchData.id) : (firstParam(raw.id) ?? ''),
    homeTeamId: matchData ? String(matchData.home_team_id) : (firstParam(raw.homeTeamId) ?? ''),
    awayTeamId: matchData ? String(matchData.away_team_id) : (firstParam(raw.awayTeamId) ?? ''),
    leagueId: matchData?.league_id ? String(matchData.league_id) : firstParam(raw.leagueId),
    seasonId: matchData?.season_id ? String(matchData.season_id) : firstParam(raw.seasonId),
  });
}

export default function CombinedFormationsRoute(props?: { matchData?: MatchData }) {
  const raw = useLocalSearchParams<RouteParams>();
  const parsed = resolveRouteParams(raw, props?.matchData);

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
