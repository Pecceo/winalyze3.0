import { ArrowLeft, Home } from 'lucide-react-native';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { Button, TouchableRipple } from 'react-native-paper';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Image } from '@/shared/components/SafeImage';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { t } from '@/src/core/i18n';
import { logger } from '@/src/core/logger/logger';
import { Text as AppText, useAppTheme } from '@/src/core/theme';

import { LeagueGrid, TeamGrid } from '../components/DuelsWizard';
import { LoadingState } from '../components/LoadingState';
import { DUELS_SCOPE } from '../constants/scope';
import { STEP, useCompareFlow } from '../hooks/useCompareFlow';
import { useLeaguesList } from '../hooks/useLeaguesList';
import { useTeamsByLeague } from '../hooks/useTeamsByLeague';
import { hd } from '../i18n/register';
import type { League, Team } from '../services/schemas';

import type { DuelsTeamsStyles } from './DuelsTeamsScreen.styles';

type Flow = ReturnType<typeof useCompareFlow>;
type LeaguesQuery = ReturnType<typeof useLeaguesList>;
type TeamsQuery = ReturnType<typeof useTeamsByLeague>;
type Side = 'home' | 'away';

type ScreenContentProps = {
  errorMessage: string | null;
  flow: Flow;
  isLeaguesStep: boolean;
  leaguesQ: LeaguesQuery;
  loading: boolean;
  onBack: () => void;
  onGoHome: () => void;
  onProceed: () => Promise<void>;
  styles: DuelsTeamsStyles;
  teamsQ: TeamsQuery;
};

export function DuelsTeamsScreenContent({
  errorMessage,
  flow,
  isLeaguesStep,
  leaguesQ,
  loading,
  onBack,
  onGoHome,
  onProceed,
  styles,
  teamsQ,
}: ScreenContentProps) {
  const theme = useAppTheme();
  const activeStep = flow.currentStep === STEP.Summary ? STEP.AwayTeam : flow.currentStep;
  const currentCount = getCurrentCount({ flow, isLeaguesStep, teams: teamsQ.data ?? [], leaguesQ });

  return (
    <>
      <View style={styles.topControls} pointerEvents="box-none">
        <TopControl
          accessibilityHint={
            flow.currentStep === STEP.HomeLeague ? 'Chiude il wizard' : 'Torna allo step precedente'
          }
          accessibilityLabel={hd('compare.back', 'Torna Indietro')}
          icon={<ArrowLeft size={32} color={theme.colors.textPrimary} />}
          onPress={onBack}
          style={styles.backButton}
          testID="duelsTeams.back"
        />
        <TopControl
          accessibilityLabel={hd('compare.home', 'Torna alla home')}
          icon={<Home size={32} color={theme.colors.textPrimary} />}
          onPress={onGoHome}
          style={styles.homeButton}
          testID="duelsTeams.home"
        />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="duelsTeams.scroll"
      >
        <DuelsHeader flow={flow} styles={styles} />
        <DuelsProgress activeStep={activeStep} flow={flow} styles={styles} />
        <DuelsSummaryActions flow={flow} onProceed={onProceed} styles={styles} />
        <DuelsStepTitle currentCount={currentCount} flow={flow} styles={styles} />
        <QueryState
          isLoading={loading}
          error={errorMessage ?? null}
          isEmpty={false}
          renderLoading={() => (
            <LoadingState
              message={hd('wizard.loading.generic', 'Caricamento...')}
              variant="grid"
              items={isTeamStep(flow.currentStep) ? 10 : 6}
            />
          )}
          renderError={(error) => (
            <AppErrorState
              title={t('common.errorTitle')}
              subtitle={getSafeErrorMessage(error, errorMessage)}
              onRetry={() => retryCurrentStep(flow, leaguesQ, teamsQ)}
              retryLabel={t('common.retry')}
              debugMessage={typeof error === 'string' ? error : undefined}
            />
          )}
        >
          <DuelsStepBody flow={flow} leaguesQ={leaguesQ} styles={styles} teamsQ={teamsQ} />
        </QueryState>
      </ScrollView>
    </>
  );
}

function TopControl({
  accessibilityHint,
  accessibilityLabel,
  icon,
  onPress,
  style,
  testID,
}: {
  accessibilityHint?: string;
  accessibilityLabel: string;
  icon: React.ReactNode;
  onPress: () => void;
  style: DuelsTeamsStyles['backButton'];
  testID: string;
}) {
  return (
    <TouchableRipple
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={style}
    >
      {icon}
    </TouchableRipple>
  );
}

