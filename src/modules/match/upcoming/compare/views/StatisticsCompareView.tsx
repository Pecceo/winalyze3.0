import { StatisticsCompareContent } from './statistics/StatisticsCompareContent';
import type { StatisticsCompareViewProps } from './statistics/types';
import { useStatisticsCompareModel } from './statistics/useStatisticsCompareModel';

export type { StatisticsCompareViewProps } from './statistics/types';

export function StatisticsCompareView(props: StatisticsCompareViewProps) {
  const model = useStatisticsCompareModel(props);
  return <StatisticsCompareContent {...props} {...model} />;
}
