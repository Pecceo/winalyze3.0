import type { TeamStats } from '@/modules/leagues/performance/services/schemas';

import { to } from '../i18n/register';

export type PerformanceStatKey =
  | 'avg_possession'
  | 'avg_shots_for'
  | 'avg_shots_against'
  | 'avg_shots_on_target_for'
  | 'avg_corners_for'
  | 'avg_fouls_for'
  | 'avg_offsides_for'
  | 'avg_yellow_cards_for'
  | 'avg_red_cards_for';

export type PerformanceField = {
  key: keyof TeamStats & PerformanceStatKey;
  format: 'percent' | 'number';
  label: string;
};

export type PerformanceHeatDirection = 'higher-is-better' | 'lower-is-better';

export function getPerformanceHeatDirection(key: PerformanceStatKey): PerformanceHeatDirection {
  if (key === 'avg_shots_against' || key === 'avg_fouls_for' || key === 'avg_offsides_for') {
    return 'lower-is-better';
  }

  return 'higher-is-better';
}

export function getPerformanceFields(): PerformanceField[] {
  return [
    {
      key: 'avg_possession',
      format: 'percent',
      label: to('performance.labels.possession', 'Possesso palla (%)'),
    },
    {
      key: 'avg_shots_for',
      format: 'number',
      label: to('performance.labels.shotsFor', 'Tiri effettuati'),
    },
    {
      key: 'avg_shots_against',
      format: 'number',
      label: to('performance.labels.shotsAgainst', 'Tiri subiti'),
    },
    {
      key: 'avg_shots_on_target_for',
      format: 'number',
      label: to('performance.labels.shotsOnFor', 'Tiri in porta effettuati'),
    },
    {
      key: 'avg_corners_for',
      format: 'number',
      label: to('performance.labels.cornersFor', "Calci d'angolo effettuati"),
    },
    {
      key: 'avg_fouls_for',
      format: 'number',
      label: to('performance.labels.foulsFor', 'Falli commessi'),
    },
    {
      key: 'avg_offsides_for',
      format: 'number',
      label: to('performance.labels.offsidesFor', 'Fuorigioco effettuati'),
    },
    {
      key: 'avg_yellow_cards_for',
      format: 'number',
      label: to('performance.labels.yellowFor', 'Gialli ricevuti'),
    },
    {
      key: 'avg_red_cards_for',
      format: 'number',
      label: to('performance.labels.redFor', 'Rossi ricevuti'),
    },
  ];
}

export type InsightContextKey = 'general' | 'home' | 'away';
export type InsightPeriodKey = 'last10' | 'last5';
export type InsightStatKey =
  | 'avg_shots_for'
  | 'avg_shots_against'
  | 'avg_shots_on_target_for'
  | 'avg_shots_on_target_against'
  | 'avg_fouls_for'
  | 'avg_fouls_against'
  | 'avg_offsides_for'
  | 'avg_offsides_against'
  | 'avg_yellow_cards_for'
  | 'avg_yellow_cards_against'
  | 'avg_saves_for'
  | 'avg_saves_against';

export type InsightStatConfig = {
  key: InsightStatKey;
  moreKey: string;
  lessKey: string;
  moreFallback: string;
  lessFallback: string;
  moreIsGood: boolean;
};

