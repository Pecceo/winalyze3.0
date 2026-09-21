// File: app/league/[id]/performance/index.tsx
// Thin route per la vista "Rendimenti" del dominio leagues.
// Responsabilità: leggere il parametro dinamico id, validarlo e delegare a PerformanceScreen dal modulo src.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { PerformanceScreen } from '@/src/modules/leagues/performance';

const EMPTY_MESSAGE_COLOR = '#E0E0E0';

export default function LeaguePerformanceRoute() {
  const league = useLeagueContext();
  const leagueId = league?.leagueId;
  const seasonId = league?.leagueData?.season ?? null;
  const leagueInfo = league?.leagueData
    ? { name: league.leagueData.name, logo: league.leagueData.logo }
    : undefined;

  return (
    <LeagueTabFrame>
      {leagueId ? (
        <PerformanceScreen leagueId={leagueId} seasonId={seasonId} leagueInfo={leagueInfo} />
      ) : (
        <View style={styles.center}>
          <Text style={styles.message}>Lega non disponibile</Text>
        </View>
      )}
    </LeagueTabFrame>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  message: { color: EMPTY_MESSAGE_COLOR },
});
