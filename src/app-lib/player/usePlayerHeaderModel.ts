import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { type FlatList, type LayoutChangeEvent } from 'react-native';

import { calculateAge, translateDetailedPosition, translatePosition } from '@/app/player/utils';
import {
  getPlayerSeasonKey,
  getPlayerSeasonOptions,
  resolvePlayerSeasonKey,
  type PlayerSeasonOption,
} from '@/modules/player/common/competitionScope';
import { t } from '@/src/core/i18n';
import { isHttpUrl } from '@/src/shared/utils/url';

import { pd } from './i18n/register';
import { usePlayerContext } from './PlayerContext';

export type PlayerHeaderModel = {
  ageLabel: string | null;
  bodyLabel: string | null;
  canSelectCompetition: boolean;
  closeCompetitionModal: () => void;
  closePortraitModal: () => void;
  competitionChoices: Array<{ key: string; label: string; leagueId: number | null }>;
  competitionModalVisible: boolean;
  contractLabel: string | null;
  countryFlagUri?: string;
  displayName: string;
  effectiveSeasonKey: string | null;
  handleSeasonContentSizeChange: (width: number) => void;
  handleSeasonOptionLayout: (key: string, event: LayoutChangeEvent) => void;
  handleSeasonStripLayout: (event: LayoutChangeEvent) => void;
  jerseyLabel: string | null;
  openCompetitionSheet: () => void;
  openPortraitModal: () => void;
  playerData: NonNullable<NonNullable<ReturnType<typeof usePlayerContext>>['playerData']>;
  portraitModalVisible: boolean;
  portraitUri?: string;
  positionLabel: string;
  resolvedPrimary?: string;
  resolvedText?: string;
  seasonListRef: React.RefObject<FlatList<PlayerSeasonOption> | null>;
  seasonOptions: PlayerSeasonOption[];
  seasonStripSidePadding: number;
  selectedCompetitionId: number | null;
  selectedCompetitionLabel: string;
  selectCompetition: (leagueId: number | null) => void;
  selectSeason: (seasonKey: string) => void;
  teamDisplayName: string;
  teamLogoUri?: string;
};

type Layout = { width: number; x: number };

