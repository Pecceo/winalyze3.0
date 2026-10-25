import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { useAppTheme } from '@/core/theme';
import { MatchBallCoordinatesTabScreen } from '@/modules/match/completed/ball-coordinates';

export default function CoordinatesTab() {
  const match = useMatchContext();
  const matchData = match?.matchData;
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
        message: { color: theme.colors.textPrimary },
      }) as const,
    [theme],
  );
  return (
    <MatchTabFrame tabKey="coordinates">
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
