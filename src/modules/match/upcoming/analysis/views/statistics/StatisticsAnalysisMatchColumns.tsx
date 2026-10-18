import React, { useState } from 'react';
import { View } from 'react-native';
import SvgBase, { Line as SvgLine } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';
import { MatchCard } from '@/modules/match/upcoming/analysis/components/MatchCard';

import type { StatisticsAnalysisState } from './analysisTypes';
import type { createStyles } from './statisticsAnalysisStyles';

type Styles = ReturnType<typeof createStyles>;
type Props = {
  analysis: StatisticsAnalysisState;
  awayTeamId: string;
  homeTeamId: string;
  lineRatio: number | null;
  maxBarValue: number;
  showLocationIcon: boolean;
  styles: Styles;
};

function LineMarker({ height, left, styles }: { height: number; left: number; styles: Styles }) {
  const theme = useAppTheme();
  return (
    <View pointerEvents="none" style={[styles.columnLineWrap, { left }]}>
      <SvgBase width={4} height={height}>
        <SvgLine
          x1={2}
          y1={0}
          x2={2}
          y2={height}
          stroke={theme.colors.white}
          strokeWidth={2}
          strokeDasharray="6 6"
        />
      </SvgBase>
    </View>
  );
}

function getLineLeft(lineRatio: number | null, width: number, barOffset: number) {
  return lineRatio === null || width === 0
    ? null
    : barOffset + Math.max(0, width - barOffset) * lineRatio;
}

export function StatisticsAnalysisMatchColumns({
  analysis,
  awayTeamId,
  homeTeamId,
  lineRatio,
  maxBarValue,
  showLocationIcon,
  styles,
}: Props) {
  const theme = useAppTheme();
  const [homeLayout, setHomeLayout] = useState({ height: 0, width: 0 });
  const [awayLayout, setAwayLayout] = useState({ height: 0, width: 0 });
  const barOffset = Math.max(26, Math.round(theme.spacing.xl)) + theme.spacing.sm;
  const homeLineLeft = getLineLeft(lineRatio, homeLayout.width, barOffset);
  const awayLineLeft = getLineLeft(lineRatio, awayLayout.width, barOffset);
  const compactBar = analysis.analysisMode === '1X2';

  return (
    <View style={styles.columnsRow}>
      <View
        style={styles.columnLeft}
        onLayout={(event) => {
          const { height, width } = event.nativeEvent.layout;
          setHomeLayout({ height: Math.round(height), width: Math.round(width) });
        }}
      >
        {homeLineLeft !== null && homeLayout.height > 0 ? (
          <LineMarker height={homeLayout.height} left={homeLineLeft} styles={styles} />
        ) : null}
        {analysis.filteredHomeMatches.map((match) => (
          <MatchCard
            key={`home-${match.id}`}
            match={match}
            teamId={homeTeamId}
            getValue={analysis.getStatForMatch}
            getNumericValue={analysis.getNumericForMatch}
            getTone={analysis.getCardTone}
            maxValue={maxBarValue}
            showLocationIcon={showLocationIcon}
            compactBar={compactBar}
          />
        ))}
      </View>
      <View
        style={styles.columnRight}
        onLayout={(event) => {
          const { height, width } = event.nativeEvent.layout;
          setAwayLayout({ height: Math.round(height), width: Math.round(width) });
        }}
      >
        {awayLineLeft !== null && awayLayout.height > 0 ? (
          <LineMarker height={awayLayout.height} left={awayLineLeft} styles={styles} />
        ) : null}
        {analysis.filteredAwayMatches.map((match) => (
          <MatchCard
            key={`away-${match.id}`}
            match={match}
            teamId={awayTeamId}
            getValue={analysis.getStatForMatch}
            getNumericValue={analysis.getNumericForMatch}
            getTone={analysis.getCardTone}
            maxValue={maxBarValue}
            showLocationIcon={showLocationIcon}
            compactBar={compactBar}
          />
        ))}
      </View>
    </View>
  );
}
