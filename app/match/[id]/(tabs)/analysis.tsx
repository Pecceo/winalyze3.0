import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { isMatchPreMatchMarketPickerEnabled } from '@/core/flags';
import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import { PreMatchAnalysisScreen } from '@/modules/match/upcoming/analysis';

export default function AnalysisTab() {
  const match = useMatchContext();
  const matchData = match?.matchData;
  const pickerEnabled = isMatchPreMatchMarketPickerEnabled();
  const marketFamily = pickerEnabled ? (match?.prematchMarketFamily ?? null) : 'statistics';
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
    <MatchTabFrame tabKey="analysis">
      {matchData && marketFamily ? (
        <PreMatchAnalysisScreen
          homeTeam={{
            id: String(matchData.home_team_id),
            name: matchData.home_team?.name ?? '',
            logo: matchData.home_team?.logo ?? '',
          }}
          awayTeam={{
            id: String(matchData.away_team_id),
            name: matchData.away_team?.name ?? '',
            logo: matchData.away_team?.logo ?? '',
          }}
          leagueId={String(matchData.league_id)}
          seasonId={matchData.season_id ?? matchData.league?.season ?? null}
          marketFamily={marketFamily}
        />
      ) : (
        <View style={styles.center}>
          <Text style={styles.message}>
            {matchData
              ? t(
                  'match.prematch.marketPicker.waitingSelection',
                  'Seleziona il tipo di mercati per continuare',
                )
              : t('match.prematch.marketPicker.matchUnavailable', 'Partita non disponibile')}
          </Text>
        </View>
      )}
    </MatchTabFrame>
  );
}
