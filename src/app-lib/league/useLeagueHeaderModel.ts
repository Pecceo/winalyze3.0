import { useCallback, useMemo, useState } from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/core/theme';
import { getLocale, t } from '@/src/core/i18n';
import { ld } from '@/src/modules/leagues/detail/i18n/register';
import { translateCountryNameByLocale } from '@/src/shared/i18n/country';
import { isHttpUrl } from '@/src/shared/utils/url';

import { useLeagueContext } from './LeagueContext';

const normalizeHexColor = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) return undefined;
  if (normalized.length === 4) {
    const [, red, green, blue] = normalized;
    return `#${red}${red}${green}${green}${blue}${blue}`;
  }
  return normalized;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const formatShortDate = (raw: string | null | undefined, locale: string) => {
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(locale, { day: '2-digit', month: 'short' });
};

const getSubtypeLabel = (subType: string | null | undefined) => {
  switch (subType) {
    case 'domestic':
      return ld('header.typeDomestic', 'Campionato');
    case 'domestic_cup':
      return ld('header.typeCup', 'Coppa');
    case 'play-offs':
      return ld('header.typePlayoffs', 'Play-off');
    default:
      return null;
  }
};

export function useLeagueHeaderModel() {
  const context = useLeagueContext();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const [seasonPickerVisible, setSeasonPickerVisible] = useState(false);
  const data = context?.leagueData ?? null;
  const loading = context?.loading ?? false;
  const error = context?.error ?? null;
  const seasonOptions = context?.seasonOptions ?? [];
  const seasonLoading = context?.seasonLoading ?? false;
  const locale = getLocale();
  const resolvedBackground = useMemo(
    () => normalizeHexColor(data?.backgroundColor),
    [data?.backgroundColor],
  );
  const resolvedText = useMemo(() => normalizeHexColor(data?.textColor), [data?.textColor]);
  const leagueLogoUri = useMemo(
    () => (isHttpUrl(data?.logo ?? undefined) ? data?.logo : undefined),
    [data?.logo],
  );
  const flagUri = useMemo(
    () => (isHttpUrl(data?.countryFlag ?? undefined) ? data?.countryFlag : undefined),
    [data?.countryFlag],
  );
  const textPrimary = resolvedText ?? theme.colors.textPrimary;
  const displayName = data?.name && data.name !== 'undefined' ? data.name : t('common.unknown');
  const seasonLabel =
    data?.currentSeasonName?.trim() ||
    (typeof data?.season === 'number' ? String(data.season) : null);
  const countryLine = [
    translateCountryNameByLocale(data?.country ?? '', locale),
    getSubtypeLabel(data?.subType),
  ]
    .filter(Boolean)
    .join(' · ');
  const progress = data?.progress ?? null;
  const playedMatches = progress?.playedMatches ?? null;
  const totalMatches = progress?.totalMatches ?? null;
  const showProgress =
    data?.subType === 'domestic' &&
    progress !== null &&
    typeof progress.currentRound === 'number' &&
    typeof progress.totalRounds === 'number' &&
    typeof playedMatches === 'number' &&
    typeof totalMatches === 'number' &&
    totalMatches > 0;
  const seasonEnded =
    showProgress && playedMatches !== null && playedMatches >= (totalMatches ?? 0);
  const progressRatio = showProgress
    ? clamp01((playedMatches as number) / (totalMatches as number))
    : 0;
  const matchdayLabel = seasonEnded
    ? ld('header.seasonEnded', 'Stagione conclusa')
    : ld('header.matchday', 'Giornata {{current}} di {{total}}', {
        current: String(progress?.currentRound ?? ''),
        total: String(progress?.totalRounds ?? ''),
      });
  const progressDetail = useMemo(() => {
    if (!showProgress) return null;
    const parts = [`${Math.round(progressRatio * 100)}%`];
    const endShort = formatShortDate(data?.endingAt, locale);
    if (!seasonEnded && endShort) {
      parts.push(ld('header.endsOn', 'fine {{date}}', { date: endShort }));
    }
    return parts.join(' · ');
  }, [data?.endingAt, locale, progressRatio, seasonEnded, showProgress]);
  const canChooseSeason = seasonOptions.length > 1 && typeof context?.selectSeason === 'function';
  const handleSelectSeason = useCallback(
    (seasonId: number) => {
      setSeasonPickerVisible(false);
      if (seasonId !== data?.season) context?.selectSeason?.(seasonId);
    },
    [context, data?.season],
  );

  if (!context) return null;

  return {
    backgroundColors: (resolvedBackground
      ? [resolvedBackground, resolvedBackground]
      : [theme.colors.surface, theme.colors.surfaceAlt]) as [ColorValue, ColorValue],
    canChooseSeason,
    countryLine,
    data,
    displayName,
    error,
    flagUri,
    handleSelectSeason,
    insets,
    leagueLogoUri,
    loading,
    matchdayLabel,
    progressDetail,
    progressRatio,
    resolvedBackground,
    resolvedText,
    seasonLabel,
    seasonLoading,
    seasonOptions,
    seasonPickerVisible,
    setSeasonPickerVisible,
    showProgress,
    textPrimary,
    theme,
  };
}
