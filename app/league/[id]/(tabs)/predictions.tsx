// Thin route: app/league/[id]/(tabs)/predictions.tsx
// Responsibility: resolve current league id and mount leagues/predictions screen.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { leagueTokens } from '@/modules/leagues/detail/constants/tokens';
import { PredictionsScreen } from '@/modules/leagues/predictions';

const ui = StyleSheet.create({
  invalidText: { color: leagueTokens.colors.textDim },
  invalidWrap: { padding: leagueTokens.spacing.md },
});

export default function PredictionsRoute() {
  const league = useLeagueContext();
  const leagueId = league?.leagueId;
  const seasonId = league?.leagueData?.season ?? null;

  return (
    <LeagueTabFrame>
      {leagueId ? (
        <PredictionsScreen leagueId={leagueId} seasonId={seasonId} />
      ) : (
        <View style={ui.invalidWrap}>
          <Text style={ui.invalidText}>Lega non disponibile</Text>
        </View>
      )}
    </LeagueTabFrame>
  );
}
