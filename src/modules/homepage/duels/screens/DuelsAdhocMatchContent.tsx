import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { PreMatchAnalysisScreen } from '@/modules/match/upcoming/analysis';
import { CombinedFormationsScreen } from '@/modules/match/upcoming/combined-formations';
import { PreMatchCompareScreen } from '@/modules/match/upcoming/compare';
import { OfficialsTabScreen } from '@/modules/match/upcoming/officials';
import { t } from '@/src/core/i18n';
import { Text as AppText, useAppTheme } from '@/src/core/theme';

import type { DuelsAdhocScreenModel } from './useDuelsAdhocScreenModel';

export function DuelsAdhocMatchContent({ model }: { model: DuelsAdhocScreenModel }) {
  if (!model.homeTeam || !model.awayTeam || !model.syntheticMatchData) return null;
  const { activeTab, awayTeam, homeTeam, marketFamily, syntheticMatchData } = model;
  const missingMarketFamily = <WaitingMarketSelection />;

  if (activeTab === 'compare') {
    return (
      <MatchTabFrame>
        {marketFamily ? (
          <PreMatchCompareScreen
            awayTeam={{ logo: awayTeam.logo ?? '', name: awayTeam.name }}
            awayTeamId={String(awayTeam.id)}
            homeTeam={{ logo: homeTeam.logo ?? '', name: homeTeam.name }}
            homeTeamId={String(homeTeam.id)}
            leagueId={model.leagueIdToUse}
            marketFamily={marketFamily}
            seasonId={model.seasonIdToUse || null}
          />
        ) : (
          missingMarketFamily
        )}
      </MatchTabFrame>
    );
  }

  if (activeTab === 'analysis') {
    return (
      <MatchTabFrame>
        {marketFamily ? (
          <PreMatchAnalysisScreen
            awayTeam={{ id: String(awayTeam.id), logo: awayTeam.logo ?? '', name: awayTeam.name }}
            awayLeagueId={model.awayLeagueId || model.leagueIdToUse}
            homeTeam={{ id: String(homeTeam.id), logo: homeTeam.logo ?? '', name: homeTeam.name }}
            homeLeagueId={model.homeLeagueId || model.leagueIdToUse}
            leagueId={model.leagueIdToUse}
            marketFamily={marketFamily}
            seasonId={model.seasonIdToUse || null}
          />
        ) : (
          missingMarketFamily
        )}
      </MatchTabFrame>
    );
  }

  if (activeTab === 'officials') {
    return (
      <MatchTabFrame>
        <OfficialsTabScreen
          matchData={{
            away_team: { logo: awayTeam.logo ?? null },
            away_team_id: awayTeam.id,
            date: syntheticMatchData.date,
            home_team: { logo: homeTeam.logo ?? null },
            home_team_id: homeTeam.id,
            id: syntheticMatchData.id,
            season_id: syntheticMatchData.season_id ?? null,
            status: syntheticMatchData.status,
          }}
          teams={{
            awayTeam: { logo: awayTeam.logo ?? null, name: awayTeam.name },
            awayTeamId: awayTeam.id,
            homeTeam: { logo: homeTeam.logo ?? null, name: homeTeam.name },
            homeTeamId: homeTeam.id,
          }}
        />
      </MatchTabFrame>
    );
  }

  return (
    <MatchTabFrame>
      <CombinedFormationsScreen
        matchData={{
          away_team: { logo: awayTeam.logo ?? null },
          away_team_id: awayTeam.id,
          away_team_logo: awayTeam.logo ?? null,
          home_team: { logo: homeTeam.logo ?? null },
          home_team_id: homeTeam.id,
          home_team_logo: homeTeam.logo ?? null,
          id: syntheticMatchData.id,
          league_id: syntheticMatchData.league_id,
          season_id: syntheticMatchData.season_id ?? null,
        }}
      />
    </MatchTabFrame>
  );
}

function WaitingMarketSelection() {
  const theme = useAppTheme();
  const styles = useMemo<{ center: ViewStyle; message: TextStyle }>(
    () => ({
      center: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        padding: theme.spacing.xl,
      },
      message: { color: theme.colors.textPrimary, textAlign: 'center' },
    }),
    [theme],
  );
  return (
    <View style={styles.center}>
      <AppText style={styles.message}>
        {t(
          'match.prematch.marketPicker.waitingSelection',
          'Seleziona il tipo di mercati per continuare',
        )}
      </AppText>
    </View>
  );
}
