import React, { useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import {
  type MatchPerfStatus,
  useMatchPerfOpen,
} from '@/modules/match/performance/useMatchPerfOpen';
import { Image } from '@/shared/components/SafeImage';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { mc } from '../i18n/register';

import { resolveComboRingColor, resolveOutcomeRingColor } from './classic/colors';
import { ClassicMarketControls } from './classic/components/ClassicMarketControls';
import { ClassicMarketStories } from './classic/components/ClassicMarketStories';
import { ClassicRingsSection } from './classic/components/ClassicRingsSection';
import { COMBO_CHANCE_OPTIONS, COMBO_OPTIONS, MARKET_OPTIONS } from './classic/constants';
import { useClassicCompareData } from './classic/hooks/useClassicCompareData';
import { useClassicMarketOutcomes } from './classic/hooks/useClassicMarketOutcomes';
import { useClassicMarketSelection } from './classic/hooks/useClassicMarketSelection';
import { createClassicCompareStyles } from './classic/styles';
import type { ClassicCompareViewProps } from './classic/types';

export type { ClassicCompareViewProps } from './classic/types';

type ClassicCompareStyles = ReturnType<typeof createClassicCompareStyles>;

function resolveClassicStatus(
  error: unknown,
  hasStats: boolean,
  hasModel: boolean,
): MatchPerfStatus {
  if (error) return 'error';
  if (!hasStats || !hasModel) return 'empty';
  return 'success';
}

function resolveRingOutcomes<T>(
  selectedMarket: string,
  outcomes: T[],
  comboOutcomes: T[],
  comboChanceOutcomes: T[],
): T[] {
  if (selectedMarket === 'combo_base') return comboOutcomes;
  if (selectedMarket === 'combo_chance') return comboChanceOutcomes;
  return outcomes;
}

function ClassicTeamLogo({
  name,
  styles,
  uri,
}: {
  name: string;
  styles: ClassicCompareStyles;
  uri: string;
}): React.JSX.Element {
  const normalized = String(uri ?? '').trim();
  if (normalized) {
    return <Image source={{ uri: normalized }} style={styles.teamLogo} contentFit="contain" />;
  }
  return (
    <View style={styles.teamLogoFallback}>
      <Text style={styles.teamLogoFallbackText}>{name.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

export function ClassicCompareView(props: ClassicCompareViewProps) {
  const matchScroll = useMatchTabScroll('compare-classic');
  const theme = useAppTheme();
  const styles = useMemo(() => createClassicCompareStyles(theme), [theme]);
  const selection = useClassicMarketSelection();
  const { calibrationQuery, firstHalfMatrix, hasStats, model, secondHalfMatrix, statsQuery } =
    useClassicCompareData(props);
  const activeUoMatrix =
    selection.uoPeriod === 'first_half' ? firstHalfMatrix : (model?.matrix ?? null);
  const outcomes = useClassicMarketOutcomes({
    activeUoMatrix,
    awayTeamName: props.awayTeam.name,
    comboChanceKey: selection.comboChanceKey,
    comboKey: selection.comboKey,
    comboSegnaSide: selection.comboSegnaSide,
    firstHalfMatrix,
    homeTeamName: props.homeTeam.name,
    matchLine: selection.matchLine,
    model,
    multigolLine: selection.multigolLine,
    secondHalfMatrix,
    selectedMarket: selection.selectedMarket,
    teamLine: selection.teamLine,
  });
  const ringOutcomes = resolveRingOutcomes(
    selection.selectedMarket,
    outcomes.outcomes,
    outcomes.comboOutcomes,
    outcomes.comboChanceOutcomes,
  );
  const status = resolveClassicStatus(statsQuery.error, hasStats, Boolean(model));
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Compare.Perf.Open',
    loading: statsQuery.isLoading || statsQuery.isFetching,
    metrics: {
      awayMatchesPlayed: statsQuery.data?.awayStats?.matches_played ?? null,
      hasHalfTimeCalibration: Boolean(calibrationQuery.data),
      homeMatchesPlayed: statsQuery.data?.homeStats?.matches_played ?? null,
      marketFamily: 'classic',
      marketsCount: MARKET_OPTIONS.length,
      modelReady: Boolean(model),
      outcomesCount: ringOutcomes.length,
      selectedMarket: selection.selectedMarket,
    },
    resetKey: `${props.homeTeamId}:${props.awayTeamId}:${props.leagueId}:${props.seasonId ?? 'season:unknown'}:classic`,
    scope: 'match.upcoming.compare',
    status,
  });
  const logo = (uri: string, name: string) => (
    <ClassicTeamLogo name={name} styles={styles} uri={uri} />
  );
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
        {...matchScroll}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ClassicMarketStories
          styles={styles}
          theme={theme}
          marketOptions={MARKET_OPTIONS}
          selectedMarketIndex={selection.selectedMarketIndex}
          selectedMarketTitle={selection.option.title}
          onSelectMarket={selection.selectMarket}
          onPrevMarket={() =>
            selection.selectMarket(
              (selection.selectedMarketIndex - 1 + MARKET_OPTIONS.length) % MARKET_OPTIONS.length,
            )
          }
          onNextMarket={() =>
            selection.selectMarket((selection.selectedMarketIndex + 1) % MARKET_OPTIONS.length)
          }
        />
        <ClassicMarketControls
          styles={styles}
          theme={theme}
          selectedMarket={selection.selectedMarket}
          isComboMarket={selection.isComboMarket}
          uoPeriod={selection.uoPeriod}
          setUoPeriod={selection.setUoPeriod}
          activeMatchLines={selection.activeMatchLines}
          activeTeamLines={selection.activeTeamLines}
          matchLine={selection.matchLine}
          setMatchLine={selection.setMatchLine}
          teamLine={selection.teamLine}
          setTeamLine={selection.setTeamLine}
          multigolLine={selection.multigolLine}
          setMultigolLine={selection.setMultigolLine}
          isComboMenuOpen={selection.isComboMenuOpen}
          setIsComboMenuOpen={selection.setIsComboMenuOpen}
          comboMenuOptions={
            selection.selectedMarket === 'combo_chance' ? COMBO_CHANCE_OPTIONS : COMBO_OPTIONS
          }
          selectedComboMenuLabel={
            selection.selectedMarket === 'combo_chance'
              ? selection.comboChanceOption.label
              : selection.comboOption.label
          }
          comboKey={selection.comboKey}
          setComboKey={selection.setComboKey}
          comboChanceKey={selection.comboChanceKey}
          setComboChanceKey={selection.setComboChanceKey}
          comboOption={selection.comboOption}
          comboChanceOption={selection.comboChanceOption}
          comboUoLines={selection.comboUoLines}
          comboSegnaSide={selection.comboSegnaSide}
          setComboSegnaSide={selection.setComboSegnaSide}
          homeTeamName={props.homeTeam.name}
          awayTeamName={props.awayTeam.name}
        />
        <ClassicRingsSection
          styles={styles}
          theme={theme}
          selectedMarket={selection.selectedMarket}
          ringOutcomes={ringOutcomes}
          oneXTwoFirstHalfOutcomes={outcomes.oneXTwoFirstHalfOutcomes}
          doubleChanceFirstHalfOutcomes={outcomes.doubleChanceFirstHalfOutcomes}
          bttsProbabilities={outcomes.bttsProbabilities}
          multigolMatchProbabilities={outcomes.multigolMatchProbabilities}
          uoTeamProbabilities={outcomes.uoTeamProbabilities}
          teamLine={selection.teamLine}
          multigolLine={selection.multigolLine}
          homeTeam={props.homeTeam}
          awayTeam={props.awayTeam}
          renderTeamLogo={logo}
          resolveOutcomeRingColor={(outcomeId) =>
            resolveOutcomeRingColor({
              outcomeId,
              selectedMarket: selection.selectedMarket,
              matchLine: selection.matchLine,
              outcomeValues: outcomes.outcomeValues,
              theme,
            })
          }
          resolveComboRingColor={(label, index) =>
            resolveComboRingColor({ selectedMarket: selection.selectedMarket, label, index, theme })
          }
        />
      </ScrollView>
    </QueryState>
  );
}
