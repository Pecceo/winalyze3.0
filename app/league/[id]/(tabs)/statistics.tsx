// Thin route: app/league/[id]/statistics/index.tsx
// Responsabilità: leggere parametro dinamico `id`, validarlo e montare la `StatisticsScreen` del modulo.
// Nessuna logica di fetch o UI extra: delega tutto a `src/modules/leagues/statistics`.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { leagueTokens } from '@/modules/leagues/detail/constants/tokens';
import { StatisticsScreen } from '@/modules/leagues/statistics';

const ui = StyleSheet.create({
  invalidText: { color: leagueTokens.colors.textDim },
  invalidWrap: { padding: 16 },
});

export default function StatisticsRoute() {
  const league = useLeagueContext();
  const leagueId = league?.leagueId;
  const seasonId = league?.leagueData?.season ?? null;
  return (
    <LeagueTabFrame>
      {leagueId ? (
        <StatisticsScreen leagueId={leagueId} seasonId={seasonId} />
      ) : (
        <View style={ui.invalidWrap}>
          <Text style={ui.invalidText}>Lega non disponibile</Text>
        </View>
      )}
    </LeagueTabFrame>
  );
}
