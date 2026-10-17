// File: src/modules/homepage/duels/screens/DuelsTeamsScreen.tsx
// Descrizione: Schermata principale della feature "Duels" (ex Compare Teams).
// Responsabilita: collega dati, navigazione e telemetria al wizard visuale.

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHomepagePerfOpen } from '@/modules/homepage/shared/hooks/useHomepagePerfOpen';
import { matchComparisonEntryHref, matchEntryHref } from '@/shared/navigation/detailRoutes';
import { track } from '@/src/core/analytics';
import { logger } from '@/src/core/logger/logger';
import { useAppTheme } from '@/src/core/theme';

import { DUELS_SCOPE } from '../constants/scope';
import { STEP, useCompareFlow } from '../hooks/useCompareFlow';
import { useLeaguesList } from '../hooks/useLeaguesList';
import { useTeamsByLeague } from '../hooks/useTeamsByLeague';
import { hd, registerHomepageDuelsI18n } from '../i18n/register';
import { resolveUpcomingFixtureId } from '../services/fixtures';
import { duelsQueryKeys } from '../services/queryKeys';

import { useDuelsTeamsStyles } from './DuelsTeamsScreen.styles';
import { DuelsTeamsScreenContent } from './DuelsTeamsScreenContent';

const SafeAreaViewWithStyle = SafeAreaView as unknown as React.ComponentType<
  React.ComponentProps<typeof SafeAreaView> & { style?: React.ComponentProps<typeof View>['style'] }
>;

export function DuelsTeamsScreen() {
  registerHomepageDuelsI18n();
  const theme = useAppTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const flow = useCompareFlow();
  const queryClient = useQueryClient();
  const isLeaguesStep = isLeagueStep(flow.currentStep);
  const leaguesQ = useLeaguesList(
    isLeaguesStep,
    flow.currentStep === STEP.HomeLeague ? 'home' : 'away',
  );
  const activeLeague = flow.currentStep === STEP.HomeTeam ? flow.homeLeague : flow.awayLeague;
  const teamsQ = useTeamsByLeague(
    activeLeague?.id,
    activeLeague?.seasonId,
    isTeamStep(flow.currentStep) && !!activeLeague,
    flow.currentStep === STEP.HomeTeam ? 'home' : 'away',
  );
  const loading = leaguesQ.loading || teamsQ.loading;
  const errorMessage = getErrorMessage(leaguesQ.error || teamsQ.error || null);
  const styles = useDuelsTeamsStyles({
    bottomInset: insets.bottom,
    contentTop: Math.round(height * 0.08),
    topOffset: Math.round(insets.top + theme.spacing.md),
  });
  const duelsPerf = useMemo(
    () => ({
      metrics: {
        leaguesCount: leaguesQ.data?.length ?? 0,
        step: flow.currentStep,
        teamsCount: teamsQ.data?.length ?? 0,
      },
      status: getPerfStatus(errorMessage, isLeaguesStep, leaguesQ.data?.length ?? 0),
    }),
    [errorMessage, flow.currentStep, isLeaguesStep, leaguesQ.data, teamsQ.data],
  );

  useHomepagePerfOpen({
    analyticsEvent: 'Homepage.Duels.Perf.Open',
    loading,
    metrics: duelsPerf.metrics,
    scope: 'homepage.duels',
    status: duelsPerf.status,
  });

  useEffect(() => {
    track('Duels.Opened', { step: flow.currentStep });
    logger.info(DUELS_SCOPE, 'wizard:enter', { step: flow.currentStep });
  }, [flow.currentStep]);

  const onBack = () => {
    if (flow.currentStep > STEP.HomeLeague) {
      logger.info(DUELS_SCOPE, 'wizard:back', { step: flow.currentStep });
      flow.prev();
      return;
    }
    router.back();
  };

  const onGoHome = () => {
    flow.resetAll();
    queryClient.removeQueries({ queryKey: duelsQueryKeys.leagues.all });
    queryClient.removeQueries({ queryKey: duelsQueryKeys.teams.all });
    queryClient.removeQueries({ queryKey: duelsQueryKeys.fixture.all });
    router.push('/homepage/home');
  };

  const onProceed = async () => {
    if (!flow.homeTeam || !flow.awayTeam || !flow.homeLeague || !flow.awayLeague) {
      logger.warn(DUELS_SCOPE, 'wizard:invalid:state', { step: flow.currentStep });
      return;
    }

    const shouldResolveFixture =
      String(flow.homeLeague.id) === String(flow.awayLeague.id) &&
      String(flow.homeLeague.seasonId ?? '') === String(flow.awayLeague.seasonId ?? '');
    if (shouldResolveFixture && (await tryResolveFixture(flow, router))) return;
    navigateToAdhocComparison(flow, router);
  };

  return (
    <SafeAreaViewWithStyle style={styles.safeArea} edges={['top']} testID="screen.home.duels">
      <DuelsTeamsScreenContent
        errorMessage={errorMessage}
        flow={flow}
        isLeaguesStep={isLeaguesStep}
        leaguesQ={leaguesQ}
        loading={loading}
        onBack={onBack}
        onGoHome={onGoHome}
        onProceed={onProceed}
        styles={styles}
        teamsQ={teamsQ}
      />
    </SafeAreaViewWithStyle>
  );
}

