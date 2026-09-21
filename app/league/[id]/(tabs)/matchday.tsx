// File: app/league/[id]/matchday/index.tsx
// Thin route per la vista "Giornata" del dominio leagues.
// Responsabilità: leggere il parametro dinamico id, validarlo e delegare a MatchdayScreen dal modulo src.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { useAppTheme } from '@/core/theme';
import { MatchdayScreen } from '@/modules/leagues/matchday';

export default function LeagueMatchdayRoute() {
  const league = useLeagueContext();
  const theme = useAppTheme();
  const leagueId = league?.leagueId;
  const seasonId = league?.leagueData?.season ?? null;
  const normalizedSubType = (league?.leagueData?.subType ?? '').trim().toLowerCase();
  const isDomesticCup = normalizedSubType === 'domestic_cup';
  const styles = StyleSheet.create({
    center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
    message: { color: theme.colors.textSecondary },
  });

  return (
    <LeagueTabFrame>
      {leagueId ? (
        <MatchdayScreen leagueId={leagueId} seasonId={seasonId} isDomesticCup={isDomesticCup} />
      ) : (
        <View style={styles.center}>
          <Text style={styles.message}>Lega non disponibile</Text>
        </View>
      )}
    </LeagueTabFrame>
  );
}
