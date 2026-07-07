import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { useAppTheme } from '@/core/theme';
import { CombinedFormationsScreen } from '@/modules/match/upcoming/combined-formations';

export default function ProvaTab() {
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
    <MatchTabFrame>
      {matchData ? (
        <CombinedFormationsScreen
          matchData={{
            id: matchData.id,
            season_id: matchData.season_id ?? matchData.league?.season ?? null,
            league_id: matchData.league_id,
            home_team_id: matchData.home_team_id,
            away_team_id: matchData.away_team_id,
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
