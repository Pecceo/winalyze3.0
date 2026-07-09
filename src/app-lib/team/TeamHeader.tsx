import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  Home,
  MapPin,
  Trophy,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ColorValue,
  type LayoutChangeEvent,
} from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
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
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const TEAM_HEADER_BACKDROP = 'rgba(0, 0, 0, 0.64)';

type SeasonOptionLayout = {
  width: number;
  x: number;
};

const formatCapacity = (value?: number | null): string | null => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return numeric.toLocaleString('it-IT');
};

export function TeamHeader() {
  const team = useTeamContext();
  const teamData = team?.teamData;
  const competitionOptions = team?.competitionOptions ?? [];
  const selectedCompetitionId = team?.selectedCompetitionId ?? null;
  const selectedSeasonKey = team?.selectedSeasonKey ?? null;
  const canSelectCompetition = competitionOptions.length > 0;
  const [competitionModalVisible, setCompetitionModalVisible] = useState(false);
  const [seasonStripWidth, setSeasonStripWidth] = useState(0);
  const [seasonContentWidth, setSeasonContentWidth] = useState(0);
  const [seasonLayoutVersion, setSeasonLayoutVersion] = useState(0);
  const seasonStripRef = useRef<ScrollView>(null);
  const seasonOptionLayoutsRef = useRef<Record<string, SeasonOptionLayout>>({});
  const hasCenteredSeasonRef = useRef(false);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const displayName = useMemo(() => {
    const name = teamData?.name;
    return name && name !== 'undefined' ? name : t('common.unknown');
  }, [teamData?.name]);
  const logoUri = useMemo(() => {
    const logo = teamData?.logo ?? undefined;
    if (logo && isHttpUrl(logo)) return logo;
    return undefined;
  }, [teamData?.logo]);
  const countryFlagUri = useMemo(() => {
    const flag = teamData?.country?.flag_image ?? undefined;
    if (flag && isHttpUrl(flag)) return flag;
    return undefined;
  }, [teamData?.country?.flag_image]);
  const resolvedPrimary = useMemo(
    () => normalizeHexColor(teamData?.primaryColor),
    [teamData?.primaryColor],
  );
  const resolvedText = useMemo(() => normalizeHexColor(teamData?.textColor), [teamData?.textColor]);
  const seasonOptions = useMemo(
    () =>
      getTeamSeasonOptions({
        options: competitionOptions,
        selectedCompetitionId: null,
      }),
    [competitionOptions],
  );
  const displayedSeasonOptions = useMemo(() => [...seasonOptions].reverse(), [seasonOptions]);
  const seasonStripOrderKey = useMemo(
    () => displayedSeasonOptions.map((option) => option.key).join('|'),
    [displayedSeasonOptions],
  );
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
    const out: typeof competitionOptions = [];
    for (const option of competitionOptions) {
      if (effectiveSeasonKey && getTeamSeasonKey(option) !== effectiveSeasonKey) continue;
      if (seen.has(option.leagueId)) continue;
      seen.add(option.leagueId);
      out.push(option);
    }
    return out;
  }, [competitionOptions, effectiveSeasonKey]);
  const selectedCompetition = useMemo(() => {
    if (selectedCompetitionId === null) {
      return null;
    }
    return competitionChoices.find((option) => option.leagueId === selectedCompetitionId) ?? null;
  }, [competitionChoices, selectedCompetitionId]);
  const selectedCompetitionLabel = useMemo(() => {
    if (selectedCompetitionId === null) {
      return td('header.competitionAllShort', 'Stagionale');
    }
    return selectedCompetition?.leagueName ?? td('header.competitionAllShort', 'Stagionale');
  }, [selectedCompetition, selectedCompetitionId]);
  const selectSeason = (seasonKey: string) => {
    const selectedCompetitionSupportsSeason =
      selectedCompetitionId === null ||
      competitionOptions.some(
        (option) =>
          option.leagueId === selectedCompetitionId && getTeamSeasonKey(option) === seasonKey,
      );

    if (!selectedCompetitionSupportsSeason) {
      team?.setSelectedCompetitionId(null);
    }
    team?.setSelectedSeasonKey(seasonKey);
  };
  const selectCompetition = (leagueId: number | null) => {
    team?.setSelectedCompetitionId(leagueId);
    setCompetitionModalVisible(false);
  };
  const centerSelectedSeason = useCallback(
    (animated: boolean) => {
      if (!effectiveSeasonKey || seasonStripWidth <= 0 || seasonContentWidth <= 0) {
        return false;
      }

      const layout = seasonOptionLayoutsRef.current[effectiveSeasonKey];
      if (!layout) return false;

      const maxX = Math.max(0, seasonContentWidth - seasonStripWidth);
      const targetX = Math.min(
        maxX,
        Math.max(0, layout.x + layout.width / 2 - seasonStripWidth / 2),
      );

      seasonStripRef.current?.scrollTo({ x: targetX, y: 0, animated });
      return true;
    },
    [effectiveSeasonKey, seasonContentWidth, seasonStripWidth],
  );
  const handleSeasonStripLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    setSeasonStripWidth((current) => (Math.abs(current - nextWidth) < 1 ? current : nextWidth));
  }, []);
  const handleSeasonOptionLayout = useCallback((key: string, event: LayoutChangeEvent) => {
    const { width, x } = event.nativeEvent.layout;
    const current = seasonOptionLayoutsRef.current[key];
    if (current && Math.abs(current.width - width) < 1 && Math.abs(current.x - x) < 1) {
      return;
    }

    seasonOptionLayoutsRef.current[key] = { width, x };
    setSeasonLayoutVersion((value) => value + 1);
  }, []);
  const handleSeasonContentSizeChange = useCallback((width: number) => {
    setSeasonContentWidth((current) => (Math.abs(current - width) < 1 ? current : width));
  }, []);

  useEffect(() => {
    if (!seasonStripOrderKey || !effectiveSeasonKey) return undefined;

    const frame = requestAnimationFrame(() => {
      const didCenter = centerSelectedSeason(hasCenteredSeasonRef.current);
      if (didCenter) {
        hasCenteredSeasonRef.current = true;
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [centerSelectedSeason, effectiveSeasonKey, seasonLayoutVersion, seasonStripOrderKey]);

  const backgroundColors = useMemo<[ColorValue, ColorValue]>(() => {
    const primary = resolvedPrimary ?? theme.colors.surface;
    return [primary, primary];
  }, [resolvedPrimary, theme.colors.surface]);

  if (!teamData) {
    return null;
  }
  const textPrimary = resolvedText ?? theme.colors.textPrimary;
  const textSecondary = resolvedText ? withAlpha(resolvedText, 0.72) : theme.colors.textSecondary;
  const skeletonBase = resolvedText ?? theme.colors.textPrimary;
  const skeletonColor = withAlpha(skeletonBase, theme.mode === 'dark' ? 0.18 : 0.12);
  const chipIconColor = withAlpha(textPrimary, 0.7);
  const logoSize = Math.round(theme.spacing['8xl']);
  const flagIconSize = Math.round(theme.spacing.xl);
  const seasonOptionMinWidth = 74;
  const seasonStripSidePadding =
    seasonStripWidth > 0
      ? Math.max(theme.spacing.sm, Math.round((seasonStripWidth - seasonOptionMinWidth) / 2))
      : theme.spacing.sm;

  const showRank =
    teamData.showLeagueRank !== false && !isDomesticCupCompetition(selectedCompetition);
  const rankPosition = showRank && teamData.leaguePosition ? Number(teamData.leaguePosition) : null;
  const rankColor =
    rankPosition === 1
      ? theme.colors.tierGold
      : rankPosition !== null && rankPosition <= 4
        ? theme.colors.success
        : null;
  const rankAccessibilityLabel =
    rankPosition !== null
      ? td('header.rankInLeague', '{{position}} in classifica {{league}}', {
          position: String(rankPosition),
          league: teamData.leagueName ?? '',
        }).trim()
      : td('header.rankUnavailable', 'Classifica non disponibile');

  const cityLabel = teamData.city?.trim() || null;
  const foundedLabel =
    teamData.founded !== null && teamData.founded !== undefined ? String(teamData.founded) : null;
  const venueName = teamData.venue_name?.trim() || null;
  const capacityLabel = formatCapacity(teamData.venue_capacity);
  const stadiumLabel = venueName
    ? capacityLabel
      ? `${venueName} · ${capacityLabel}`
      : venueName
    : null;

  const styles = StyleSheet.create({
    chip: {
      alignItems: 'center',
      backgroundColor: withAlpha(textPrimary, 0.12),
      borderColor: withAlpha(textPrimary, 0.22),
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 5,
    },
    chipText: { color: textPrimary, flexShrink: 1, fontSize: theme.fontSizes.xs },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    competitionBackdrop: {
      alignItems: 'stretch',
      backgroundColor: TEAM_HEADER_BACKDROP,
      flex: 1,
      justifyContent: 'flex-end',
    },
    competitionList: {
      paddingBottom: insets.bottom + theme.spacing.md,
      paddingTop: theme.spacing.xs,
    },
    competitionModalCard: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      borderWidth: StyleSheet.hairlineWidth,
      maxHeight: '58%',
      width: '100%',
    },
    competitionModalTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.md,
    },
    competitionOption: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    competitionOptionActive: { backgroundColor: theme.colors.surfaceAlt },
    competitionOptionText: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md },
    competitionOptionTextActive: { fontFamily: theme.fonts.semibold },
    competitionPill: {
      alignItems: 'center',
      backgroundColor: withAlpha(textPrimary, 0.16),
      borderColor: withAlpha(textPrimary, 0.36),
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      maxWidth: '100%',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 6,
    },
    competitionPillDisabled: { opacity: 0.72 },
    competitionPillLabel: {
      color: withAlpha(textPrimary, 0.72),
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    competitionPillText: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    competitionPillWrap: { alignItems: 'center', flex: 1, gap: 2, minWidth: 0 },
    countryFlag: {
      borderColor: withAlpha(textPrimary, 0.4),
      borderRadius: Math.round(flagIconSize / 2),
      borderWidth: StyleSheet.hairlineWidth,
      height: flagIconSize,
      width: flagIconSize,
    },
    headerBackground: { paddingBottom: theme.spacing.md, width: '100%' },
    headerBar: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    heroName: { color: textPrimary, fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xl },
    heroRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    heroText: { flex: 1, minWidth: 0 },
    iconButton: { margin: 0 },
    logo: { borderRadius: theme.radius.md, height: logoSize, width: logoSize },
    logoPlaceholder: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.md,
      height: logoSize,
      width: logoSize,
    },
    nameRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
    rankChip: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      marginTop: theme.spacing.sm,
      maxWidth: '100%',
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 4,
    },
    rankLeague: { color: textSecondary, flexShrink: 1, fontSize: theme.fontSizes.sm },
    rankPosition: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    seasonOption: {
      alignItems: 'center',
      backgroundColor: withAlpha(textPrimary, 0.1),
      borderColor: withAlpha(textPrimary, 0.16),
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      height: 30,
      justifyContent: 'center',
      minWidth: seasonOptionMinWidth,
      paddingHorizontal: theme.spacing.md,
    },
    seasonOptionActive: {
      backgroundColor: withAlpha(textPrimary, 0.32),
      borderColor: withAlpha(textPrimary, 0.74),
    },
    seasonOptionDisabled: { opacity: 0.56 },
    seasonOptionText: {
      color: textPrimary,
      fontSize: theme.fontSizes.xs,
    },
    seasonOptionTextActive: {
      fontFamily: theme.fonts.semibold,
    },
    seasonStrip: {
      marginBottom: theme.spacing.md,
      minHeight: 30,
    },
    seasonStripContent: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: seasonStripSidePadding,
    },
  });

  const backgroundStyle = [
    styles.headerBackground,
    resolvedPrimary ? { backgroundColor: resolvedPrimary } : null,
  ];

  const rankChipBackground = rankColor ? withAlpha(rankColor, 0.22) : withAlpha(textPrimary, 0.12);
  const rankChipBorder = rankColor ? withAlpha(rankColor, 0.5) : withAlpha(textPrimary, 0.22);

  return (
    <View>
      <LinearGradient
        colors={backgroundColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={backgroundStyle}
      >
        <View style={[styles.headerBar, { paddingTop: theme.spacing.md + insets.top }]}>
          <IconButton
            icon={({ size, color }: { size: number; color: string }) => (
              <ArrowLeft size={size} color={color} />
            )}
            size={24}
            iconColor={textPrimary}
            onPress={() => router.back()}
            accessibilityLabel={td('header.back', 'Indietro')}
            style={styles.iconButton}
          />
          <View style={styles.competitionPillWrap}>
            <Text style={styles.competitionPillLabel} numberOfLines={1}>
              {td('header.competition', 'Competizione')}
            </Text>
            <Pressable
              disabled={!canSelectCompetition}
              onPress={() => setCompetitionModalVisible(true)}
              accessibilityRole="button"
              accessibilityHint={td('header.selectCompetition', 'Seleziona competizione')}
            >
              <View
                style={[
                  styles.competitionPill,
                  !canSelectCompetition ? styles.competitionPillDisabled : null,
                ]}
              >
                <Text style={styles.competitionPillText} numberOfLines={1}>
                  {selectedCompetitionLabel}
                </Text>
                <ChevronDown size={15} color={textPrimary} />
              </View>
            </Pressable>
          </View>
          <IconButton
            icon={({ size, color }: { size: number; color: string }) => (
              <Home size={size} color={color} />
            )}
            size={24}
            iconColor={textPrimary}
            onPress={() => router.push('/')}
            accessibilityLabel={td('header.home', 'Home')}
            style={styles.iconButton}
          />
        </View>

        {seasonOptions.length > 0 ? (
          <ScrollView
            ref={seasonStripRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.seasonStrip}
            contentContainerStyle={styles.seasonStripContent}
            onContentSizeChange={handleSeasonContentSizeChange}
            onLayout={handleSeasonStripLayout}
          >
            {displayedSeasonOptions.map((option) => {
              const selected = effectiveSeasonKey === option.key;
              return (
                <Pressable
                  key={option.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${td('header.season', 'Stagione')} ${option.label}`}
                  onLayout={(event) => handleSeasonOptionLayout(option.key, event)}
                  onPress={() => selectSeason(option.key)}
                  style={[
                    styles.seasonOption,
                    selected ? styles.seasonOptionActive : null,
                    !canSelectCompetition ? styles.seasonOptionDisabled : null,
                  ]}
                  disabled={!canSelectCompetition}
                >
                  <Text
                    style={[
                      styles.seasonOptionText,
                      selected ? styles.seasonOptionTextActive : null,
                    ]}
                    numberOfLines={1}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <View style={styles.heroRow}>
          {logoUri ? (
            <Image source={{ uri: logoUri }} style={styles.logo} contentFit="contain" />
          ) : (
            <View style={styles.logoPlaceholder} />
          )}
          <View style={styles.heroText}>
            <View style={styles.nameRow}>
              <Text style={styles.heroName} numberOfLines={1} adjustsFontSizeToFit>
                {displayName}
              </Text>
              {countryFlagUri ? (
                <Image
                  source={{ uri: countryFlagUri }}
                  style={styles.countryFlag}
                  contentFit="cover"
                />
              ) : null}
            </View>
            {showRank ? (
              <View
                style={[
                  styles.rankChip,
                  { backgroundColor: rankChipBackground, borderColor: rankChipBorder },
                ]}
                accessibilityLabel={rankAccessibilityLabel}
              >
                <Trophy size={15} color={rankColor ?? chipIconColor} />
                {rankPosition !== null ? (
                  <Text numberOfLines={1}>
                    <Text style={styles.rankPosition}>{`${rankPosition}°`}</Text>
                    {teamData.leagueName ? (
                      <Text style={styles.rankLeague}>{` · ${teamData.leagueName}`}</Text>
                    ) : null}
                  </Text>
                ) : (
                  <Text style={styles.rankLeague} numberOfLines={1}>
                    {td('header.rankUnavailable', 'Classifica non disponibile')}
                  </Text>
                )}
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.chipsRow}>
          {cityLabel ? (
            <View style={styles.chip}>
              <Building2 size={15} color={chipIconColor} />
              <Text style={styles.chipText} numberOfLines={1}>
                {cityLabel}
              </Text>
            </View>
          ) : null}
          {foundedLabel ? (
            <View style={styles.chip}>
              <Calendar size={15} color={chipIconColor} />
              <Text style={styles.chipText}>{foundedLabel}</Text>
            </View>
          ) : null}
          {stadiumLabel ? (
            <View style={styles.chip}>
              <MapPin size={15} color={chipIconColor} />
              <Text style={styles.chipText} numberOfLines={1}>
                {stadiumLabel}
              </Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>

      <Modal
        visible={competitionModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setCompetitionModalVisible(false)}
      >
        <Pressable
          style={styles.competitionBackdrop}
          onPress={() => setCompetitionModalVisible(false)}
        >
          <Pressable style={styles.competitionModalCard} onPress={() => {}}>
            <Text style={styles.competitionModalTitle}>
              {td('header.competition', 'Competizione')}
            </Text>
            <ScrollView contentContainerStyle={styles.competitionList}>
              <Pressable
                onPress={() => selectCompetition(null)}
                style={[
                  styles.competitionOption,
                  selectedCompetitionId === null ? styles.competitionOptionActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.competitionOptionText,
                    selectedCompetitionId === null ? styles.competitionOptionTextActive : null,
                  ]}
                >
                  {td('header.competitionAllShort', 'Stagionale')}
                </Text>
                {selectedCompetitionId === null ? (
                  <Check size={17} color={theme.colors.info} />
                ) : null}
              </Pressable>

              {competitionChoices.map((option) => {
                const selected = selectedCompetitionId === option.leagueId;
                return (
                  <Pressable
                    key={String(option.leagueId)}
                    onPress={() => selectCompetition(option.leagueId)}
                    style={[
                      styles.competitionOption,
                      selected ? styles.competitionOptionActive : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.competitionOptionText,
                        selected ? styles.competitionOptionTextActive : null,
                      ]}
                    >
                      {option.leagueName}
                    </Text>
                    {selected ? <Check size={17} color={theme.colors.info} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
