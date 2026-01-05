import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { leagueTokens } from '@/modules/leagues/detail/constants/tokens';
import { MatchFormationsTabScreen } from '@/modules/match/completed/formations';

export default function FormationsTab() {
  const match = useMatchContext();
  const matchData = match?.matchData;
  return (
    <MatchTabFrame>
      {matchData ? (
        <MatchFormationsTabScreen
          fixtureId={matchData.id}
          home={{
            id: matchData.home_team_id,
            name: matchData.home_team?.name ?? undefined,
            logo: matchData.home_team?.logo ?? undefined,
          }}
          away={{
            id: matchData.away_team_id,
            name: matchData.away_team?.name ?? undefined,
            logo: matchData.away_team?.logo ?? undefined,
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