const normalizeHexColor = (value?: string | null) => {
  const normalized = value?.trim().replace(/^([^#])/, '#$1');
  if (!normalized || !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) return undefined;
  if (normalized.length === 4)
    return `#${normalized[1]}${normalized[1]}${normalized[2]}${normalized[2]}${normalized[3]}${normalized[3]}`;
  return normalized;
};

const yearOf = (value?: string | null) => {
  const year = value ? new Date(value).getFullYear() : Number.NaN;
  return Number.isFinite(year) ? year : null;
};

export function usePlayerHeaderModel(): PlayerHeaderModel | null {
  const context = usePlayerContext();
  const playerData = context?.playerData;
  const options = context?.competitionOptions ?? [];
  const selectedCompetitionId = context?.selectedCompetitionId ?? null;
  const selectedSeasonKey = context?.selectedSeasonKey ?? null;
  const [competitionModalVisible, setCompetitionModalVisible] = useState(false);
  const [portraitModalVisible, setPortraitModalVisible] = useState(false);
  const [stripWidth, setStripWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [layoutVersion, setLayoutVersion] = useState(0);
  const seasonListRef = useRef<FlatList<PlayerSeasonOption>>(null);
  const layoutsRef = useRef<Record<string, Layout>>({});
  const hasCenteredRef = useRef(false);
  const seasonOptions = useMemo(
    () => getPlayerSeasonOptions({ options, selectedCompetitionId: null }),
    [options],
  );
  const effectiveSeasonKey = useMemo(
    () => resolvePlayerSeasonKey({ options, selectedCompetitionId: null, selectedSeasonKey }),
    [options, selectedSeasonKey],
  );
  const seasonOrderKey = useMemo(
    () => seasonOptions.map(({ key }) => key).join('|'),
    [seasonOptions],
  );
  const competitionChoices = useMemo(() => {
    const seen = new Set<number>();
    const selected = options.filter((option) => {
      if (effectiveSeasonKey && getPlayerSeasonKey(option) !== effectiveSeasonKey) return false;
      if (seen.has(option.leagueId)) return false;
      seen.add(option.leagueId);
      return true;
    });
    return [
      { key: 'all', label: pd('header.competitionAllShort', 'Stagionale'), leagueId: null },
      ...selected.map((option) => ({
        key: String(option.leagueId),
        label: option.leagueName,
        leagueId: option.leagueId,
      })),
    ];
  }, [effectiveSeasonKey, options]);
  const selectedCompetitionLabel =
    competitionChoices.find((choice) => choice.leagueId === selectedCompetitionId)?.label ??
    pd('header.competitionAllShort', 'Stagionale');
  const centerSelectedSeason = useCallback(
    (animated: boolean) => {
      if (!effectiveSeasonKey || stripWidth <= 0 || contentWidth <= 0) return false;
      const layout = layoutsRef.current[effectiveSeasonKey];
      if (!layout) return false;
      const maxOffset = Math.max(0, contentWidth - stripWidth);
      seasonListRef.current?.scrollToOffset({
        offset: Math.min(maxOffset, Math.max(0, layout.x + layout.width / 2 - stripWidth / 2)),
        animated,
      });
      return true;
    },
    [contentWidth, effectiveSeasonKey, stripWidth],
  );
  const centerEvent = useEffectEvent(centerSelectedSeason);

  useEffect(() => {
    if (!seasonOrderKey || !effectiveSeasonKey) return undefined;
    const frame = requestAnimationFrame(() => {
      if (centerEvent(hasCenteredRef.current)) hasCenteredRef.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, [effectiveSeasonKey, layoutVersion, seasonOrderKey]);

  const selectSeason = useCallback(
    (seasonKey: string) => {
      const isSupported =
        selectedCompetitionId === null ||
        options.some(
          (option) =>
            option.leagueId === selectedCompetitionId && getPlayerSeasonKey(option) === seasonKey,
        );
      if (!isSupported) context?.setSelectedCompetitionId(null);
      context?.setSelectedSeasonKey(seasonKey);
    },
    [context, options, selectedCompetitionId],
  );
  const selectCompetition = useCallback(
    (leagueId: number | null) => {
      context?.setSelectedCompetitionId(leagueId);
      setCompetitionModalVisible(false);
    },
    [context],
  );
  const handleSeasonOptionLayout = useCallback((key: string, event: LayoutChangeEvent) => {
    const { width, x } = event.nativeEvent.layout;
    const current = layoutsRef.current[key];
    if (current && Math.abs(current.width - width) < 1 && Math.abs(current.x - x) < 1) return;
    layoutsRef.current[key] = { width, x };
    setLayoutVersion((version) => version + 1);
  }, []);

  if (!playerData) return null;
  const resolvedPrimary = normalizeHexColor(playerData.team?.primaryColor);
  const resolvedText = normalizeHexColor(playerData.team?.textColor);
  const positionName = playerData.position?.name;
  const detailedPositionName = playerData.detailed_position?.name;
  const basePosition = positionName ? translatePosition(positionName) : null;
  const detailedPosition = detailedPositionName
    ? translateDetailedPosition(detailedPositionName)
    : null;
  const isGoalkeeper = positionName === 'Goalkeeper' || detailedPositionName === 'Goalkeeper';
  const age = calculateAge(playerData.date_of_birth ?? null);
  const startYear = yearOf(playerData.start);
  const endYear = yearOf(playerData.end);
  const portraitUri =
    playerData.image_path && isHttpUrl(playerData.image_path) ? playerData.image_path : undefined;
  const teamLogoUri =
    playerData.team?.logo && isHttpUrl(playerData.team.logo) ? playerData.team.logo : undefined;
  const countryFlagUri =
    playerData.country?.flag_image && isHttpUrl(playerData.country.flag_image)
      ? playerData.country.flag_image
      : undefined;

  return {
    ageLabel: age === null ? null : pd('header.age', '{{count}} anni', { count: age }),
    bodyLabel:
      [
        playerData.height ? `${playerData.height} cm` : null,
        playerData.weight ? `${playerData.weight} kg` : null,
      ]
        .filter(Boolean)
        .join(' · ') || null,
    canSelectCompetition: options.length > 0,
    closeCompetitionModal: () => setCompetitionModalVisible(false),
    closePortraitModal: () => setPortraitModalVisible(false),
    competitionChoices,
    competitionModalVisible,
    contractLabel: startYear || endYear ? `${startYear ?? '—'}–${endYear ?? '—'}` : null,
    countryFlagUri,
    displayName:
      playerData.display_name && playerData.display_name !== 'undefined'
        ? playerData.display_name
        : t('common.unknown'),
    effectiveSeasonKey,
    handleSeasonContentSizeChange: setContentWidth,
    handleSeasonOptionLayout,
    handleSeasonStripLayout: (event) => setStripWidth(event.nativeEvent.layout.width),
    jerseyLabel:
      playerData.jersey === null || playerData.jersey === undefined
        ? null
        : String(playerData.jersey),
    openCompetitionSheet: () => setCompetitionModalVisible(true),
    openPortraitModal: () => portraitUri && setPortraitModalVisible(true),
    playerData,
    portraitModalVisible,
    portraitUri,
    positionLabel: isGoalkeeper
      ? (basePosition ?? detailedPosition ?? t('common.unknown'))
      : [basePosition, detailedPosition].filter(Boolean).join(', ') || t('common.unknown'),
    resolvedPrimary,
    resolvedText,
    seasonListRef,
    seasonOptions,
    seasonStripSidePadding: stripWidth > 0 ? Math.max(8, Math.round((stripWidth - 74) / 2)) : 8,
    selectedCompetitionId,
    selectedCompetitionLabel,
    selectCompetition,
    selectSeason,
    teamDisplayName:
      playerData.team?.name && playerData.team.name !== 'undefined'
        ? playerData.team.name
        : t('common.unknown'),
    teamLogoUri,
  };
}
