import type { AppTheme } from '@/core/theme';
import type { ClassicMarketKey, ClassicMatchLinePreset } from '@/shared/markets/types';

type ResolveOutcomeRingColorParams = {
  outcomeId: string;
  selectedMarket: ClassicMarketKey;
  matchLine: ClassicMatchLinePreset;
  outcomeValues: Record<string, number>;
  theme: AppTheme;
};

type ResolveComboRingColorParams = {
  selectedMarket: ClassicMarketKey;
  label: string;
  index: number;
  theme: AppTheme;
};

export function resolveOutcomeColor(id: string, theme: AppTheme) {
  const key = id.toLowerCase();
  if (key.includes('away') || key === '2' || key.includes('x2')) return theme.colors.danger;
  if (key === 'x' || key.includes('draw')) return theme.colors.warning;
  return theme.colors.accent;
}

export function resolveOutcomeRingColor(params: ResolveOutcomeRingColorParams) {
  const { outcomeId, selectedMarket, matchLine, outcomeValues, theme } = params;

  if (selectedMarket === 'uo_match') {
    const over = outcomeValues[`uo-match-over-${matchLine}`] ?? 0;
    const under = outcomeValues[`uo-match-under-${matchLine}`] ?? 0;
    if (outcomeId.includes('over'))
      return over >= under ? theme.colors.success : theme.colors.danger;
    return under >= over ? theme.colors.success : theme.colors.danger;
  }

  if (selectedMarket === 'multigol_team') {
    return outcomeId.includes('away') ? theme.colors.danger : theme.colors.success;
  }

  return resolveOutcomeColor(outcomeId, theme);
}

export function resolveComboRingColor(params: ResolveComboRingColorParams) {
  const { selectedMarket, label, index, theme } = params;
  const normalized = label.toLowerCase();

  if (selectedMarket === 'combo_chance') {
    if (normalized === 'si') return theme.colors.success;
    if (normalized === 'no') return theme.colors.danger;
    return index % 2 === 0 ? theme.colors.success : theme.colors.danger;
  }

  if (normalized.includes('nogoal') || normalized.includes('under')) return theme.colors.danger;
  if (normalized.includes('goal') || normalized.includes('over')) return theme.colors.success;
  if (normalized.includes('x')) return theme.colors.warning;
  const palette = [theme.colors.accent, theme.colors.success, theme.colors.danger];
  return palette[index % palette.length] ?? theme.colors.accent;
}
