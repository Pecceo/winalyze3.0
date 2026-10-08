// File: src/modules/match/upcoming/compare/screens/PreMatchCompareScreen.tsx
// Descrizione: Orchestratore della schermata Compare pre-match.

import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';

import { track } from '@/core/analytics';
import { isMatchPreMatchClassicMarketsEnabled, isMatchPreMatchCompareEnabled } from '@/core/flags';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { useMatchPerfOpen } from '@/modules/match/performance/useMatchPerfOpen';
import type { MarketFamily } from '@/shared/markets/types';
import { AppEmptyState } from '@/shared/ui/states';

import { registerMatchCompareI18n, mc } from '../i18n/register';
import { ClassicCompareView } from '../views/ClassicCompareView';
import { StatisticsCompareView } from '../views/StatisticsCompareView';

export type PreMatchCompareScreenProps = {
  fixtureId?: string;
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  homeTeam: { name: string; logo: string };
  awayTeam: { name: string; logo: string };
  marketFamily?: MarketFamily;
};

export function PreMatchCompareScreen(props: PreMatchCompareScreenProps) {
  registerMatchCompareI18n();
  const theme = useAppTheme();
  const centeredStyle = useMemo(
    () =>
      ({
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        padding: theme.spacing.xl,
      }) as const,
    [theme],
  );
  const screenStyle = useMemo(() => ({ flex: 1 }) as const, []);

  const compareEnabled = isMatchPreMatchCompareEnabled();
  const classicEnabled = isMatchPreMatchClassicMarketsEnabled();
  const requestedFamily = props.marketFamily ?? 'statistics';
  const viewProps = {
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
    leagueId: props.leagueId,
    homeTeam: props.homeTeam,
    awayTeam: props.awayTeam,
  };
  const disabledPerfMetrics = useMemo(
    () => ({
      awayTeamId: props.awayTeamId,
      homeTeamId: props.homeTeamId,
      leagueId: props.leagueId,
      marketFamily: requestedFamily,
    }),
    [props.awayTeamId, props.homeTeamId, props.leagueId, requestedFamily],
  );
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Compare.Perf.Open',
    enabled: !compareEnabled,
    loading: false,
    metrics: disabledPerfMetrics,
    resetKey: `${props.homeTeamId}:${props.awayTeamId}:${props.leagueId}:${requestedFamily}`,
    scope: 'match.upcoming.compare',
    status: 'disabled',
  });

  useEffect(() => {
    if (!compareEnabled) {
      logger.info('Match.PreMatch.Compare.Disabled', {
        leagueId: props.leagueId,
        homeTeamId: props.homeTeamId,
        awayTeamId: props.awayTeamId,
      });
      track('Match.PreMatch.Compare.Disabled', {
        leagueId: props.leagueId,
        homeTeamId: props.homeTeamId,
        awayTeamId: props.awayTeamId,
      });
    }
  }, [compareEnabled, props.awayTeamId, props.homeTeamId, props.leagueId]);

  if (!compareEnabled) {
    return (
      <View style={centeredStyle} testID="screen.match.compare.disabled">
        <AppEmptyState
          title={mc('disabled', 'Confronto temporaneamente disabilitato')}
          testID="match.compare.disabled.empty"
        />
      </View>
    );
  }

  if (requestedFamily === 'classic' && classicEnabled) {
    return (
      <View style={screenStyle} testID="screen.match.compare">
        <ClassicCompareView {...viewProps} />
      </View>
    );
  }

  return (
    <View style={screenStyle} testID="screen.match.compare">
      <StatisticsCompareView
        {...viewProps}
        {...(props.fixtureId ? { fixtureId: props.fixtureId } : {})}
        showClassicFallbackNotice={requestedFamily === 'classic' && !classicEnabled}
      />
    </View>
  );
}