function DuelsHeader({ flow, styles }: { flow: Flow; styles: DuelsTeamsStyles }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <TeamHeaderSlot
          side="home"
          team={flow.homeTeam}
          league={flow.homeLeague}
          placeholder={hd('wizard.header.home', 'Squadra\ncasa')}
          onPress={() => flow.goTo(STEP.HomeTeam)}
          disabled={!flow.homeTeam}
          styles={styles}
        />
        <View style={styles.vsBadge}>
          <AppText style={styles.vs}>{t('common.vs')}</AppText>
        </View>
        <TeamHeaderSlot
          side="away"
          team={flow.awayTeam}
          league={flow.awayLeague}
          placeholder={hd('wizard.header.away', 'Squadra\ntrasferta')}
          onPress={() => flow.goTo(STEP.AwayTeam)}
          disabled={!flow.awayTeam}
          styles={styles}
        />
      </View>
    </View>
  );
}

function DuelsProgress({
  activeStep,
  flow,
  styles,
}: {
  activeStep: number;
  flow: Flow;
  styles: DuelsTeamsStyles;
}) {
  const steps = [STEP.HomeLeague, STEP.HomeTeam, STEP.AwayLeague, STEP.AwayTeam];
  return (
    <View style={styles.stepsRow} accessibilityRole="list" accessibilityLabel="Step duello">
      {steps.map((step) => {
        const canNavigate = step <= activeStep;
        return (
          <TouchableRipple
            disabled={!canNavigate}
            key={step}
            testID={`duelsTeams.step.${step}`}
            onPress={() => canNavigate && flow.goTo(step)}
            style={[
              styles.stepDot,
              step === activeStep
                ? styles.stepDotActive
                : step < activeStep
                  ? styles.stepDotDone
                  : styles.stepDotIdle,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Step ${step}`}
          >
            <View style={styles.stepDotFill} />
          </TouchableRipple>
        );
      })}
    </View>
  );
}

function DuelsSummaryActions({
  flow,
  onProceed,
  styles,
}: {
  flow: Flow;
  onProceed: () => Promise<void>;
  styles: DuelsTeamsStyles;
}) {
  const theme = useAppTheme();
  if (flow.currentStep !== STEP.Summary || !flow.isComplete) return null;

  return (
    <>
      <Button
        mode="contained"
        buttonColor={theme.colors.accent}
        textColor={theme.colors.accentContrast}
        style={styles.proceedButton}
        contentStyle={styles.proceedContent}
        labelStyle={styles.proceedLabel}
        onPress={onProceed}
        accessibilityRole="button"
        accessibilityLabel={hd('wizard.cta.proceed', 'Procedi')}
        testID="duelsTeams.proceed"
      >
        {hd('wizard.cta.proceed', 'Procedi')}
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
          {hd('wizard.cta.swap', 'Inverti')}
        </Button>
        <Button
          mode="outlined"
          onPress={flow.resetAll}
          style={styles.actionButton}
          contentStyle={styles.actionContent}
          labelStyle={styles.actionLabel}
          testID="duelsTeams.reset"
        >
          {hd('wizard.cta.reset', 'Ricomincia')}
        </Button>
      </View>
    </>
  );
}

function DuelsStepTitle({
  currentCount,
  flow,
  styles,
}: {
  currentCount: number;
  flow: Flow;
  styles: DuelsTeamsStyles;
}) {
  if (flow.currentStep === STEP.Summary) return null;

  return (
    <View style={styles.titleRow}>
      <AppText variant="sectionTitle">{getTitle(flow.currentStep)}</AppText>
      {currentCount > 0 ? (
        <View style={styles.titleCountChip}>
          <AppText style={styles.titleCountText}>{String(currentCount)}</AppText>
        </View>
      ) : null}
    </View>
  );
}

function DuelsStepBody({
  flow,
  leaguesQ,
  styles,
  teamsQ,
}: {
  flow: Flow;
  leaguesQ: LeaguesQuery;
  styles: DuelsTeamsStyles;
  teamsQ: TeamsQuery;
}) {
  if (flow.currentStep === STEP.Summary) return null;

  return (
    <View style={styles.glassPanel}>
      <View style={styles.glassContent}>
        {isLeagueStep(flow.currentStep) ? (
          <LeagueStep flow={flow} leaguesQ={leaguesQ} side={getSide(flow.currentStep)} />
        ) : (
          <TeamStep flow={flow} side={getSide(flow.currentStep)} teamsQ={teamsQ} />
        )}
      </View>
    </View>
  );
}

function LeagueStep({ flow, leaguesQ, side }: { flow: Flow; leaguesQ: LeaguesQuery; side: Side }) {
  const selectedId = side === 'home' ? flow.homeLeague?.id : flow.awayLeague?.id;
  const data = leaguesQ.data ?? [];
  if (data.length === 0) {
    return (
      <AppEmptyState
        title={hd('wizard.empty.leagues', 'Nessuna lega trovata')}
        subtitle={getEmptyDescription('leagues')}
        actionLabel={t('common.retry')}
        onAction={leaguesQ.refresh}
      />
    );
  }

  return (
    <LeagueGrid
      leagues={data}
      selectedId={selectedId}
      onSelect={(league) => selectLeague(flow, league, side)}
    />
  );
}

function TeamStep({ flow, side, teamsQ }: { flow: Flow; side: Side; teamsQ: TeamsQuery }) {
  const selectedId = side === 'home' ? flow.homeTeam?.id : flow.awayTeam?.id;
  const data = filterTeamsForSide(teamsQ.data ?? [], flow.homeTeam, side);
  if (data.length === 0) {
    return (
      <AppEmptyState
        title={hd('wizard.empty.teams', 'Nessuna squadra trovata')}
        subtitle={getEmptyDescription('teams')}
        actionLabel={t('common.retry')}
        onAction={teamsQ.refresh}
      />
    );
  }

  return (
    <TeamGrid
      teams={data}
      selectedId={selectedId}
      onSelect={(team) => selectTeam(flow, team, side)}
    />
  );
}

function TeamHeaderSlot({
  team,
  league,
  side,
  placeholder,
  onPress,
  disabled,
  styles,
}: {
  team: Team | null;
  league: League | null;
  side: Side;
  placeholder: string;
  onPress: () => void;
  disabled?: boolean;
  styles: DuelsTeamsStyles;
}) {
  const filled = !!team && !!league;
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

function getCurrentCount({
  flow,
  isLeaguesStep,
  leaguesQ,
  teams,
}: {
  flow: Flow;
  isLeaguesStep: boolean;
  leaguesQ: LeaguesQuery;
  teams: Team[];
}): number {
  if (isLeaguesStep) return leaguesQ.data?.length ?? 0;
  return filterTeamsForSide(teams, flow.homeTeam, getSide(flow.currentStep)).length;
}

function getSide(step: number): Side {
  return step === STEP.HomeLeague || step === STEP.HomeTeam ? 'home' : 'away';
}

function isLeagueStep(step: number): boolean {
  return step === STEP.HomeLeague || step === STEP.AwayLeague;
}

function isTeamStep(step: number): boolean {
  return step === STEP.HomeTeam || step === STEP.AwayTeam;
}

function filterTeamsForSide(teams: Team[], homeTeam: Team | null, side: Side): Team[] {
  return side === 'away' && homeTeam ? teams.filter((team) => team.id !== homeTeam.id) : teams;
}

function selectLeague(flow: Flow, league: League, side: Side) {
  const step = side === 'home' ? STEP.HomeLeague : STEP.AwayLeague;
  logger.info(DUELS_SCOPE, 'league:selected', { step, leagueId: league.id, side });
  if (side === 'home') flow.selectHomeLeague(league);
  else flow.selectAwayLeague(league);
}

function selectTeam(flow: Flow, team: Team, side: Side) {
  const step = side === 'home' ? STEP.HomeTeam : STEP.AwayTeam;
  logger.info(DUELS_SCOPE, 'team:selected', { step, teamId: team.id, side });
  if (side === 'home') flow.selectHomeTeam(team);
  else flow.selectAwayTeam(team);
}

function retryCurrentStep(flow: Flow, leaguesQ: LeaguesQuery, teamsQ: TeamsQuery) {
  logger.warn(DUELS_SCOPE, 'fetch:retry', { step: flow.currentStep });
  if (isLeagueStep(flow.currentStep)) leaguesQ.refresh();
  else if (isTeamStep(flow.currentStep)) teamsQ.refresh();
}

function getTitle(step: number): string {
  if (step === STEP.HomeLeague) return hd('wizard.step1', 'Seleziona lega');
  if (step === STEP.HomeTeam) return hd('wizard.step2', 'Seleziona squadra');
  if (step === STEP.AwayLeague) return hd('wizard.step3', 'Seleziona lega avversaria');
  if (step === STEP.AwayTeam) return hd('wizard.step4', 'Seleziona squadra avversaria');
  return '';
}

function getEmptyDescription(variant: 'leagues' | 'teams'): string {
  if (variant === 'leagues') {
    return hd('compare.empty.leagues.hint', 'Nessuna lega disponibile. Riprova piu tardi.') || '';
  }
  return hd('compare.empty.teams.hint', 'Nessuna squadra trovata per questa lega.') || '';
}

function getSafeErrorMessage(error: unknown, fallback: string | null): string {
  if (typeof error === 'string' && error.trim().length > 0) return error;
  if (fallback && fallback.trim().length > 0) return fallback;
  return hd('compare.error', 'Si e verificato un errore durante il caricamento dei dati');
}