function isLeagueStep(step: number): boolean {
  return step === STEP.HomeLeague || step === STEP.AwayLeague;
}

function isTeamStep(step: number): boolean {
  return step === STEP.HomeTeam || step === STEP.AwayTeam;
}

function getErrorMessage(error: unknown): string | null {
  if (!error) return null;
  if (typeof error === 'object' && 'message' in error) {
    return String(
      error.message ||
        hd('compare.error', 'Si e verificato un errore durante il caricamento dei dati'),
    );
  }
  return hd('compare.error', 'Si e verificato un errore durante il caricamento dei dati');
}

function getPerfStatus(errorMessage: string | null, isLeaguesStep: boolean, leaguesCount: number) {
  if (errorMessage) return 'error';
  return isLeaguesStep && leaguesCount === 0 ? 'empty' : 'success';
}

async function tryResolveFixture(
  flow: ReturnType<typeof useCompareFlow>,
  router: ReturnType<typeof useRouter>,
) {
  if (!flow.homeTeam || !flow.awayTeam || !flow.homeLeague) return false;
  const startedAt = Date.now();
  logger.info(DUELS_SCOPE, 'resolver:start', {
    homeTeamId: flow.homeTeam.id,
    awayTeamId: flow.awayTeam.id,
    leagueId: flow.homeLeague.id,
    seasonId: flow.homeLeague.seasonId ?? null,
  });
  try {
    const fixtureId = await resolveUpcomingFixtureId({
      homeTeamId: flow.homeTeam.id,
      awayTeamId: flow.awayTeam.id,
      leagueId: flow.homeLeague.id,
      seasonId: flow.homeLeague.seasonId,
    });
    const elapsedMs = Date.now() - startedAt;
    if (!fixtureId) {
      track('Duels.ResolveFixture.Empty', { ms: elapsedMs });
      return false;
    }
    track('Duels.ResolveFixture.Success', { fixtureId, ms: elapsedMs });
    logger.info(DUELS_SCOPE, 'nav:to:match', { fixtureId });
    router.push(matchEntryHref(fixtureId));
    return true;
  } catch (error) {
    const message = (error as Error).message;
    track('Duels.ResolveFixture.Error', { message });
    logger.error(DUELS_SCOPE, 'resolver:error', { message });
    return false;
  }
}

function navigateToAdhocComparison(
  flow: ReturnType<typeof useCompareFlow>,
  router: ReturnType<typeof useRouter>,
) {
  if (!flow.homeTeam || !flow.awayTeam || !flow.homeLeague || !flow.awayLeague) return;
  const metadata = {
    homeTeamId: flow.homeTeam.id,
    awayTeamId: flow.awayTeam.id,
    homeLeagueId: flow.homeLeague.id,
    awayLeagueId: flow.awayLeague.id,
    homeSeasonId: flow.homeLeague.seasonId ?? null,
    awaySeasonId: flow.awayLeague.seasonId ?? null,
  };
  track('Duels.Adhoc.Launched', metadata);
  logger.info(DUELS_SCOPE, 'nav:to:adhoc', metadata);
  router.push(
    matchComparisonEntryHref({
      ...metadata,
      homeSeasonId: flow.homeLeague.seasonId ?? undefined,
      awaySeasonId: flow.awayLeague.seasonId ?? undefined,
    }),
  );
}
