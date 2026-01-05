import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { leagueTokens } from '@/modules/leagues/detail/constants/tokens';
import { MatchStatisticsTabScreen } from '@/modules/match/completed/statistics';

export default function StatisticsTab() {
  const match = useMatchContext();
  const matchData = match?.matchData;
  return (
    <MatchTabFrame>
      {matchData ? (
        <MatchStatisticsTabScreen fixtureId={matchData.id} />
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
