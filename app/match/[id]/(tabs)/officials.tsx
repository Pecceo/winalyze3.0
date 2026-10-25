import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { useAppTheme } from '@/core/theme';
import { OfficialsTabScreen } from '@/modules/match/upcoming/officials';

export default function OfficialsTab() {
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
    <MatchTabFrame tabKey="officials">
      {matchData ? (
        <OfficialsTabScreen
          matchData={{
            id: matchData.id,
            status: matchData.status,
            date: matchData.date,
            league_id: matchData.league_id,
            season_id: matchData.season_id ?? matchData.league?.season ?? null,
            home_team_id: matchData.home_team_id,
            away_team_id: matchData.away_team_id,
            home_team: { logo: matchData.home_team?.logo ?? null },
            away_team: { logo: matchData.away_team?.logo ?? null },
          }}
          teams={{
            homeTeamId: matchData.home_team_id,
            awayTeamId: matchData.away_team_id,
            homeTeam: {
              name: matchData.home_team?.name ?? '',
              logo: matchData.home_team?.logo ?? null,
            },
            awayTeam: {
              name: matchData.away_team?.name ?? '',
              logo: matchData.away_team?.logo ?? null,
            },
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
