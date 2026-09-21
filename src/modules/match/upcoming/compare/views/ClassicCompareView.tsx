import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { Text, useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import {
  DEFAULT_MAX_GOALS_BUCKET,
  DIXON_COLES_RHO,
  buildPoissonMatrix,
  computeGoalModel,
  toPercent,
  type ClassicMarketOutcome,
  type TeamSide,
} from '@/modules/match/upcoming/classic';
import { Image } from '@/shared/components/SafeImage';
import type {
  ClassicMatchLinePreset,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { mc } from '../i18n/register';
import { DEFAULT_FIRST_HALF_SHARE } from '../services/halfTimeCalibration';
import {
  useCompareClassicModelQuery,
  useCompareHalfTimeCalibrationQuery,
  useCompareStatsQuery,
} from '../services/queries';
import { sanitizeTeamStats } from '../types/teamStats';
import { hasClassicFallbackCoverage, hasServerLambdas } from '../utils/classicDataAvailability';

import { resolveComboRingColor, resolveOutcomeRingColor } from './classic/colors';
import {
  buildComboChanceOutcomeDefinitions,
  buildComboOutcomeDefinitions,
  computeComboProbability,
} from './classic/comboEngine';
import { ClassicMarketControls } from './classic/components/ClassicMarketControls';
import { ClassicMarketStories } from './classic/components/ClassicMarketStories';
import { ClassicRingsSection } from './classic/components/ClassicRingsSection';
import {
  COMBO_CHANCE_OPTIONS,
  COMBO_OPTIONS,
  FILTER_MODE_FIXED,
  MARKET_OPTIONS,
  MATCH_LINES_FIRST_HALF,
  MATCH_LINES_FULL,
  TEAM_LINES_FIRST_HALF,
  TEAM_LINES_FULL,
} from './classic/constants';
import {
  buildBttsProbabilities,
  buildDoubleChanceFirstHalfOutcomes,
  buildMultigolMatchProbabilities,
  buildOneXTwoFirstHalfOutcomes,
  buildPrimaryMarketOutcomes,
  buildUoTeamProbabilities,
} from './classic/marketOutcomes';
import { createClassicCompareStyles } from './classic/styles';
import type {
  ComboChanceMarketKey,
  ComboMarketKey,
  ClassicCompareViewProps,
  UoPeriod,
} from './classic/types';

function normalizeLogo(logo: string) {
  const trimmed = String(logo ?? '').trim();
  return trimmed.length > 0 ? trimmed : null;
}

export type { ClassicCompareViewProps } from './classic/types';

export function ClassicCompareView(props: ClassicCompareViewProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => createClassicCompareStyles(theme), [theme]);
  const [selectedMarketIndex, setSelectedMarketIndex] = useState(0);
  const [matchLine, setMatchLine] = useState<ClassicMatchLinePreset>(2.5);
  const [teamLine, setTeamLine] = useState<ClassicTeamLinePreset>(1.5);
  const [multigolLine, setMultigolLine] = useState<ClassicMultigolPreset>('1-3');
  const [comboKey, setComboKey] = useState<ComboMarketKey>(COMBO_OPTIONS[0]?.key ?? 'c01_1x2_uo');
  const [comboChanceKey, setComboChanceKey] = useState<ComboChanceMarketKey>(
    COMBO_CHANCE_OPTIONS[0]?.key ?? 'cc_goal_or_over',
  );
  const [comboSegnaSide, setComboSegnaSide] = useState<TeamSide>('home');
  const [uoPeriod, setUoPeriod] = useState<UoPeriod>('full');
  const [isComboMenuOpen, setIsComboMenuOpen] = useState(false);

  const selectedMarketOption = MARKET_OPTIONS[selectedMarketIndex] ?? MARKET_OPTIONS[0]!;
  const selectedMarket = selectedMarketOption.key;
  const selectedComboOption = COMBO_OPTIONS.find((option) => option.key === comboKey);
  const comboOption = selectedComboOption ?? COMBO_OPTIONS[0]!;
  const selectedComboChanceOption = COMBO_CHANCE_OPTIONS.find(
    (option) => option.key === comboChanceKey,
  );
  const comboChanceOption = selectedComboChanceOption ?? COMBO_CHANCE_OPTIONS[0]!;
  const isComboMarket = selectedMarket === 'combo_base' || selectedMarket === 'combo_chance';
  const comboMenuOptions = selectedMarket === 'combo_chance' ? COMBO_CHANCE_OPTIONS : COMBO_OPTIONS;
  const selectedComboMenuLabel =
    selectedMarket === 'combo_chance'
      ? (selectedComboChanceOption?.label ?? 'Combo Chance')
      : (selectedComboOption?.label ?? 'Combo');
  const comboUoLines =
    comboOption.requiresUoLine === '1t' || comboOption.requiresUoLine === '2t'
      ? MATCH_LINES_FIRST_HALF
      : MATCH_LINES_FULL;

  const statsQuery = useCompareStatsQuery({
    ...props,
    filterMode: FILTER_MODE_FIXED,
    enabled: true,
  });
  const calibrationQuery = useCompareHalfTimeCalibrationQuery({
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
    enabled: true,
  });
  // Input extra del modello gol (venue split + lambda server). Non-bloccante.
  const classicModelQuery = useCompareClassicModelQuery({
    homeTeamId: props.homeTeamId,
    awayTeamId: props.awayTeamId,
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
    fixtureId: props.fixtureId ?? null,
    enabled: true,
  });
  const classicInputs = classicModelQuery.data ?? null;
  const calibrationWarnedRef = useRef(false);

  const homeStats = useMemo(() => sanitizeTeamStats(statsQuery.data?.homeStats), [statsQuery.data]);
  const awayStats = useMemo(() => sanitizeTeamStats(statsQuery.data?.awayStats), [statsQuery.data]);

  const hasFallbackCoverage = hasClassicFallbackCoverage(homeStats, awayStats);
  const hasServerCoverage = hasServerLambdas(classicInputs?.serverLambdas);
  const hasStats = hasFallbackCoverage || hasServerCoverage;

  const model = useMemo(() => {
    if (!hasFallbackCoverage && !hasServerCoverage) return null;

    const modelOutput = computeGoalModel({
      // Quando il server è coperto, computeGoalModel esce prima del fallback.
      // Nel fallback questi quattro input sono già garantiti dal gate coverage.
      homeGoalsFor: homeStats?.avg_goals_for ?? Number.NaN,
      homeGoalsAgainst: homeStats?.avg_goals_against ?? Number.NaN,
      awayGoalsFor: awayStats?.avg_goals_for ?? Number.NaN,
      awayGoalsAgainst: awayStats?.avg_goals_against ?? Number.NaN,

      // Extra signal (già presente nel DB e già fetchato in getCompareStats)
      homeShotsOnTargetFor: homeStats?.avg_shots_on_target_for ?? undefined,
      homeShotsOnTargetAgainst: homeStats?.avg_shots_on_target_against ?? undefined,
      awayShotsOnTargetFor: awayStats?.avg_shots_on_target_for ?? undefined,
      awayShotsOnTargetAgainst: awayStats?.avg_shots_on_target_against ?? undefined,

      homeShotsFor: homeStats?.avg_shots_for ?? undefined,
      homeShotsAgainst: homeStats?.avg_shots_against ?? undefined,
      awayShotsFor: awayStats?.avg_shots_for ?? undefined,
      awayShotsAgainst: awayStats?.avg_shots_against ?? undefined,

      matchesPlayedHome: homeStats?.matches_played ?? undefined,
      matchesPlayedAway: awayStats?.matches_played ?? undefined,

      // Vantaggio-campo (venue split) — non-bloccante, null se non disponibile.
      homeVenueGoalsFor: classicInputs?.homeVenue?.goalsFor ?? null,
      homeVenueGoalsAgainst: classicInputs?.homeVenue?.goalsAgainst ?? null,
      homeVenueMatches: classicInputs?.homeVenue?.matchesPlayed ?? null,
      awayVenueGoalsFor: classicInputs?.awayVenue?.goalsFor ?? null,
      awayVenueGoalsAgainst: classicInputs?.awayVenue?.goalsAgainst ?? null,
      awayVenueMatches: classicInputs?.awayVenue?.matchesPlayed ?? null,

      // Server-first: lambda calibrati di prediction_ai, se la fixture è coperta.
      serverLambdaHome: classicInputs?.serverLambdas?.lambdaHome ?? null,
      serverLambdaAway: classicInputs?.serverLambdas?.lambdaAway ?? null,
    });

    const matrix = buildPoissonMatrix(
      modelOutput.lambdaHome,
      modelOutput.lambdaAway,
      DEFAULT_MAX_GOALS_BUCKET,
      DIXON_COLES_RHO,
    ).matrix;
    return { ...modelOutput, matrix };
  }, [awayStats, classicInputs, hasFallbackCoverage, hasServerCoverage, homeStats]);

  useEffect(() => {
    if (!calibrationQuery.error || calibrationWarnedRef.current) return;
    calibrationWarnedRef.current = true;
    logger.warn('Match.PreMatch.Compare.Classic.HalfTimeCalibration.Fallback', {
      homeTeamId: props.homeTeamId,
      awayTeamId: props.awayTeamId,
      leagueId: props.leagueId,
      seasonId: props.seasonId ?? null,
      message: calibrationQuery.error.message,
    });
  }, [calibrationQuery.error, props.awayTeamId, props.homeTeamId, props.leagueId, props.seasonId]);

  const homeFirstHalfShare = calibrationQuery.data?.homeShare ?? DEFAULT_FIRST_HALF_SHARE;
  const awayFirstHalfShare = calibrationQuery.data?.awayShare ?? DEFAULT_FIRST_HALF_SHARE;

  const firstHalfMatrix = useMemo(() => {
    if (!model) return null;
    return buildPoissonMatrix(
      model.lambdaHome * homeFirstHalfShare,
      model.lambdaAway * awayFirstHalfShare,
      DEFAULT_MAX_GOALS_BUCKET,
      DIXON_COLES_RHO,
    ).matrix;
  }, [awayFirstHalfShare, homeFirstHalfShare, model]);

  const secondHalfMatrix = useMemo(() => {
    if (!model) return null;
    const lambdaHome2T = Math.max(model.lambdaHome * (1 - homeFirstHalfShare), 0);
    const lambdaAway2T = Math.max(model.lambdaAway * (1 - awayFirstHalfShare), 0);
    return buildPoissonMatrix(lambdaHome2T, lambdaAway2T, DEFAULT_MAX_GOALS_BUCKET, DIXON_COLES_RHO)
      .matrix;
  }, [awayFirstHalfShare, homeFirstHalfShare, model]);

  const activeUoMatrix = uoPeriod === 'first_half' ? firstHalfMatrix : (model?.matrix ?? null);
  const activeMatchLines = uoPeriod === 'first_half' ? MATCH_LINES_FIRST_HALF : MATCH_LINES_FULL;
  const activeTeamLines = uoPeriod === 'first_half' ? TEAM_LINES_FIRST_HALF : TEAM_LINES_FULL;

  useEffect(() => {
    if (!activeTeamLines.includes(teamLine)) {
      setTeamLine(activeTeamLines[activeTeamLines.length - 1] ?? 1.5);
    }
  }, [activeTeamLines, teamLine]);

  useEffect(() => {
    if (isComboMarket && !comboUoLines.includes(matchLine)) {
      setMatchLine(comboUoLines[comboUoLines.length - 1] ?? 2.5);
      return;
    }
    if (!activeMatchLines.includes(matchLine)) {
      setMatchLine(activeMatchLines[activeMatchLines.length - 1] ?? 2.5);
    }
  }, [activeMatchLines, comboUoLines, isComboMarket, matchLine]);

  const comboOutcomes = useMemo<ClassicMarketOutcome[]>(() => {
    if (!firstHalfMatrix || !secondHalfMatrix || selectedMarket !== 'combo_base') return [];

    const defs = buildComboOutcomeDefinitions({
      comboKey,
      comboLine: matchLine,
      comboTeamLine: teamLine,
      multigolLine,
      segnaSide: comboSegnaSide,
      homeLabel: props.homeTeam.name,
      awayLabel: props.awayTeam.name,
    });

    return defs.map((def) => ({
      id: def.id,
      label: def.label,
      probability: computeComboProbability(firstHalfMatrix, secondHalfMatrix, def.predicate),
      selection: { market: 'one_x_two', pick: 'home' },
    }));
  }, [
    comboKey,
    comboSegnaSide,
    firstHalfMatrix,
    secondHalfMatrix,
    matchLine,
    multigolLine,
    props.awayTeam.name,
    props.homeTeam.name,
    selectedMarket,
    teamLine,
  ]);

  const comboChanceOutcomes = useMemo<ClassicMarketOutcome[]>(() => {
    if (!firstHalfMatrix || !secondHalfMatrix || selectedMarket !== 'combo_chance') return [];

    const defs = buildComboChanceOutcomeDefinitions({
      comboChanceKey,
      comboLine: matchLine,
    });

    return defs.map((def) => ({
      id: def.id,
      label: def.label,
      probability: computeComboProbability(firstHalfMatrix, secondHalfMatrix, def.predicate),
      selection: { market: 'one_x_two', pick: 'home' },
    }));
  }, [comboChanceKey, firstHalfMatrix, secondHalfMatrix, matchLine, selectedMarket]);

  const outcomes = useMemo<ClassicMarketOutcome[]>(() => {
    if (!model) return [];

    return buildPrimaryMarketOutcomes({
      selectedMarket,
      modelMatrix: model.matrix,
      activeUoMatrix,
      matchLine,
      multigolLine,
      homeTeamName: props.homeTeam.name,
      awayTeamName: props.awayTeam.name,
    });
  }, [
    activeUoMatrix,
    matchLine,
    model,
    multigolLine,
    props.awayTeam.name,
    props.homeTeam.name,
    selectedMarket,
  ]);

  const oneXTwoFirstHalfOutcomes = useMemo(
    () => buildOneXTwoFirstHalfOutcomes({ selectedMarket, firstHalfMatrix }),
    [firstHalfMatrix, selectedMarket],
  );

  const doubleChanceFirstHalfOutcomes = useMemo(
    () => buildDoubleChanceFirstHalfOutcomes({ selectedMarket, firstHalfMatrix }),
    [firstHalfMatrix, selectedMarket],
  );

  const bttsProbabilities = useMemo(() => {
    if (!model) return null;
    return buildBttsProbabilities({ selectedMarket, modelMatrix: model.matrix });
  }, [model, selectedMarket]);

  const multigolMatchProbabilities = useMemo(() => {
    if (!model) return null;
    return buildMultigolMatchProbabilities({
      selectedMarket,
      modelMatrix: model.matrix,
      multigolLine,
    });
  }, [model, multigolLine, selectedMarket]);

  const uoTeamProbabilities = useMemo(() => {
    if (!model) return null;
    return buildUoTeamProbabilities({
      selectedMarket,
      activeUoMatrix,
      teamLine,
    });
  }, [activeUoMatrix, model, selectedMarket, teamLine]);

  const outcomeValues = useMemo<Record<string, number>>(
    () =>
      outcomes.reduce<Record<string, number>>((acc, outcome) => {
        acc[outcome.id] = toPercent(outcome.probability);
        return acc;
      }, {}),
    [outcomes],
  );

  const handleResolveOutcomeRingColor = (outcomeId: string) =>
    resolveOutcomeRingColor({
      outcomeId,
      selectedMarket,
      matchLine,
      outcomeValues,
      theme,
    });

  const handleResolveComboRingColor = (label: string, index: number) =>
    resolveComboRingColor({
      selectedMarket,
      label,
      index,
      theme,
    });

  const ringOutcomes =
    selectedMarket === 'combo_base'
      ? comboOutcomes
      : selectedMarket === 'combo_chance'
        ? comboChanceOutcomes
        : outcomes;
  const perfMetrics = useMemo(
    () => ({
      awayMatchesPlayed: statsQuery.data?.awayStats?.matches_played ?? null,
      hasHalfTimeCalibration: Boolean(calibrationQuery.data),
      homeMatchesPlayed: statsQuery.data?.homeStats?.matches_played ?? null,
      marketFamily: 'classic',
      marketsCount: MARKET_OPTIONS.length,
      modelReady: Boolean(model),
      outcomesCount: ringOutcomes.length,
      selectedMarket,
    }),
    [
      calibrationQuery.data,
      model,
      ringOutcomes.length,
      selectedMarket,
      statsQuery.data?.awayStats?.matches_played,
      statsQuery.data?.homeStats?.matches_played,
    ],
  );
  const perfStatus: MatchPerfStatus = statsQuery.error
    ? 'error'
    : !hasStats || !model
      ? 'empty'
      : 'success';
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Compare.Perf.Open',
    loading: statsQuery.isLoading || statsQuery.isFetching,
    metrics: perfMetrics,
    resetKey: `${props.homeTeamId}:${props.awayTeamId}:${props.leagueId}:${props.seasonId ?? 'season:unknown'}:classic`,
    scope: 'match.upcoming.compare',
    status: perfStatus,
  });

  const handlePrevMarket = () => {
    setIsComboMenuOpen(false);
    setSelectedMarketIndex((prev) => (prev - 1 + MARKET_OPTIONS.length) % MARKET_OPTIONS.length);
  };

  const handleNextMarket = () => {
    setIsComboMenuOpen(false);
    setSelectedMarketIndex((prev) => (prev + 1) % MARKET_OPTIONS.length);
  };

  const renderTeamLogo = (logo: string, teamName: string) => {
    const normalized = normalizeLogo(logo);
    if (normalized) {
      return <Image source={{ uri: normalized }} style={styles.teamLogo} contentFit="contain" />;
    }

    return (
      <View style={styles.teamLogoFallback}>
        <Text style={styles.teamLogoFallbackText}>{teamName.slice(0, 1).toUpperCase()}</Text>
      </View>
    );
  };

  return (
    <QueryState
      isLoading={statsQuery.isLoading || statsQuery.isFetching}
      error={statsQuery.error ?? null}
      isEmpty={!hasStats || !model}
      renderLoading={() => <LoadingState label={mc('loading', 'Caricamento confronto...')} />}
      renderError={(error) => (
        <AppErrorState
          title={
            error instanceof Error
              ? error.message
              : mc(
                  'error.generic',
                  'Si è verificato un errore durante il caricamento delle statistiche',
                )
          }
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={mc('classic.empty.title', 'Mercati classici non disponibili')}
          subtitle={mc(
            'classic.empty.subtitle',
            'Statistiche goal insufficienti per generare il modello classico.',
          )}
          actionLabel={t('common.retry', 'Riprova')}
          onAction={() => statsQuery.refetch()}
        />
      )}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ClassicMarketStories
          styles={styles}
          theme={theme}
          marketOptions={MARKET_OPTIONS}
          selectedMarketIndex={selectedMarketIndex}
          selectedMarketTitle={selectedMarketOption.title}
          onSelectMarket={setSelectedMarketIndex}
          onPrevMarket={handlePrevMarket}
          onNextMarket={handleNextMarket}
        />

        <ClassicMarketControls
          styles={styles}
          theme={theme}
          selectedMarket={selectedMarket}
          isComboMarket={isComboMarket}
          uoPeriod={uoPeriod}
          setUoPeriod={setUoPeriod}
          activeMatchLines={activeMatchLines}
          activeTeamLines={activeTeamLines}
          matchLine={matchLine}
          setMatchLine={setMatchLine}
          teamLine={teamLine}
          setTeamLine={setTeamLine}
          multigolLine={multigolLine}
          setMultigolLine={setMultigolLine}
          isComboMenuOpen={isComboMenuOpen}
          setIsComboMenuOpen={setIsComboMenuOpen}
          comboMenuOptions={comboMenuOptions}
          selectedComboMenuLabel={selectedComboMenuLabel}
          comboKey={comboKey}
          setComboKey={setComboKey}
          comboChanceKey={comboChanceKey}
          setComboChanceKey={setComboChanceKey}
          comboOption={comboOption}
          comboChanceOption={comboChanceOption}
          comboUoLines={comboUoLines}
          comboSegnaSide={comboSegnaSide}
          setComboSegnaSide={setComboSegnaSide}
          homeTeamName={props.homeTeam.name}
          awayTeamName={props.awayTeam.name}
        />

        <ClassicRingsSection
          styles={styles}
          theme={theme}
          selectedMarket={selectedMarket}
          ringOutcomes={ringOutcomes}
          oneXTwoFirstHalfOutcomes={oneXTwoFirstHalfOutcomes}
          doubleChanceFirstHalfOutcomes={doubleChanceFirstHalfOutcomes}
          bttsProbabilities={bttsProbabilities}
          multigolMatchProbabilities={multigolMatchProbabilities}
          uoTeamProbabilities={uoTeamProbabilities}
          teamLine={teamLine}
          multigolLine={multigolLine}
          homeTeam={props.homeTeam}
          awayTeam={props.awayTeam}
          renderTeamLogo={renderTeamLogo}
          resolveOutcomeRingColor={handleResolveOutcomeRingColor}
          resolveComboRingColor={handleResolveComboRingColor}
        />
      </ScrollView>
    </QueryState>
  );
}
