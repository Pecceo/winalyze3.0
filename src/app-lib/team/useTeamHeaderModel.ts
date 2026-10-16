import { useCallback, useMemo, useState } from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/core/theme';
import {
  getTeamSeasonKey,
  getTeamSeasonOptions,
  resolveTeamSeasonKey,
} from '@/modules/team/common/competitionScope';
import { t } from '@/src/core/i18n';
import { isHttpUrl } from '@/src/shared/utils/url';

import { isDomesticCupCompetition } from './competitionRank';
import { td } from './i18n/register';
import { useTeamContext } from './TeamContext';

const normalizeHexColor = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) return undefined;
  if (normalized.length === 4) {
    const [, r, g, b] = normalized;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return normalized;
};

const withAlpha = (hex: string, alpha: number): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return hex;
  const [, red, green, blue] = match;
  return `rgba(${parseInt(red, 16)}, ${parseInt(green, 16)}, ${parseInt(blue, 16)}, ${alpha})`;
};

const formatCapacity = (value?: number | null): string | null => {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric.toLocaleString('it-IT') : null;
};

export type CompetitionChoice = { key: string; label: string; leagueId: number | null };

export function useTeamHeaderModel() {
  const team = useTeamContext();
  const teamData = team?.teamData;
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const [competitionModalVisible, setCompetitionModalVisible] = useState(false);
  const competitionOptions = team?.competitionOptions ?? [];
  const selectedCompetitionId = team?.selectedCompetitionId ?? null;
  const selectedSeasonKey = team?.selectedSeasonKey ?? null;
  const canSelectCompetition = competitionOptions.length > 0;
  const displayName =
    teamData?.name && teamData.name !== 'undefined' ? teamData.name : t('common.unknown');
  const logoUri = teamData?.logo && isHttpUrl(teamData.logo) ? teamData.logo : undefined;
  const countryFlagUri =
    teamData?.country?.flag_image && isHttpUrl(teamData.country.flag_image)
      ? teamData.country.flag_image
      : undefined;
  const resolvedPrimary = normalizeHexColor(teamData?.primaryColor);
  const resolvedText = normalizeHexColor(teamData?.textColor);
  const seasonOptions = useMemo(
    () => getTeamSeasonOptions({ options: competitionOptions, selectedCompetitionId: null }),
    [competitionOptions],
  );
  const displayedSeasonOptions = useMemo(() => [...seasonOptions].reverse(), [seasonOptions]);
  const effectiveSeasonKey = useMemo(
    () =>
      resolveTeamSeasonKey({
        options: competitionOptions,
        selectedCompetitionId: null,
        selectedSeasonKey,
      }),
    [competitionOptions, selectedSeasonKey],
  );
  const competitionChoices = useMemo(() => {
    const seen = new Set<number>();
    return competitionOptions.filter((option) => {
      if (effectiveSeasonKey && getTeamSeasonKey(option) !== effectiveSeasonKey) return false;
      if (seen.has(option.leagueId)) return false;
      seen.add(option.leagueId);
      return true;
    });
  }, [competitionOptions, effectiveSeasonKey]);
  const competitionListOptions = useMemo<CompetitionChoice[]>(
    () => [
      { key: 'all', label: td('header.competitionAllShort', 'Stagionale'), leagueId: null },
      ...competitionChoices.map(({ leagueId, leagueName }) => ({
        key: String(leagueId),
        label: leagueName,
        leagueId,
      })),
    ],
    [competitionChoices],
  );
  const selectedCompetition =
    competitionChoices.find((option) => option.leagueId === selectedCompetitionId) ?? null;
  const selectedCompetitionLabel =
    selectedCompetitionId === null
      ? td('header.competitionAllShort', 'Stagionale')
      : (selectedCompetition?.leagueName ?? td('header.competitionAllShort', 'Stagionale'));
  const selectSeason = useCallback(
    (seasonKey: string) => {
      const supportsSelection =
        selectedCompetitionId === null ||
        competitionOptions.some(
          (option) =>
            option.leagueId === selectedCompetitionId && getTeamSeasonKey(option) === seasonKey,
        );
      if (!supportsSelection) team?.setSelectedCompetitionId(null);
      team?.setSelectedSeasonKey(seasonKey);
    },
    [competitionOptions, selectedCompetitionId, team],
  );
  const selectCompetition = useCallback(
    (leagueId: number | null) => {
      team?.setSelectedCompetitionId(leagueId);
      setCompetitionModalVisible(false);
    },
    [team],
  );

  if (!teamData) return null;

  const textPrimary = resolvedText ?? theme.colors.textPrimary;
  const showRank =
    teamData.showLeagueRank !== false && !isDomesticCupCompetition(selectedCompetition);
  const rankPosition = showRank ? Number(teamData.leaguePosition) || null : null;
  const rankAccessibilityLabel =
    rankPosition !== null
      ? td('header.rankInLeague', '{{position}} in classifica {{league}}', {
          position: String(rankPosition),
          league: teamData.leagueName ?? '',
        }).trim()
      : td('header.rankUnavailable', 'Classifica non disponibile');
  const capacityLabel = formatCapacity(teamData.venue_capacity);
  const stadiumLabel = teamData.venue_name?.trim()
    ? capacityLabel
      ? `${teamData.venue_name.trim()} · ${capacityLabel}`
      : teamData.venue_name.trim()
    : null;

  return {
    backgroundColors: [
      resolvedPrimary ?? theme.colors.surface,
      resolvedPrimary ?? theme.colors.surface,
    ] as [ColorValue, ColorValue],
    canSelectCompetition,
    chipIconColor: withAlpha(textPrimary, 0.7),
    competitionListOptions,
    competitionModalVisible,
    countryFlagUri,
    displayName,
    displayedSeasonOptions,
    effectiveSeasonKey,
    foundedLabel:
      teamData.founded === null || teamData.founded === undefined ? null : String(teamData.founded),
    insets,
    logoUri,
    rankAccessibilityLabel,
    rankPosition,
    resolvedPrimary,
    selectCompetition,
    selectSeason,
    selectedCompetitionId,
    selectedCompetitionLabel,
    setCompetitionModalVisible,
    showRank,
    stadiumLabel,
    teamData,
    textPrimary,
    theme,
    cityLabel: teamData.city?.trim() || null,
  };
}
