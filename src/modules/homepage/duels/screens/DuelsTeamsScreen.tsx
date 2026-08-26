// File: src/modules/homepage/duels/screens/DuelsTeamsScreen.tsx
// Descrizione: Schermata principale della feature "Duels" (ex Compare Teams).
// Responsabilita: Orchestrare il wizard a 5 step usando hooks/services del modulo.
// Utilizzo: Invocata dal route file app/homepage/duels/index.tsx (thin screen).

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ArrowLeft, Home } from 'lucide-react-native';
import React, { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { Button, TouchableRipple } from 'react-native-paper';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const SafeAreaViewWithStyle = SafeAreaView as unknown as React.ComponentType<
  React.ComponentProps<typeof SafeAreaView> & {
    style?: React.ComponentProps<typeof View>['style'];
  }
>;

// Import helper/utilita
import { useHomepagePerfOpen } from '@/modules/homepage/shared/hooks/useHomepagePerfOpen';
import { Image } from '@/shared/components/SafeImage';
import { matchComparisonEntryHref, matchEntryHref } from '@/shared/navigation/detailRoutes';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { track } from '@/src/core/analytics';
import { t } from '@/src/core/i18n';
import { logger } from '@/src/core/logger/logger';
import { Text as AppText, useAppTheme } from '@/src/core/theme';

// Import componenti/modulo interni
import { LeagueGrid, TeamGrid } from '../components/DuelsWizard';
import { LoadingState } from '../components/LoadingState';
import { DUELS_SCOPE } from '../constants/scope';
import { useCompareFlow, STEP } from '../hooks/useCompareFlow';
import { useLeaguesList } from '../hooks/useLeaguesList';
import { useTeamsByLeague } from '../hooks/useTeamsByLeague';
import { hd, registerHomepageDuelsI18n } from '../i18n/register';
import { resolveUpcomingFixtureId } from '../services/fixtures';
import { duelsQueryKeys } from '../services/queryKeys';
import type { League, Team } from '../services/schemas';

// Nome e ruolo: CompareTeamsScreen — orchestratore del wizard di confronto a 5 step.
// Quando viene usata: route dedicate della feature Compare Teams.
// Note tecniche: Screen "thin" delega fetch e stato agli hooks (TanStack Query + useCompareFlow).

export function DuelsTeamsScreen() {
  registerHomepageDuelsI18n();
  const theme = useAppTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Stato e variabili locali
  const router = useRouter();
  const flow = useCompareFlow();
  const queryClient = useQueryClient();

  // Normalizzazione stato query + side context
  const isLeaguesStep =
    flow.currentStep === STEP.HomeLeague || flow.currentStep === STEP.AwayLeague;
  const leaguesQ = useLeaguesList(
    isLeaguesStep,
    flow.currentStep === STEP.HomeLeague ? 'home' : 'away',
  );
  const activeLeague = flow.currentStep === STEP.HomeTeam ? flow.homeLeague : flow.awayLeague;
  const activeLeagueId = activeLeague?.id;
  const activeSeasonId = activeLeague?.seasonId;
  const teamsQ = useTeamsByLeague(
    activeLeagueId,
    activeSeasonId,
    (flow.currentStep === STEP.HomeTeam && !!flow.homeLeague) ||
      (flow.currentStep === STEP.AwayTeam && !!flow.awayLeague),
    flow.currentStep === STEP.HomeTeam ? 'home' : 'away',
  );

  const loading = leaguesQ.loading || teamsQ.loading;
  const rawError: unknown = leaguesQ.error || teamsQ.error || null;
  const errorMessage =
    rawError && typeof rawError === 'object' && rawError !== null && 'message' in rawError
      ? String(
          (rawError as { message?: unknown }).message ||
            hd('compare.error', 'Si e verificato un errore durante il caricamento dei dati'),
        )
      : rawError
        ? hd('compare.error', 'Si e verificato un errore durante il caricamento dei dati')
        : null;
  const duelsPerf = useMemo(() => {
    const leaguesCount = leaguesQ.data?.length ?? 0;
    const teamsCount = teamsQ.data?.length ?? 0;
    const status = errorMessage
      ? 'error'
      : isLeaguesStep && leaguesCount === 0
        ? 'empty'
        : 'success';

    return {
      metrics: {
        leaguesCount,
        step: flow.currentStep,
        teamsCount,
      },
      status,
    };
  }, [errorMessage, flow.currentStep, isLeaguesStep, leaguesQ.data, teamsQ.data]);

  useHomepagePerfOpen({
    analyticsEvent: 'Homepage.Duels.Perf.Open',
    loading,
    metrics: duelsPerf.metrics,
    scope: 'homepage.duels',
    status: duelsPerf.status,
  });

  const contentTop = Math.round(height * 0.08);
  const topOffset = Math.round(insets.top + theme.spacing.md);
  const styles = useMemo(() => {
    const next: {
      actionButton: ViewStyle;
      actionContent: ViewStyle;
      actionLabel: TextStyle;
      actionRow: ViewStyle;
      backButton: ViewStyle;
      content: ViewStyle;
      glassContent: ViewStyle;
      glassPanel: ViewStyle;
      header: ViewStyle;
      headerRow: ViewStyle;
      homeButton: ViewStyle;
      proceedButton: ViewStyle;
      proceedContent: ViewStyle;
      proceedLabel: TextStyle;
      safeArea: ViewStyle;
      stepDot: ViewStyle;
      stepDotActive: ViewStyle;
      stepDotDone: ViewStyle;
      stepDotFill: ViewStyle;
      stepDotIdle: ViewStyle;
      stepsRow: ViewStyle;
      titleCountChip: ViewStyle;
      titleCountText: TextStyle;
      titleRow: ViewStyle;
      topControls: ViewStyle;
      vs: TextStyle;
      vsBadge: ViewStyle;
    } = {
      actionButton: {
        borderRadius: theme.radius.pill,
        marginHorizontal: theme.spacing.xs,
      },
      actionContent: { paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.xs },
      actionLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        textTransform: 'none',
      },
      actionRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
      },
      backButton: {
        alignItems: 'center',
        borderRadius: theme.radius.pill,
        height: theme.spacing['4xl'],
        justifyContent: 'center',
        width: theme.spacing['4xl'],
      },
      content: {
        paddingBottom: theme.spacing['9xl'] + insets.bottom,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: contentTop,
      },
      glassContent: { padding: theme.spacing.sm },
      glassPanel: {
        borderRadius: theme.radius.lg,
        overflow: 'hidden',
      },
      header: {
        paddingBottom: theme.spacing.xxl,
        paddingTop: theme.spacing.sm,
      },
      headerRow: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.lg,
      },
      homeButton: {
        alignItems: 'center',
        borderRadius: theme.radius.pill,
        height: theme.spacing['4xl'],
        justifyContent: 'center',
        width: theme.spacing['4xl'],
      },
      proceedButton: {
        alignSelf: 'center',
        borderRadius: theme.radius.pill,
        marginBottom: theme.spacing.lg,
        marginTop: theme.spacing.sm,
      },
      proceedContent: {
        paddingHorizontal: theme.spacing['2xl'],
        paddingVertical: theme.spacing.sm,
      },
      proceedLabel: {
        color: theme.colors.accentContrast,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
        textTransform: 'none',
      },
      safeArea: { backgroundColor: theme.colors.transparent, flex: 1 },
      stepDot: {
        borderRadius: theme.radius.pill,
        height: theme.spacing.sm,
        marginHorizontal: theme.spacing.xs,
        width: theme.spacing['2xl'],
      },
      stepDotActive: { backgroundColor: theme.colors.accent },
      stepDotDone: { backgroundColor: theme.colors.accentSoft },
      stepDotFill: { borderRadius: theme.radius.pill, flex: 1 },
      stepDotIdle: { backgroundColor: theme.colors.border },
      stepsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: theme.spacing.xl,
      },
      titleCountChip: {
        backgroundColor: theme.colors.accentSoft,
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
      },
      titleCountText: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xs,
      },
      titleRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginBottom: theme.spacing.md,
        marginTop: theme.spacing.sm,
      },
      topControls: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        left: theme.spacing.lg,
        position: 'absolute',
        right: theme.spacing.lg,
        top: topOffset,
        zIndex: 5,
      },
      vs: {
        color: theme.colors.accentContrast,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      },
      vsBadge: {
        alignItems: 'center',
        backgroundColor: theme.colors.accent,
        borderRadius: theme.radius.pill,
        height: theme.spacing['3xl'],
        justifyContent: 'center',
        marginHorizontal: theme.spacing.xs,
        width: theme.spacing['3xl'],
      },
    };

    return next;
  }, [theme, contentTop, topOffset, insets.bottom]);

  const onBack = () => {
    if (flow.currentStep > STEP.HomeLeague) {
      logger.info(DUELS_SCOPE, 'wizard:back', { step: flow.currentStep });
      flow.prev();
    } else {
      router.back();
    }
  };

  const safeT = (key: string, fallback: string) => hd(key, fallback);
  const renderTitle = () => {
    switch (flow.currentStep) {
      case STEP.HomeLeague:
        return safeT('wizard.step1', 'Seleziona lega');
      case STEP.HomeTeam:
        return safeT('wizard.step2', 'Seleziona squadra');
      case STEP.AwayLeague:
        return safeT('wizard.step3', 'Seleziona lega avversaria');
      case STEP.AwayTeam:
        return safeT('wizard.step4', 'Seleziona squadra avversaria');
      default:
        return '';
    }
  };
  const steps = [STEP.HomeLeague, STEP.HomeTeam, STEP.AwayLeague, STEP.AwayTeam];
  const activeStep = flow.currentStep === STEP.Summary ? STEP.AwayTeam : flow.currentStep;
  const currentCount = isLeaguesStep
    ? (leaguesQ.data?.length ?? 0)
    : (() => {
        const teamsList = teamsQ.data ?? [];
        if (flow.currentStep === STEP.AwayTeam && flow.homeTeam) {
          return teamsList.filter((t_: Team) => t_.id !== flow.homeTeam?.id).length;
        }
        return teamsList.length;
      })();

  const proceed = async () => {
    if (!flow.homeTeam || !flow.awayTeam || !flow.homeLeague || !flow.awayLeague) {
      logger.warn(DUELS_SCOPE, 'wizard:invalid:state', { step: flow.currentStep });
      return;
    }

    const sameLeague = String(flow.homeLeague.id) === String(flow.awayLeague.id);
    const sameSeason =
      String(flow.homeLeague.seasonId ?? '') === String(flow.awayLeague.seasonId ?? '');
    if (sameLeague && sameSeason) {
      const t0 = Date.now();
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
        const ms = Date.now() - t0;
        if (fixtureId) {
          track('Duels.ResolveFixture.Success', { fixtureId, ms });
          logger.info(DUELS_SCOPE, 'nav:to:match', { fixtureId });
          router.push(matchEntryHref(fixtureId));
          return;
        }
        track('Duels.ResolveFixture.Empty', { ms });
      } catch (e) {
        track('Duels.ResolveFixture.Error', { message: (e as Error).message });
        logger.error(DUELS_SCOPE, 'resolver:error', { message: (e as Error).message });
      }
    }

    track('Duels.Adhoc.Launched', {
      homeTeamId: flow.homeTeam.id,
      awayTeamId: flow.awayTeam.id,
      homeLeagueId: flow.homeLeague.id,
      awayLeagueId: flow.awayLeague.id,
      homeSeasonId: flow.homeLeague.seasonId ?? null,
      awaySeasonId: flow.awayLeague.seasonId ?? null,
    });
    logger.info(DUELS_SCOPE, 'nav:to:adhoc', {
      homeTeamId: flow.homeTeam.id,
      awayTeamId: flow.awayTeam.id,
      homeLeagueId: flow.homeLeague.id,
      awayLeagueId: flow.awayLeague.id,
      homeSeasonId: flow.homeLeague.seasonId ?? null,
      awaySeasonId: flow.awayLeague.seasonId ?? null,
    });
    router.push(
      matchComparisonEntryHref({
        homeTeamId: flow.homeTeam.id,
        awayTeamId: flow.awayTeam.id,
        homeLeagueId: flow.homeLeague.id,
        awayLeagueId: flow.awayLeague.id,
        homeSeasonId: flow.homeLeague.seasonId ?? undefined,
        awaySeasonId: flow.awayLeague.seasonId ?? undefined,
      }),
    );
  };

  const goHome = () => {
    flow.resetAll();
    queryClient.removeQueries({ queryKey: duelsQueryKeys.leagues.all });
    queryClient.removeQueries({ queryKey: duelsQueryKeys.teams.all });
    queryClient.removeQueries({ queryKey: duelsQueryKeys.fixture.all });
    router.push('/homepage/home');
  };

  useEffect(() => {
    track('Duels.Opened', { step: flow.currentStep });
    logger.info(DUELS_SCOPE, 'wizard:enter', { step: flow.currentStep });
  }, [flow.currentStep]);

  const renderLeagueStep = (side: 'home' | 'away') => {
    const selectedId = side === 'home' ? flow.homeLeague?.id : flow.awayLeague?.id;
    const step = side === 'home' ? STEP.HomeLeague : STEP.AwayLeague;
    const data = leaguesQ.data ?? [];
    if (data.length === 0) {
      return (
        <AppEmptyState
          title={safeT('wizard.empty.leagues', 'Nessuna lega trovata')}
          subtitle={getEmptyDescription('leagues')}
          actionLabel={t('common.retry')}
          onAction={() => leaguesQ.refresh()}
        />
      );
    }
    return (
      <LeagueGrid
        leagues={data}
        selectedId={selectedId}
        onSelect={(l) => {
          logger.info(DUELS_SCOPE, 'league:selected', { step, leagueId: l.id, side });
          if (side === 'home') {
            flow.selectHomeLeague(l);
          } else {
            flow.selectAwayLeague(l);
          }
        }}
      />
    );
  };

  const renderTeamStep = (side: 'home' | 'away') => {
    const selectedId = side === 'home' ? flow.homeTeam?.id : flow.awayTeam?.id;
    const step = side === 'home' ? STEP.HomeTeam : STEP.AwayTeam;
    let data = teamsQ.data ?? [];
    if (side === 'away' && flow.homeTeam) {
      data = data.filter((t_: Team) => t_.id !== flow.homeTeam?.id);
    }
    if (data.length === 0) {
      return (
        <AppEmptyState
          title={safeT('wizard.empty.teams', 'Nessuna squadra trovata')}
          subtitle={getEmptyDescription('teams')}
          actionLabel={t('common.retry')}
          onAction={() => teamsQ.refresh()}
        />
      );
    }
    return (
      <TeamGrid
        teams={data}
        selectedId={selectedId}
        onSelect={(t_) => {
          logger.info(DUELS_SCOPE, 'team:selected', { step, teamId: t_.id, side });
          if (side === 'home') {
            flow.selectHomeTeam(t_);
          } else {
            flow.selectAwayTeam(t_);
          }
        }}
      />
    );
  };

  return (
    <SafeAreaViewWithStyle style={styles.safeArea} edges={['top']} testID="screen.home.duels">
      <View style={styles.topControls} pointerEvents="box-none">
        <TouchableRipple
          onPress={onBack}
          testID="duelsTeams.back"
          accessibilityRole="button"
          accessibilityLabel={hd('compare.back', 'Torna Indietro')}
          accessibilityHint={
            flow.currentStep === STEP.HomeLeague ? 'Chiude il wizard' : 'Torna allo step precedente'
          }
          style={styles.backButton}
        >
          <ArrowLeft size={32} color={theme.colors.textPrimary} />
        </TouchableRipple>
        <TouchableRipple
          onPress={goHome}
          testID="duelsTeams.home"
          accessibilityRole="button"
          accessibilityLabel={hd('compare.home', 'Torna alla home')}
          style={styles.homeButton}
        >
          <Home size={32} color={theme.colors.textPrimary} />
        </TouchableRipple>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="duelsTeams.scroll"
      >
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TeamHeaderSlot
              side="home"
              team={flow.homeTeam}
              league={flow.homeLeague}
              placeholder={safeT('wizard.header.home', 'Squadra\ncasa')}
              onPress={() => flow.goTo(STEP.HomeTeam)}
              disabled={!flow.homeTeam}
            />
            <View style={styles.vsBadge}>
              <AppText style={styles.vs}>{t('common.vs')}</AppText>
            </View>
            <TeamHeaderSlot
              side="away"
              team={flow.awayTeam}
              league={flow.awayLeague}
              placeholder={safeT('wizard.header.away', 'Squadra\ntrasferta')}
              onPress={() => flow.goTo(STEP.AwayTeam)}
              disabled={!flow.awayTeam}
            />
          </View>
        </View>

        <View style={styles.stepsRow} accessibilityRole="list" accessibilityLabel="Step duello">
          {steps.map((s) => {
            const canNavigate = s <= activeStep;
            return (
              <TouchableRipple
                disabled={!canNavigate}
                key={s}
                testID={`duelsTeams.step.${s}`}
                onPress={() => canNavigate && flow.goTo(s)}
                style={[
                  styles.stepDot,
                  s === activeStep
                    ? styles.stepDotActive
                    : s < activeStep
                      ? styles.stepDotDone
                      : styles.stepDotIdle,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Step ${s}`}
              >
                <View style={styles.stepDotFill} />
              </TouchableRipple>
            );
          })}
        </View>

        {flow.currentStep === STEP.Summary && flow.isComplete && (
          <>
            <Button
              mode="contained"
              buttonColor={theme.colors.accent}
              textColor={theme.colors.accentContrast}
              style={styles.proceedButton}
              contentStyle={styles.proceedContent}
              labelStyle={styles.proceedLabel}
              onPress={proceed}
              accessibilityRole="button"
              accessibilityLabel={safeT('wizard.cta.proceed', 'Procedi')}
              testID="duelsTeams.proceed"
            >
              {safeT('wizard.cta.proceed', 'Procedi')}
            </Button>
            <View style={styles.actionRow}>
              <Button
                mode="outlined"
                onPress={flow.swapTeams}
                style={styles.actionButton}
                contentStyle={styles.actionContent}
                labelStyle={styles.actionLabel}
                testID="duelsTeams.swap"
              >
                {safeT('wizard.cta.swap', 'Inverti')}
              </Button>
              <Button
                mode="outlined"
                onPress={flow.resetAll}
                style={styles.actionButton}
                contentStyle={styles.actionContent}
                labelStyle={styles.actionLabel}
                testID="duelsTeams.reset"
              >
                {safeT('wizard.cta.reset', 'Ricomincia')}
              </Button>
            </View>
          </>
        )}

        {flow.currentStep !== STEP.Summary && (
          <View style={styles.titleRow}>
            <AppText variant="sectionTitle">{renderTitle()}</AppText>
            {currentCount > 0 ? (
              <View style={styles.titleCountChip}>
                <AppText style={styles.titleCountText}>{String(currentCount)}</AppText>
              </View>
            ) : null}
          </View>
        )}

        <QueryState
          isLoading={loading}
          error={errorMessage ?? null}
          isEmpty={false}
          renderLoading={() => (
            <LoadingState
              message={safeT('wizard.loading.generic', 'Caricamento...')}
              variant="grid"
              items={
                flow.currentStep === STEP.HomeTeam || flow.currentStep === STEP.AwayTeam ? 10 : 6
              }
            />
          )}
          renderError={(error) => (
            <AppErrorState
              title={t('common.errorTitle')}
              subtitle={getSafeErrorMessage(error, errorMessage)}
              onRetry={() => {
                logger.warn(DUELS_SCOPE, 'fetch:retry', { step: flow.currentStep });
                if (flow.currentStep === STEP.HomeLeague || flow.currentStep === STEP.AwayLeague) {
                  leaguesQ.refresh();
                } else if (
                  (flow.currentStep === STEP.HomeTeam && !!flow.homeLeague) ||
                  (flow.currentStep === STEP.AwayTeam && !!flow.awayLeague)
                ) {
                  teamsQ.refresh();
                }
              }}
              retryLabel={t('common.retry')}
              debugMessage={typeof error === 'string' ? error : undefined}
            />
          )}
        >
          {flow.currentStep !== STEP.Summary && (
            <View style={styles.glassPanel}>
              <View style={styles.glassContent}>
                {flow.currentStep === STEP.HomeLeague && renderLeagueStep('home')}
                {flow.currentStep === STEP.HomeTeam && renderTeamStep('home')}
                {flow.currentStep === STEP.AwayLeague && renderLeagueStep('away')}
                {flow.currentStep === STEP.AwayTeam && renderTeamStep('away')}
              </View>
            </View>
          )}
        </QueryState>
      </ScrollView>
    </SafeAreaViewWithStyle>
  );
}

function TeamHeaderSlot({
  team,
  league,
  side,
  placeholder,
  onPress,
  disabled,
}: {
  team: Team | null;
  league: League | null;
  side: 'home' | 'away';
  placeholder: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useAppTheme();
  const filled = !!team && !!league;
  const logoSize = Math.round(theme.spacing['5xl']);

  const styles = useMemo(() => {
    const next: {
      logo: ImageStyle;
      slot: ViewStyle;
      slotContent: ViewStyle;
      slotFilled: ViewStyle;
      slotPlaceholder: TextStyle;
    } = {
      logo: { height: logoSize, width: logoSize },
      slot: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        flex: 1,
        minHeight: theme.spacing['7xl'],
        overflow: 'hidden',
        padding: theme.spacing.sm,
      },
      slotContent: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: theme.spacing['5xl'],
        width: '100%',
      },
      slotFilled: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.transparent,
        borderWidth: 0,
      },
      slotPlaceholder: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        textAlign: 'center',
      },
    };

    return next;
  }, [theme, logoSize]);

  const logoUri =
    team?.logo ||
    (team?.name
      ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(team.name)}`
      : undefined);

  return (
    <TouchableRipple
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={filled ? (team?.name ?? placeholder) : placeholder}
      accessibilityState={{ disabled }}
      testID={`duelsTeams.teamSlot.${side}`}
      style={[styles.slot, filled && styles.slotFilled]}
    >
      <View style={styles.slotContent}>
        {filled && team ? (
          <Animated.View
            key={`${side}-${team.id}`}
            entering={FadeIn.duration(2000)}
            exiting={FadeOut.duration(1000)}
            style={styles.slotContent}
          >
            <Image source={logoUri} style={styles.logo} contentFit="contain" />
          </Animated.View>
        ) : (
          <AppText style={styles.slotPlaceholder}>{placeholder}</AppText>
        )}
      </View>
    </TouchableRipple>
  );
}

function getEmptyDescription(variant: 'leagues' | 'teams' | 'filtered'): string {
  switch (variant) {
    case 'leagues':
      return hd('compare.empty.leagues.hint', 'Nessuna lega disponibile. Riprova piu tardi.') || '';
    case 'teams':
      return hd('compare.empty.teams.hint', 'Nessuna squadra trovata per questa lega.') || '';
    case 'filtered':
      return hd('compare.empty.filtered.hint', 'Nessun risultato corrisponde al filtro.') || '';
    default:
      return '';
  }
}

function getSafeErrorMessage(error: unknown, fallback: string | null): string {
  if (typeof error === 'string' && error.trim().length > 0) return error;
  if (fallback && fallback.trim().length > 0) return fallback;
  return hd('compare.error', 'Si e verificato un errore durante il caricamento dei dati');
}
