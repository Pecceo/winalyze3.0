import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, Cake, ChevronDown, FileText, Home, Ruler } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type ColorValue } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { calculateAge, translateDetailedPosition, translatePosition } from '@/app/player/utils';
import { Text, useAppTheme } from '@/core/theme';
import { t } from '@/src/core/i18n';
import { isHttpUrl } from '@/src/shared/utils/url';

import { pd } from './i18n/register';
import { usePlayerContext } from './PlayerContext';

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

const yearOf = (value?: string | null): number | null => {
  if (!value) return null;
  const year = new Date(value).getFullYear();
  return Number.isFinite(year) ? year : null;
};

export function PlayerHeader() {
  const context = usePlayerContext();
  const playerData = context?.playerData;
  const competitionOptions = context?.competitionOptions ?? [];
  const selectedCompetitionId = context?.selectedCompetitionId ?? null;
  const canSelectCompetition = competitionOptions.length > 0;
  const [competitionModalVisible, setCompetitionModalVisible] = useState(false);
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  const displayName = useMemo(() => {
    const name = playerData?.display_name;
    return name && name !== 'undefined' ? name : t('common.unknown');
  }, [playerData?.display_name]);
  const portraitUri = useMemo(() => {
    const imagePath = playerData?.image_path ?? undefined;
    if (imagePath && isHttpUrl(imagePath)) return imagePath;
    return undefined;
  }, [playerData?.image_path]);
  const teamLogoUri = useMemo(() => {
    const logo = playerData?.team?.logo ?? undefined;
    if (logo && isHttpUrl(logo)) return logo;
    return undefined;
  }, [playerData?.team?.logo]);
  const countryFlagUri = useMemo(() => {
    const flag = playerData?.country?.flag_image ?? undefined;
    if (flag && isHttpUrl(flag)) return flag;
    return undefined;
  }, [playerData?.country?.flag_image]);
  const resolvedPrimary = useMemo(
    () => normalizeHexColor(playerData?.team?.primaryColor),
    [playerData?.team?.primaryColor],
  );
  const resolvedText = useMemo(
    () => normalizeHexColor(playerData?.team?.textColor),
    [playerData?.team?.textColor],
  );
  const basePositionLabel = playerData?.position?.name
    ? translatePosition(playerData.position?.name)
    : null;
  const detailedPositionLabel = playerData?.detailed_position?.name
    ? translateDetailedPosition(playerData.detailed_position?.name)
    : null;
  const selectedCompetitionLabel = useMemo(() => {
    if (selectedCompetitionId === null) {
      return pd('header.competitionAll', 'Tutte le competizioni');
    }
    const selected =
      competitionOptions.find((option) => option.leagueId === selectedCompetitionId) ?? null;
    return selected?.leagueName ?? pd('header.competitionAll', 'Tutte le competizioni');
  }, [competitionOptions, selectedCompetitionId]);
  const backgroundColors = useMemo<[ColorValue, ColorValue]>(() => {
    const primary = resolvedPrimary ?? theme.colors.surface;
    return [primary, primary];
  }, [resolvedPrimary, theme.colors.surface]);

  if (!playerData) {
    return null;
  }
  const textPrimary = resolvedText ?? theme.colors.textPrimary;
  const textSecondary = resolvedText ? withAlpha(resolvedText, 0.72) : theme.colors.textSecondary;
  const avatarSize = Math.round(theme.spacing['8xl']);
  const ringPadding = Math.max(2, Math.round(theme.spacing.xs / 2));
  const avatarInnerSize = avatarSize - ringPadding * 2;
  const teamBadgeLogoSize = Math.round(theme.spacing.lg);
  const flagIconSize = Math.round(theme.spacing.xl);
  const chipIconColor = withAlpha(textPrimary, 0.7);

  const isGoalkeeper =
    playerData.position?.name === 'Goalkeeper' ||
    playerData.detailed_position?.name === 'Goalkeeper';
  const positionLabel = isGoalkeeper
    ? (basePositionLabel ?? detailedPositionLabel ?? t('common.unknown'))
    : [basePositionLabel, detailedPositionLabel].filter(Boolean).join(', ') || t('common.unknown');
  const jerseyLabel =
    playerData.jersey !== null && playerData.jersey !== undefined
      ? String(playerData.jersey)
      : null;
  const teamDisplayName =
    playerData.team?.name && playerData.team?.name !== 'undefined'
      ? playerData.team?.name
      : t('common.unknown');
  const age = calculateAge(playerData.date_of_birth ?? null);
  const ageLabel = age !== null ? pd('header.age', '{{count}} anni', { count: age }) : null;
  const heightLabel = playerData.height ? `${playerData.height} cm` : null;
  const weightLabel = playerData.weight ? `${playerData.weight} kg` : null;
  const bodyLabel = [heightLabel, weightLabel].filter(Boolean).join(' · ') || null;
  const startYear = yearOf(playerData.start);
  const endYear = yearOf(playerData.end);
  const contractLabel = startYear || endYear ? `${startYear ?? '—'}–${endYear ?? '—'}` : null;

  const styles = StyleSheet.create({
    avatar: {
      alignItems: 'center',
      backgroundColor: theme.colors.white,
      borderRadius: avatarSize / 2,
      height: avatarSize,
      justifyContent: 'center',
      overflow: 'hidden',
      padding: ringPadding,
      width: avatarSize,
    },
    avatarImage: {
      borderRadius: avatarInnerSize / 2,
      height: avatarInnerSize,
      width: avatarInnerSize,
    },
    avatarWrap: { position: 'relative' },
    captainBadge: {
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      borderColor: theme.colors.warning,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      height: 22,
      justifyContent: 'center',
      position: 'absolute',
      right: -theme.spacing.xs,
      top: -theme.spacing.xs / 2,
      width: 22,
    },
    captainBadgeText: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    chip: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 5,
    },
    chipText: { color: textPrimary, fontSize: theme.fontSizes.xs },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    competitionBackdrop: {
      alignItems: 'center',
      backgroundColor: withAlpha(theme.colors.black, 0.64),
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
    heroName: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
    },
    heroRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    heroText: { flex: 1, minWidth: 0 },
    iconButton: { margin: 0 },
    jerseyBadge: {
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      borderColor: resolvedPrimary ?? theme.colors.borderStrong,
      borderRadius: theme.radius.sm,
      borderWidth: 2,
      bottom: -theme.spacing.xs / 2,
      height: 26,
      justifyContent: 'center',
      minWidth: 26,
      paddingHorizontal: 5,
      position: 'absolute',
      right: -theme.spacing.xs,
    },
    jerseyBadgeText: {
      color: theme.colors.white,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    roleChip: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      flexShrink: 1,
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 4,
    },
    roleRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.sm,
    },
    roleText: {
      color: textPrimary,
      flexShrink: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    teamLogo: {
      borderRadius: Math.round(teamBadgeLogoSize / 2),
      height: teamBadgeLogoSize,
      width: teamBadgeLogoSize,
    },
    teamName: { color: textSecondary, fontSize: theme.fontSizes.xs },
    teamRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      marginTop: theme.spacing.sm,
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
            accessibilityLabel={pd('header.back', 'Indietro')}
            style={styles.iconButton}
          />
          <View style={styles.competitionPillWrap}>
            <Pressable
              disabled={!canSelectCompetition}
              onPress={() => setCompetitionModalVisible(true)}
              accessibilityRole="button"
              accessibilityHint={pd('header.selectCompetition', 'Seleziona competizione')}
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
            accessibilityLabel={pd('header.home', 'Home')}
            style={styles.iconButton}
          />
        </View>

        <View style={styles.heroRow}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              {portraitUri ? (
                <Image
                  source={{ uri: portraitUri }}
                  style={styles.avatarImage}
                  contentFit="cover"
                />
              ) : null}
            </View>
            {jerseyLabel ? (
              <View style={styles.jerseyBadge}>
                <Text style={styles.jerseyBadgeText}>{jerseyLabel}</Text>
              </View>
            ) : null}
            {playerData.captain ? (
              <View style={styles.captainBadge}>
                <Text style={styles.captainBadgeText}>C</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroName} numberOfLines={1} adjustsFontSizeToFit>
              {displayName}
            </Text>
            <View style={styles.roleRow}>
              <View style={styles.roleChip}>
                <Text style={styles.roleText} numberOfLines={1}>
                  {positionLabel}
                </Text>
              </View>
              {countryFlagUri ? (
                <Image
                  source={{ uri: countryFlagUri }}
                  style={styles.countryFlag}
                  contentFit="cover"
                />
              ) : null}
            </View>
            <View style={styles.teamRow}>
              {teamLogoUri ? (
                <Image source={{ uri: teamLogoUri }} style={styles.teamLogo} contentFit="cover" />
              ) : null}
              <Text style={styles.teamName} numberOfLines={1}>
                {teamDisplayName}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.chipsRow}>
          {ageLabel ? (
            <View style={styles.chip}>
              <Cake size={15} color={chipIconColor} />
              <Text style={styles.chipText}>{ageLabel}</Text>
            </View>
          ) : null}
          {bodyLabel ? (
            <View style={styles.chip}>
              <Ruler size={15} color={chipIconColor} />
              <Text style={styles.chipText}>{bodyLabel}</Text>
            </View>
          ) : null}
          {contractLabel ? (
            <View
              style={styles.chip}
              accessibilityLabel={`${pd('header.contract', 'Contratto')} ${contractLabel}`}
            >
              <FileText size={15} color={chipIconColor} />
              <Text style={styles.chipText}>{contractLabel}</Text>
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
              {pd('header.selectCompetition', 'Seleziona competizione')}
            </Text>
            <ScrollView contentContainerStyle={styles.competitionList}>
              <Pressable
                onPress={() => {
                  context?.setSelectedCompetitionId(null);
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
                  {pd('header.competitionAll', 'Tutte le competizioni')}
                </Text>
              </Pressable>

              {competitionOptions.map((option) => {
                const selected = selectedCompetitionId === option.leagueId;
                return (
                  <Pressable
                    key={String(option.leagueId)}
                    onPress={() => {
                      context?.setSelectedCompetitionId(option.leagueId);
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
