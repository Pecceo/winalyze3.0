import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  ChevronDown,
  Home,
  Trophy,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type ColorValue } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
import { STADIUM_ICON_BLACK, STADIUM_ICON_WHITE } from '@/shared/assets/images';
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
    if (isHttpUrl(logo)) return logo as string;
    return undefined;
  }, [teamData?.logo]);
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

  if (!teamData) {
    return null;
  }
  const textPrimary = resolvedText ?? theme.colors.textPrimary;
  const textSecondary = resolvedText ? withAlpha(resolvedText, 0.72) : theme.colors.textSecondary;
  const skeletonBase = resolvedText ?? theme.colors.textPrimary;
  const skeletonColor = withAlpha(skeletonBase, theme.mode === 'dark' ? 0.18 : 0.12);
  const textHex = resolvedText?.toLowerCase();
  const useBlackIcons = textHex === '#000000';
  const iconColor = useBlackIcons ? '#000000' : '#FFFFFF';
  const stadiumIconSource = useBlackIcons ? STADIUM_ICON_BLACK : STADIUM_ICON_WHITE;
  const backgroundColors = useMemo<[ColorValue, ColorValue]>(() => {
    const primary = resolvedPrimary ?? theme.colors.surface;
    return [primary, primary];
  }, [resolvedPrimary, theme.colors.surface]);
  const logoSize = Math.round(theme.spacing['8xl']);
  const metaIconSize = Math.round(theme.fontSizes.lg);
  const stadiumIconSize = Math.round(theme.spacing['2xl']);
  const foundedIconSize = Math.round(theme.fontSizes.xl);
  const shouldShowRankLabel =
    teamData.showLeagueRank !== false && !isDomesticCupCompetition(selectedCompetition);
  const rankLabel = shouldShowRankLabel
    ? teamData.leaguePosition
      ? td('header.rankInLeague', '{{position}} in classifica {{league}}', {
          position: String(teamData.leaguePosition),
          league: teamData.leagueName ?? '',
        }).trim()
      : td('header.rankUnavailable', 'Classifica non disponibile')
    : null;
  const cityLabel = teamData.city || td('header.cityUnavailable', 'N/A');
  const stadiumLabel = teamData.venue_name || td('header.stadiumUnavailable', 'N/A');
  const foundedLabel =
    teamData.founded !== null && teamData.founded !== undefined
      ? String(teamData.founded)
      : td('header.foundedUnavailable', 'N/A');
  const styles = StyleSheet.create({
    competitionBackdrop: {
      alignItems: 'center',
      backgroundColor: TEAM_HEADER_BACKDROP,
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xl,
    },
    competitionList: {
      paddingBottom: theme.spacing.md,
      paddingTop: theme.spacing.xs,
    },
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
    competitionOption: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    competitionOptionActive: {
      backgroundColor: theme.colors.surfaceAlt,
    },
    competitionOptionText: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.md,
    },
    competitionOptionTextActive: {
      fontFamily: theme.fonts.semibold,
    },
    competitionPill: {
      alignItems: 'center',
      alignSelf: 'center',
      backgroundColor: withAlpha(textPrimary, 0.14),
      borderColor: withAlpha(textPrimary, 0.36),
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      marginTop: 2,
      maxWidth: '100%',
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 4,
    },
    competitionPillDisabled: {
      opacity: 0.72,
    },
    competitionPillText: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    headerBackground: {
      paddingBottom: theme.spacing.sm,
      width: '100%',
    },
    headerBar: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
    },
    headerBarTitle: {
      color: textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.lg,
      textAlign: 'center',
    },
    headerBarTitleWrap: {
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
    },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.sm,
      paddingTop: 0,
    },
    headerText: {
      flex: 1,
      marginLeft: theme.spacing.md,
    },
    headerTitlePressable: {
      alignItems: 'center',
      minWidth: 0,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: 2,
    },
    iconButton: { margin: 0 },
    logo: {
      borderRadius: theme.radius.md,
      height: logoSize,
      width: logoSize,
    },
    logoPlaceholder: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.md,
      height: logoSize,
      width: logoSize,
    },
    metaIconWrap: { marginRight: theme.spacing.xs },
    metaRow: { alignItems: 'center', flexDirection: 'row', marginTop: theme.spacing.xs },
    metaText: { color: textSecondary, fontSize: theme.fontSizes.sm },
    rankText: { color: textSecondary, fontSize: theme.fontSizes.sm },
    stadiumIcon: {
      height: stadiumIconSize,
      marginBottom: theme.spacing.xs,
      width: stadiumIconSize,
    },
  });
  const backgroundStyle = [
    styles.headerBackground,
    resolvedPrimary ? { backgroundColor: resolvedPrimary } : null,
  ];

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
          <View style={styles.headerBarTitleWrap}>
            <Pressable
              disabled={!canSelectCompetition}
              onPress={() => setCompetitionModalVisible(true)}
              style={styles.headerTitlePressable}
              accessibilityRole="button"
              accessibilityHint={td('header.selectCompetition', 'Seleziona competizione')}
            >
              <Text style={styles.headerBarTitle} numberOfLines={1}>
                {displayName}
              </Text>
              <View
                style={[
                  styles.competitionPill,
                  !canSelectCompetition ? styles.competitionPillDisabled : null,
                ]}
              >
                <Text style={styles.competitionPillText} numberOfLines={1}>
                  {selectedCompetitionLabel}
                </Text>
                <ChevronDown size={14} color={textPrimary} />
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

        <View style={styles.headerRow}>
          {logoUri ? (
            <Image source={{ uri: logoUri }} style={styles.logo} contentFit="cover" />
          ) : (
            <View style={styles.logoPlaceholder} />
          )}
          <View style={styles.headerText}>
            {rankLabel ? (
              <View style={styles.metaRow}>
                <View style={styles.metaIconWrap}>
                  <Trophy size={metaIconSize} color={iconColor} />
                </View>
                <Text style={styles.rankText} numberOfLines={2}>
                  {rankLabel}
                </Text>
              </View>
            ) : null}
            <View style={styles.metaRow}>
              <View style={styles.metaIconWrap}>
                <Building2 size={metaIconSize} color={iconColor} />
              </View>
              <Text style={styles.metaText} numberOfLines={1}>
                {cityLabel}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <View style={styles.metaIconWrap}>
                <CalendarClock size={foundedIconSize} color={iconColor} />
              </View>
              <Text style={styles.metaText} numberOfLines={1}>
                {foundedLabel}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Image
                source={stadiumIconSource}
                style={[styles.stadiumIcon, styles.metaIconWrap]}
                contentFit="contain"
              />
              <Text style={styles.metaText} numberOfLines={2}>
                {stadiumLabel}
              </Text>
            </View>
          </View>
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
