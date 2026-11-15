import { useCallback, useMemo, useState } from 'react';
import { Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/core/theme';
import { resolvePremiumLeaguePalette } from '@/modules/homepage/home/lib/leagueCardPremiumPalette';
import { isHttpUrl } from '@/shared/utils/url';
import { t } from '@/src/core/i18n';

import { useLeagueContext } from './LeagueContext';

export function useLeagueHeaderModel() {
  const context = useLeagueContext();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const [seasonPickerVisible, setSeasonPickerVisible] = useState(false);
  const [staticProgress] = useState(() => new Animated.Value(0));
  const data = context?.leagueData ?? null;
  const palette = useMemo(
    () =>
      resolvePremiumLeaguePalette({
        id: data?.id ?? '',
        ...(data?.backgroundColor ? { legacyColor: data.backgroundColor } : {}),
      }),
    [data?.id, data?.backgroundColor],
  );
  const handleSelectSeason = useCallback(
    (id: number) => {
      setSeasonPickerVisible(false);
      if (id !== data?.season) context?.selectSeason?.(id);
    },
    [context, data?.season],
  );
  if (!context) return null;
  return {
    data,
    theme,
    insets,
    palette,
    loading: context.loading,
    error: context.error,
    retry: context.retry,
    pendingSeason: context.pendingSeason,
    seasonLoading: context.seasonLoading ?? false,
    seasonOptions: context.seasonOptions ?? [],
    canChooseSeason: (context.seasonOptions?.length ?? 0) > 1 && !!context.selectSeason,
    seasonLabel: data?.currentSeasonName?.trim() || null,
    displayName: data?.name && data.name !== 'undefined' ? data.name : t('common.unknown'),
    leagueLogoUri: isHttpUrl(data?.logo ?? undefined) ? data?.logo : undefined,
    flagUri: isHttpUrl(data?.countryFlag ?? undefined) ? data?.countryFlag : undefined,
    seasonPickerVisible,
    setSeasonPickerVisible,
    handleSelectSeason,
    textPrimary: '#FFFFFF',
    progress: context.headerScroll?.progress ?? staticProgress,
    collapsed: context.headerScroll?.collapsed ?? false,
    reduceMotion: context.headerScroll?.reduceMotion ?? false,
  };
}