export function getInsightStatConfigs(): InsightStatConfig[] {
  return [
    {
      key: 'avg_shots_for',
      moreKey: 'insights.verbs.shotsFor.more',
      lessKey: 'insights.verbs.shotsFor.less',
      moreFallback: 'effettuato piu tiri',
      lessFallback: 'effettuato meno tiri',
      moreIsGood: true,
    },
    {
      key: 'avg_shots_against',
      moreKey: 'insights.verbs.shotsAgainst.more',
      lessKey: 'insights.verbs.shotsAgainst.less',
      moreFallback: 'subito piu tiri',
      lessFallback: 'subito meno tiri',
      moreIsGood: false,
    },
    {
      key: 'avg_shots_on_target_for',
      moreKey: 'insights.verbs.shotsOnFor.more',
      lessKey: 'insights.verbs.shotsOnFor.less',
      moreFallback: 'effettuato piu tiri in porta',
      lessFallback: 'effettuato meno tiri in porta',
      moreIsGood: true,
    },
    {
      key: 'avg_shots_on_target_against',
      moreKey: 'insights.verbs.shotsOnAgainst.more',
      lessKey: 'insights.verbs.shotsOnAgainst.less',
      moreFallback: 'subito piu tiri in porta',
      lessFallback: 'subito meno tiri in porta',
      moreIsGood: false,
    },
    {
      key: 'avg_fouls_for',
      moreKey: 'insights.verbs.foulsFor.more',
      lessKey: 'insights.verbs.foulsFor.less',
      moreFallback: 'commesso piu falli',
      lessFallback: 'commesso meno falli',
      moreIsGood: false,
    },
    {
      key: 'avg_fouls_against',
      moreKey: 'insights.verbs.foulsAgainst.more',
      lessKey: 'insights.verbs.foulsAgainst.less',
      moreFallback: 'subito piu falli',
      lessFallback: 'subito meno falli',
      moreIsGood: true,
    },
    {
      key: 'avg_offsides_for',
      moreKey: 'insights.verbs.offsidesFor.more',
      lessKey: 'insights.verbs.offsidesFor.less',
      moreFallback: 'effettuato piu fuorigioco',
      lessFallback: 'effettuato meno fuorigioco',
      moreIsGood: true,
    },
    {
      key: 'avg_offsides_against',
      moreKey: 'insights.verbs.offsidesAgainst.more',
      lessKey: 'insights.verbs.offsidesAgainst.less',
      moreFallback: 'provocato piu fuorigioco',
      lessFallback: 'provocato meno fuorigioco',
      moreIsGood: true,
    },
    {
      key: 'avg_yellow_cards_for',
      moreKey: 'insights.verbs.yellowFor.more',
      lessKey: 'insights.verbs.yellowFor.less',
      moreFallback: 'subito piu cartellini gialli',
      lessFallback: 'subito meno cartellini gialli',
      moreIsGood: false,
    },
    {
      key: 'avg_yellow_cards_against',
      moreKey: 'insights.verbs.yellowAgainst.more',
      lessKey: 'insights.verbs.yellowAgainst.less',
      moreFallback: 'provocato piu cartellini gialli',
      lessFallback: 'provocato meno cartellini gialli',
      moreIsGood: true,
    },
    {
      key: 'avg_saves_for',
      moreKey: 'insights.verbs.savesFor.more',
      lessKey: 'insights.verbs.savesFor.less',
      moreFallback: 'effettuato piu parate',
      lessFallback: 'effettuato meno parate',
      moreIsGood: true,
    },
    {
      key: 'avg_saves_against',
      moreKey: 'insights.verbs.savesAgainst.more',
      lessKey: 'insights.verbs.savesAgainst.less',
      moreFallback: 'subito piu parate',
      lessFallback: 'subito meno parate',
      moreIsGood: false,
    },
  ];
}

export function getInsightContextLabel(context: InsightContextKey) {
  if (context === 'home') {
    return to('insights.context.home', 'in casa');
  }

  if (context === 'away') {
    return to('insights.context.away', 'in trasferta');
  }

  return to('insights.context.general', 'generale');
}

export function getInsightWindowLabel(period: InsightPeriodKey) {
  if (period === 'last5') {
    return to('insights.window.last5', 'nelle ultime 5 partite');
  }

  return to('insights.window.last10', 'nelle ultime 10 partite');
}

export function resolveInsightVerb(config: InsightStatConfig, type: 'increase' | 'decrease') {
  if (type === 'increase') {
    return to(config.moreKey, config.moreFallback);
  }

  return to(config.lessKey, config.lessFallback);
}

export function buildInsightMessage(params: {
  teamName?: string | undefined;
  verb: string;
  contextLabel: string;
  windowLabel: string;
  sample: number;
  season: number;
}) {
  const { teamName, verb, contextLabel, windowLabel, sample, season } = params;
  const subject = teamName || to('insights.subject', 'La squadra');
  const contextSuffix = contextLabel ? ` ${contextLabel}` : '';

  return to(
    'insights.template',
    '{{subject}} ha {{verb}} {{window}}{{context}} ({{sample}} vs {{season}} di media stagionale)',
    {
      subject,
      verb,
      window: windowLabel,
      context: contextSuffix,
      sample: sample.toFixed(2),
      season: season.toFixed(2),
    },
  );
}
