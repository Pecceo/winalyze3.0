import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Building2,
  Calendar,
  ChevronDown,
  Home,
  MapPin,
  Trophy,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type ColorValue } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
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
  const canSelectCompetition = competitionOptions.length > 0;
  const [competitionModalVisible, setCompetitionModalVisible] = useState(false);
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
  const selectedCompetition = useMemo(() => {
    if (selectedCompetitionId === null) {
      return null;
    }
    return competitionOptions.find((option) => option.leagueId === selectedCompetitionId) ?? null;
  }, [competitionOptions, selectedCompetitionId]);
  const selectedCompetitionLabel = useMemo(() => {
    if (selectedCompetitionId === null) {
      return td('header.competitionAll', 'Tutte le competizioni');
    }
    return selectedCompetition?.leagueName ?? td('header.competitionAll', 'Tutte le competizioni');
  }, [selectedCompetition, selectedCompetitionId]);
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
      alignItems: 'center',
      backgroundColor: TEAM_HEADER_BACKDROP,
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xl,
    },
    competitionList: { paddingBottom: theme.spacing.md, paddingTop: theme.spacing.xs },
    competitionModalCard: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      maxHeight: '70%',
      width: '100%',
    },
    competitionModalTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.md,
    },
    competitionOption: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm },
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
    competitionPillText: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    competitionPillWrap: { alignItems: 'center', flex: 1, minWidth: 0 },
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
              {td('header.selectCompetition', 'Seleziona competizione')}
            </Text>
            <ScrollView contentContainerStyle={styles.competitionList}>
              <Pressable
                onPress={() => {
                  team?.setSelectedCompetitionId(null);
                  setCompetitionModalVisible(false);
                }}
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
                  {td('header.competitionAll', 'Tutte le competizioni')}
                </Text>
              </Pressable>

              {competitionOptions.map((option) => {
                const selected = selectedCompetitionId === option.leagueId;
                return (
                  <Pressable
                    key={String(option.leagueId)}
                    onPress={() => {
                      team?.setSelectedCompetitionId(option.leagueId);
                      setCompetitionModalVisible(false);
                    }}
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
