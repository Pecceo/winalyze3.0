import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { useAppTheme } from '@/core/theme';
import { PreMatchCompareScreen } from '@/modules/match/upcoming/compare';

export default function CompareTab() {
  const match = useMatchContext();
  const matchData = match?.matchData;
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
        message: { color: theme.colors.textPrimary },
      }),
    [theme],
  );
  return (
    <MatchTabFrame>
      {matchData ? (
        <PreMatchCompareScreen
          homeTeamId={String(matchData.home_team_id)}
          awayTeamId={String(matchData.away_team_id)}
          leagueId={String(matchData.league_id)}
          homeTeam={{
            name: matchData.home_team?.name ?? '',
            logo: matchData.home_team?.logo ?? '',
          }}
          awayTeam={{
            name: matchData.away_team?.name ?? '',
            logo: matchData.away_team?.logo ?? '',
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
