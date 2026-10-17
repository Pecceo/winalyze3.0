import { ArrowLeftRight } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { ColumnSummary } from '@/modules/match/upcoming/analysis/components/ColumnSummary';
import { ta } from '@/modules/match/upcoming/analysis/i18n/register';

import type { StatisticsAnalysisState, SummaryData } from './analysisTypes';
import type { createStyles } from './statisticsAnalysisStyles';

const LOW_SAMPLE_THRESHOLD = 5;
type Props = {
  analysis: StatisticsAnalysisState;
  awayData: SummaryData;
  homeData: SummaryData;
  isTeamOverUnder: boolean;
  leftLabel: string;
  rightLabel: string;
  styles: ReturnType<typeof createStyles>;
};
const captionFor = ({ total }: SummaryData) =>
  total > 0 && total < LOW_SAMPLE_THRESHOLD ? ta('summary.lowSample', 'pochi dati') : undefined;

export function StatisticsAnalysisSummary({
  analysis,
  awayData,
  homeData,
  isTeamOverUnder,
  leftLabel,
  rightLabel,
  styles,
}: Props) {
  const theme = useAppTheme();
  return (
    <View style={styles.ringsRow}>
      <View style={styles.ringColumn}>
        <ColumnSummary
          fraction={`${homeData.value}/${homeData.total}`}
          percentage={homeData.percentage}
          label={leftLabel}
          caption={captionFor(homeData)}
        />
      </View>
      <View style={styles.ringColumn}>
        <ColumnSummary
          fraction={`${awayData.value}/${awayData.total}`}
          percentage={awayData.percentage}
          label={rightLabel}
          caption={captionFor(awayData)}
        />
      </View>
      {isTeamOverUnder ? (
        <Pressable
          onPress={analysis.onToggleAwayStats}
          accessibilityRole="button"
          accessibilityLabel={ta(
            'accessibility.toggleEffettuatiSubiti',
            'Toggle Effettuati/Subiti',
          )}
          testID="toggle-effettuati-subiti"
          style={({ pressed }) => [styles.switchBtnWrap, pressed && styles.switchBtnPressed]}
        >
          <ArrowLeftRight size={22} color={theme.colors.textPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
}
