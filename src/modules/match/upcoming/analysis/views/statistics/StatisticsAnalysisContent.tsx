import React, { useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { LoadingState } from '@/modules/match/upcoming/analysis/components/LoadingState';
import { ta } from '@/modules/match/upcoming/analysis/i18n/register';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';
import { AppErrorState, QueryState } from '@/shared/ui/states';

import type { StatisticsAnalysisViewProps } from '../StatisticsAnalysisView';

import type { StatisticsAnalysisState } from './analysisTypes';
import { StatisticsAnalysisControls } from './StatisticsAnalysisControls';
import { StatisticsAnalysisMatchColumns } from './StatisticsAnalysisMatchColumns';
import { createStyles } from './statisticsAnalysisStyles';
import { StatisticsAnalysisSummary } from './StatisticsAnalysisSummary';
import type { useStatisticsAnalysisPresentation } from './useStatisticsAnalysisPresentation';

type Presentation = ReturnType<typeof useStatisticsAnalysisPresentation>;

export function StatisticsAnalysisContent({
  analysis,
  presentation,
  ...props
}: StatisticsAnalysisViewProps & {
  analysis: StatisticsAnalysisState;
  presentation: Presentation;
}) {
  const matchScroll = useMatchTabScroll('analysis-statistics');
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <QueryState
      isLoading={analysis.loading}
      error={analysis.errorMessage ?? null}
      isEmpty={false}
      renderLoading={() => <LoadingState />}
      renderError={() => (
        <AppErrorState
          title={analysis.errorMessage ?? ta('error.generic', 'Si è verificato un errore')}
          onRetry={analysis.refetch}
          retryLabel={ta('retry', 'Riprova')}
          debugMessage={analysis.errorMessage ?? undefined}
        />
      )}
    >
      <ScrollView
        {...matchScroll}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {props.showClassicFallbackNotice ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              {t(
                'match.prematch.classic.fallback.description',
                'Mostriamo i mercati statistici per questa visualizzazione.',
              )}
            </Text>
          </View>
        ) : null}
        <StatisticsAnalysisControls
          analysis={analysis}
          isLineMode={presentation.isLineMode}
          leagueRef={presentation.leagueRef}
          styles={styles}
        />
        <StatisticsAnalysisSummary
          analysis={analysis}
          homeData={presentation.homeData}
          awayData={presentation.awayData}
          isTeamOverUnder={presentation.isTeamOverUnder}
          leftLabel={presentation.leftLabel}
          rightLabel={presentation.rightLabel}
          styles={styles}
        />
        <StatisticsAnalysisMatchColumns
          analysis={analysis}
          awayTeamId={props.awayTeam.id}
          homeTeamId={props.homeTeam.id}
          lineRatio={presentation.lineRatio}
          maxBarValue={presentation.maxBarValue}
          showLocationIcon={presentation.showLocationIcon}
          styles={styles}
        />
      </ScrollView>
    </QueryState>
  );
}
