import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, Cake, Check, ChevronDown, FileText, Home, Ruler, X } from 'lucide-react-native';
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

import { calculateAge, translateDetailedPosition, translatePosition } from '@/app/player/utils';
import { Text, useAppTheme } from '@/core/theme';
import {
  getPlayerSeasonOptions,
  getPlayerSeasonKey,
  resolvePlayerSeasonKey,
  type PlayerCompetitionOption,
} from '@/modules/player/common/competitionScope';
import { Image } from '@/shared/components/SafeImage';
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

type SeasonOptionLayout = {
  width: number;
  x: number;
};

export function PlayerHeader() {
  const context = usePlayerContext();
  const playerData = context?.playerData;
  const competitionOptions = context?.competitionOptions ?? [];
  const selectedCompetitionId = context?.selectedCompetitionId ?? null;
  const selectedSeasonKey = context?.selectedSeasonKey ?? null;
  const canSelectCompetition = competitionOptions.length > 0;
  const [competitionModalVisible, setCompetitionModalVisible] = useState(false);
  const [seasonStripWidth, setSeasonStripWidth] = useState(0);
  const [seasonContentWidth, setSeasonContentWidth] = useState(0);
  const [seasonLayoutVersion, setSeasonLayoutVersion] = useState(0);
  const [portraitModalVisible, setPortraitModalVisible] = useState(false);
  const seasonStripRef = useRef<ScrollView>(null);
  const seasonOptionLayoutsRef = useRef<Record<string, SeasonOptionLayout>>({});
  const hasCenteredSeasonRef = useRef(false);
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
  const openPortraitModal = useCallback(() => {
    if (portraitUri) setPortraitModalVisible(true);
  }, [portraitUri]);
  const closePortraitModal = useCallback(() => {
    setPortraitModalVisible(false);
  }, []);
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
  const seasonOptions = useMemo(
    () =>
      getPlayerSeasonOptions({
        options: competitionOptions,
        selectedCompetitionId: null,
      }),
    [competitionOptions],
  );
  // getPlayerSeasonOptions restituisce già la stagione più recente per prima. Invertirla qui
  // farebbe dipendere l'header da un ordine opposto al contratto del dominio.
  const displayedSeasonOptions = seasonOptions;
  const seasonStripOrderKey = useMemo(
    () => displayedSeasonOptions.map((option) => option.key).join('|'),
    [displayedSeasonOptions],
  );
  const effectiveSeasonKey = useMemo(
    () =>
      resolvePlayerSeasonKey({
        options: competitionOptions,
        selectedCompetitionId: null,
        selectedSeasonKey,
      }),
    [competitionOptions, selectedSeasonKey],
  );
  const competitionChoices = useMemo(() => {
    const seen = new Set<number>();
    const out: PlayerCompetitionOption[] = [];
    for (const option of competitionOptions) {
      if (effectiveSeasonKey && getPlayerSeasonKey(option) !== effectiveSeasonKey) continue;
      if (seen.has(option.leagueId)) continue;
      seen.add(option.leagueId);
      out.push(option);
    }
    return out;
  }, [competitionOptions, effectiveSeasonKey]);
  const selectedCompetitionLabel = useMemo(() => {
    if (selectedCompetitionId === null) {
      return pd('header.competitionAllShort', 'Stagionale');
    }
    const selected = competitionChoices.find((option) => option.leagueId === selectedCompetitionId);
    return selected?.leagueName ?? pd('header.competitionAllShort', 'Stagionale');
  }, [competitionChoices, selectedCompetitionId]);
  const openCompetitionSheet = () => {
    setCompetitionModalVisible(true);
  };
  const selectSeason = (seasonKey: string) => {
    const selectedCompetitionSupportsSeason =
      selectedCompetitionId === null ||
      competitionOptions.some(
        (option) =>
          option.leagueId === selectedCompetitionId && getPlayerSeasonKey(option) === seasonKey,
      );

    if (!selectedCompetitionSupportsSeason) {
      context?.setSelectedCompetitionId(null);
    }
    context?.setSelectedSeasonKey(seasonKey);
  };
  const selectCompetition = (leagueId: number | null) => {
    context?.setSelectedCompetitionId(leagueId);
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
  const seasonOptionMinWidth = 74;
  const seasonStripSidePadding =
    seasonStripWidth > 0
      ? Math.max(theme.spacing.sm, Math.round((seasonStripWidth - seasonOptionMinWidth) / 2))
      : theme.spacing.sm;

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
    avatarButton: { borderRadius: avatarSize / 2 },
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
      alignItems: 'stretch',
      backgroundColor: withAlpha(theme.colors.black, 0.64),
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
    competitionPillWrap: {
      alignItems: 'center',
      flex: 1,
      gap: 2,
      minWidth: 0,
    },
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
    imageViewerBackdrop: {
      backgroundColor: theme.colors.black,
      flex: 1,
    },
    imageViewerClose: {
      backgroundColor: withAlpha(theme.colors.white, 0.12),
      margin: 0,
      position: 'absolute',
      right: theme.spacing.md,
      top: insets.top + theme.spacing.md,
      zIndex: 2,
    },
    imageViewerContent: {
      alignItems: 'center',
      flexGrow: 1,
      justifyContent: 'center',
      padding: theme.spacing.lg,
    },
    imageViewerFrame: {
      aspectRatio: 1,
      maxWidth: 560,
      width: '100%',
    },
    imageViewerImage: {
      height: '100%',
      width: '100%',
    },
    imageViewerScroll: { flex: 1 },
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
            <Text style={styles.competitionPillLabel} numberOfLines={1}>
              {pd('header.competition', 'Competizione')}
            </Text>
            <Pressable
              disabled={!canSelectCompetition}
              onPress={openCompetitionSheet}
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
                  accessibilityLabel={`${pd('header.season', 'Stagione')} ${option.label}`}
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
          <View style={styles.avatarWrap}>
            <Pressable
              accessibilityRole={portraitUri ? 'imagebutton' : 'image'}
              accessibilityLabel={pd('header.openPortrait', 'Apri foto giocatore')}
              disabled={!portraitUri}
              onPress={openPortraitModal}
              style={styles.avatarButton}
            >
              <View style={styles.avatar}>
                {portraitUri ? (
                  <Image
                    source={{ uri: portraitUri }}
                    style={styles.avatarImage}
                    contentFit="cover"
                  />
                ) : null}
              </View>
            </Pressable>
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
              {pd('header.competition', 'Competizione')}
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
                  {pd('header.competitionAllShort', 'Stagionale')}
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

      <Modal
        visible={portraitModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closePortraitModal}
      >
        <View style={styles.imageViewerBackdrop}>
          <IconButton
            icon={({ size, color }: { size: number; color: string }) => (
              <X size={size} color={color} />
            )}
            size={24}
            iconColor={theme.colors.white}
            onPress={closePortraitModal}
            accessibilityLabel={pd('header.closePortrait', 'Chiudi foto giocatore')}
            style={styles.imageViewerClose}
          />
          <ScrollView
            centerContent
            maximumZoomScale={4}
            minimumZoomScale={1}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            style={styles.imageViewerScroll}
            contentContainerStyle={styles.imageViewerContent}
          >
            {portraitUri ? (
              <View style={styles.imageViewerFrame}>
                <Image
                  source={{ uri: portraitUri }}
                  style={styles.imageViewerImage}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              </View>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
