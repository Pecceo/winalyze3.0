import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { leagueTokens } from '@/modules/leagues/detail/constants/tokens';
import { MatchBallCoordinatesTabScreen } from '@/modules/match/completed/ball-coordinates';

export default function CoordinatesTab() {
  const match = useMatchContext();
  const matchData = match?.matchData;
  return (
    <MatchTabFrame>
      {matchData ? (
        <MatchBallCoordinatesTabScreen
          fixtureId={matchData.id}
          homeTeam={{
            id: matchData.home_team_id,
            name: matchData.home_team?.name ?? '',
            logo: matchData.home_team?.logo ?? null,
          }}
          awayTeam={{
            id: matchData.away_team_id,
            name: matchData.away_team?.name ?? '',
            logo: matchData.away_team?.logo ?? null,
          }}
        />
      ) : (
        <View style={styles.center}>
          <Text style={styles.message}>Partita non disponibile</Text>
        </View>
      )}
    </MatchTabFrame>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  message: { color: leagueTokens.colors.text },
});
