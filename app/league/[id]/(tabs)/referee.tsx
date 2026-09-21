// File: app/league/[id]/referee/index.tsx
// Thin route per la tab "Arbitri" del dominio leagues.
// Responsabilità: Validare il parametro id e delegare allo screen del modulo src.
// Utilizzo: montato da app/league/[id].tsx quando la tab "arbitri" è attiva.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import componenti/moduli interni
import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { RefereeScreen } from '@/modules/leagues/referee';

const EMPTY_MESSAGE_COLOR = '#E0E0E0';

export default function LeagueRefereeRoute() {
  const league = useLeagueContext();
  const leagueId = league?.leagueId;
  const seasonId = league?.leagueData?.season ?? null;

  return (
    <LeagueTabFrame>
      {leagueId ? (
        <RefereeScreen
          leagueId={leagueId}
          seasonId={seasonId}
          leagueName={league?.leagueData?.name ?? null}
        />
      ) : (
        <View style={ui.center}>
          <Text style={ui.message}>Lega non disponibile</Text>
        </View>
      )}
    </LeagueTabFrame>
  );
}

const ui = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  message: { color: EMPTY_MESSAGE_COLOR },
});
