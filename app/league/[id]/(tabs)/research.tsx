// Thin route: app/league/[id]/(tabs)/research.tsx
// Responsabilita: leggere parametro dinamico `id`, validarlo e montare la `ResearchScreen` del modulo.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { isLeaguesSearchEnabled } from '@/core/flags';
import { leagueTokens } from '@/modules/leagues/detail/constants/tokens';
import { ResearchScreen } from '@/modules/leagues/research';
import { AppEmptyState } from '@/shared/ui/states';

const ui = StyleSheet.create({
  invalidText: { color: leagueTokens.colors.textDim },
  invalidWrap: { padding: 16 },
});

export default function ResearchRoute() {
  const league = useLeagueContext();
  const leagueId = league?.leagueId;
  const seasonId = league?.leagueData?.season ?? null;

  if (!isLeaguesSearchEnabled()) {
    return (
      <LeagueTabFrame>
        <View style={ui.invalidWrap}>
          <AppEmptyState title="Funzione temporaneamente disabilitata" />
        </View>
      </LeagueTabFrame>
    );
  }

  return (
    <LeagueTabFrame>
      {leagueId ? (
        <ResearchScreen leagueId={leagueId} seasonId={seasonId} />
      ) : (
        <View style={ui.invalidWrap}>
          <Text style={ui.invalidText}>Lega non disponibile</Text>
        </View>
      )}
    </LeagueTabFrame>
  );
}
