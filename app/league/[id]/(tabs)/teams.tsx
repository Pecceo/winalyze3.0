// Thin route: app/league/[id]/teams/index.tsx
// Responsabilità: leggere l'id dalla route e delegare alla Screen del modulo src.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { leagueTokens } from '@/modules/leagues/detail/constants/tokens';
import { TeamsScreen } from '@/modules/leagues/teams';

export default function TeamsRoute() {
  const league = useLeagueContext();
  const leagueId = league?.leagueId;
  const seasonId = league?.leagueData?.season ?? null;
  return (
    <LeagueTabFrame>
      {leagueId ? (
        <TeamsScreen
          leagueId={leagueId}
          seasonId={league?.seasonLoading ? null : seasonId}
          seasonLoading={league?.seasonLoading ?? false}
        />
      ) : (
        <View style={ui.wrap}>
          <Text style={ui.text}>Lega non disponibile</Text>
        </View>
      )}
    </LeagueTabFrame>
  );
}

const COLORS = leagueTokens.colors;
const ui = StyleSheet.create({
  text: { color: COLORS.textDim },
  wrap: { padding: leagueTokens.spacing.md },
});
