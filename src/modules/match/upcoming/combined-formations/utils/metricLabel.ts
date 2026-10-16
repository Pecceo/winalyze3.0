import { cf } from '../i18n/register';

import type { DuelMetric } from './propsModel';

export function metricLabel(metric: DuelMetric): string {
  switch (metric) {
    case 'FALLI_FATTI':
      return cf('stats.fouls', 'Falli');
    case 'FALLI_SUBITI':
      return cf('stats.fouled', 'Subiti');
    case 'CONTRASTI':
      return cf('stats.tackles', 'Contrasti');
    case 'CARTELLINO':
    default:
      return cf('stats.card', 'Cartellino');
  }
}
