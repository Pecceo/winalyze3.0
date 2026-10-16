import { usePreMatchAnalysis } from '@/modules/match/upcoming/analysis/hooks/usePreMatchAnalysis';

export type StatisticsAnalysisState = ReturnType<typeof usePreMatchAnalysis>;

export type SummaryData = {
  value: number;
  total: number;
  percentage: number;
};
