// File: src/app-lib/league/LeagueHeader.tsx
// Descrizione: Header bold-hero del dominio league: brand colors, hero logo+nome,
//   avanzamento stagione (giornata + barra) e chip navigabili (capolista, capocannoniere,
//   gol/partita, squadre). Coerente con TeamHeader/PlayerHeader.

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowLeft,
  BarChart3,
  CalendarRange,
  Check,
  ChevronDown,
  Goal,
  Home,
  Trophy,
  Users,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
import { getLocale, t } from '@/src/core/i18n';
import { ld } from '@/src/modules/leagues/detail/i18n/register';
import { translateCountryNameByLocale } from '@/src/shared/i18n/country';
import { isHttpUrl } from '@/src/shared/utils/url';

import { useLeagueContext } from './LeagueContext';

const LEAGUE_LOGO_BG = 'rgba(255, 255, 255, 0.94)';
const MODAL_BACKDROP = 'rgba(0, 0, 0, 0.58)';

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

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function LeagueHeader() {
  const context = useLeagueContext();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const [seasonPickerVisible, setSeasonPickerVisible] = useState(false);

  const data = context?.leagueData ?? null;
  const loading = context?.loading ?? false;
  const error = context?.error ?? null;
  const seasonOptions = context?.seasonOptions ?? [];
  const seasonLoading = context?.seasonLoading ?? false;
  const canChooseSeason = seasonOptions.length > 1 && typeof context?.selectSeason === 'function';

  const resolvedBackground = useMemo(
    () => normalizeHexColor(data?.backgroundColor),
    [data?.backgroundColor],
  );
  const resolvedText = useMemo(() => normalizeHexColor(data?.textColor), [data?.textColor]);

  const leagueLogoUri = useMemo(
    () => (isHttpUrl(data?.logo ?? undefined) ? (data?.logo as string) : undefined),
    [data?.logo],
  );
  const flagUri = useMemo(
    () => (isHttpUrl(data?.countryFlag ?? undefined) ? (data?.countryFlag as string) : undefined),
    [data?.countryFlag],
  );
  const leaderLogoUri = useMemo(
    () => (isHttpUrl(data?.leader?.logo ?? undefined) ? (data?.leader?.logo as string) : undefined),
    [data?.leader?.logo],
  );
  const scorerImageUri = useMemo(
    () =>
      isHttpUrl(data?.topScorer?.image ?? undefined)
        ? (data?.topScorer?.image as string)
        : undefined,
    [data?.topScorer?.image],
  );

  if (!context) {
    return null;
  }

  const textPrimary = resolvedText ?? theme.colors.textPrimary;
  const textSecondary = resolvedText ? withAlpha(resolvedText, 0.72) : theme.colors.textSecondary;
  const textMuted = resolvedText ? withAlpha(resolvedText, 0.6) : theme.colors.textMuted;
  const chipIconColor = withAlpha(textPrimary, 0.72);
  const skeletonColor = withAlpha(
    resolvedText ?? theme.colors.textPrimary,
    theme.mode === 'dark' ? 0.18 : 0.12,
  );
  const backgroundColors: readonly [string, string] = resolvedBackground
    ? [resolvedBackground, resolvedBackground]
    : [theme.colors.surface, theme.colors.surfaceAlt];

  const logoSize = Math.round(theme.spacing['8xl']);
  const flagSize = Math.round(theme.spacing.md);
  const miniSize = 16;

  const displayName = data?.name && data.name !== 'undefined' ? data.name : t('common.unknown');
  const locale = getLocale();
  const seasonLabel =
    data?.currentSeasonName?.trim() ||
    (typeof data?.season === 'number' ? String(data.season) : null);

  const subTypeLabel = (() => {
    switch (data?.subType) {
      case 'domestic':
        return ld('header.typeDomestic', 'Campionato');
      case 'domestic_cup':
        return ld('header.typeCup', 'Coppa');
      case 'play-offs':
        return ld('header.typePlayoffs', 'Play-off');
      default:
        return null;
    }
  })();
  const countryLine = [translateCountryNameByLocale(data?.country ?? '', locale), subTypeLabel]
    .filter(Boolean)
    .join(' · ');

  const formatShortDate = (raw?: string | null) => {
    if (!raw) return null;
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString(locale, { day: '2-digit', month: 'short' });
  };

  const isDomestic = data?.subType === 'domestic';
  const progress = data?.progress ?? null;
  const playedMatches = progress?.playedMatches ?? null;
  const totalMatches = progress?.totalMatches ?? null;
  const showProgress =
    isDomestic &&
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
  const endShort = formatShortDate(data?.endingAt);
  const startShort = formatShortDate(data?.startingAt);

  const leader = isDomestic ? (data?.leader ?? null) : null;
  const topScorer = data?.topScorer ?? null;
  const avgGoals = typeof progress?.avgGoals === 'number' ? progress.avgGoals : null;
  const teamsCount =
    isDomestic && typeof data?.teamsCount === 'number' && data.teamsCount > 0
      ? data.teamsCount
      : null;
  const datesChip = !showProgress && (startShort || endShort);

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
    chipStrong: { fontFamily: theme.fonts.bold },
    chipText: { color: textPrimary, flexShrink: 1, fontSize: theme.fontSizes.xs },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    countryFlag: {
      borderColor: withAlpha(textPrimary, 0.4),
      borderRadius: Math.round(flagSize / 2),
      borderWidth: StyleSheet.hairlineWidth,
      height: flagSize,
      width: flagSize,
    },
    countryRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      marginTop: 3,
    },
    countryText: { color: textSecondary, fontSize: theme.fontSizes.sm },
    errorText: { color: textMuted, fontSize: theme.fontSizes.xs },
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
    logo: { height: logoSize - 12, width: logoSize - 12 },
    logoWrap: {
      alignItems: 'center',
      backgroundColor: LEAGUE_LOGO_BG,
      borderRadius: theme.radius.lg,
      height: logoSize,
      justifyContent: 'center',
      width: logoSize,
    },
    logoWrapSkeleton: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.lg,
      height: logoSize,
      width: logoSize,
    },
    miniLogo: { borderRadius: 4, height: miniSize, width: miniSize },
    miniPhoto: {
      backgroundColor: LEAGUE_LOGO_BG,
      borderRadius: miniSize / 2,
      height: miniSize,
      width: miniSize,
    },
    progressBlock: {
      marginTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    progressDetail: { color: textMuted, fontSize: theme.fontSizes.xs },
    progressFill: {
      backgroundColor: textPrimary,
      borderRadius: theme.radius.pill,
      height: '100%',
    },
    progressLabel: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    progressLabelRow: {
      alignItems: 'baseline',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 5,
    },
    progressTrack: {
      backgroundColor: withAlpha(textPrimary, 0.18),
      borderRadius: theme.radius.pill,
      height: 6,
      overflow: 'hidden',
      width: '100%',
    },
    seasonBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: MODAL_BACKDROP,
    },
    seasonList: { gap: theme.spacing.xs, padding: theme.spacing.sm },
    seasonListScroll: { maxHeight: 336 },
    seasonModalHeader: {
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      justifyContent: 'space-between',
      minHeight: 48,
      paddingLeft: theme.spacing.md,
    },
    seasonModalPanel: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      maxWidth: 360,
      overflow: 'hidden',
      width: '84%',
    },
    seasonModalRoot: {
      alignItems: 'center',
      flex: 1,
      justifyContent: 'center',
      padding: theme.spacing.lg,
    },
    seasonModalTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    seasonOption: {
      alignItems: 'center',
      borderColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      justifyContent: 'space-between',
      minHeight: 44,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    seasonOptionPressed: { opacity: 0.7 },
    seasonOptionSelected: {
      backgroundColor: withAlpha(theme.colors.accent, 0.12),
      borderColor: withAlpha(theme.colors.accent, 0.45),
    },
    seasonOptionText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
    },
    seasonOptionTextSelected: { color: theme.colors.accent, fontFamily: theme.fonts.semibold },
    seasonPill: {
      alignItems: 'center',
      backgroundColor: withAlpha(textPrimary, 0.14),
      borderColor: withAlpha(textPrimary, 0.28),
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 4,
    },
    seasonPillPressed: { opacity: 0.72 },
    seasonPillText: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    skeletonLine: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.pill,
      height: Math.max(9, Math.round(theme.fontSizes.xs)),
      marginTop: theme.spacing.xs,
      width: Math.round(theme.spacing['7xl'] * 2),
    },
    skeletonLineShort: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.pill,
      height: Math.max(9, Math.round(theme.fontSizes.xs)),
      marginTop: theme.spacing.xs,
      width: Math.round(theme.spacing['6xl'] * 2),
    },
    statusRow: { marginTop: theme.spacing.sm, paddingHorizontal: theme.spacing.md },
  });

  const backgroundStyle = [
    styles.headerBackground,
    resolvedBackground ? { backgroundColor: resolvedBackground } : null,
  ];

  const matchdayLabel = seasonEnded
    ? ld('header.seasonEnded', 'Stagione conclusa')
    : ld('header.matchday', 'Giornata {{current}} di {{total}}', {
        current: String(progress?.currentRound ?? ''),
        total: String(progress?.totalRounds ?? ''),
      });
  const progressDetailParts: string[] = [];
  if (showProgress) {
    progressDetailParts.push(
      ld('header.matches', '{{played}}/{{total}} partite', {
        played: String(playedMatches),
        total: String(totalMatches),
      }),
    );
    if (!seasonEnded && endShort) {
      progressDetailParts.push(ld('header.endsOn', 'fine {{date}}', { date: endShort }));
    }
  }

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
            accessibilityLabel={ld('header.back', 'Indietro')}
            style={styles.iconButton}
          />
          {seasonLabel ? (
            canChooseSeason ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={ld('header.selectSeason', 'Seleziona stagione')}
                accessibilityState={{ disabled: seasonLoading, expanded: seasonPickerVisible }}
                disabled={seasonLoading}
                onPress={() => setSeasonPickerVisible(true)}
                style={({ pressed }) => [styles.seasonPill, pressed && styles.seasonPillPressed]}
                testID="league-header-season"
              >
                <Text style={styles.seasonPillText} numberOfLines={1}>
                  {seasonLabel}
                </Text>
                <ChevronDown size={13} color={textPrimary} />
              </Pressable>
            ) : (
              <View style={styles.seasonPill}>
                <Text style={styles.seasonPillText} numberOfLines={1}>
                  {seasonLabel}
                </Text>
              </View>
            )
          ) : null}
          <IconButton
            icon={({ size, color }: { size: number; color: string }) => (
              <Home size={size} color={color} />
            )}
            size={24}
            iconColor={textPrimary}
            onPress={() => router.push('/')}
            accessibilityLabel={ld('header.home', 'Home')}
            style={styles.iconButton}
          />
        </View>

        <View style={styles.heroRow}>
          {loading ? (
            <View style={styles.logoWrapSkeleton} />
          ) : (
            <View style={styles.logoWrap}>
              {leagueLogoUri ? (
                <Image source={{ uri: leagueLogoUri }} style={styles.logo} contentFit="contain" />
              ) : null}
            </View>
          )}
          <View style={styles.heroText}>
            {loading ? (
              <>
                <View style={styles.skeletonLine} />
                <View style={styles.skeletonLineShort} />
              </>
            ) : (
              <>
                <Text style={styles.heroName} numberOfLines={1} adjustsFontSizeToFit>
                  {displayName}
                </Text>
                <View style={styles.countryRow}>
                  {flagUri ? (
                    <Image
                      source={{ uri: flagUri }}
                      style={styles.countryFlag}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  ) : null}
                  <Text style={styles.countryText} numberOfLines={1}>
                    {countryLine}
                  </Text>
                </View>
              </>
            )}
          </View>
        </View>

        {!loading && showProgress ? (
          <View style={styles.progressBlock}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>{matchdayLabel}</Text>
              {progressDetailParts.length > 0 ? (
                <Text style={styles.progressDetail} numberOfLines={1}>
                  {progressDetailParts.join(' · ')}
                </Text>
              ) : null}
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${Math.round(progressRatio * 100)}%` }]}
              />
            </View>
          </View>
        ) : null}

        {!loading ? (
          <View style={styles.chipsRow}>
            {leader?.teamId ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={ld('header.leader', 'Capolista')}
                onPress={() => router.push(`/team/${leader.teamId}`)}
                style={styles.chip}
                testID="league-header-leader"
              >
                <Trophy size={13} color={theme.colors.warning} />
                {leaderLogoUri ? (
                  <Image
                    source={{ uri: leaderLogoUri }}
                    style={styles.miniLogo}
                    contentFit="contain"
                  />
                ) : null}
                <Text style={styles.chipText} numberOfLines={1}>
                  {leader.name}
                  {typeof leader.points === 'number' ? (
                    <Text
                      style={styles.chipStrong}
                    >{` · ${leader.points} ${ld('header.points', 'pt')}`}</Text>
                  ) : null}
                </Text>
              </Pressable>
            ) : null}

            {topScorer?.playerId ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={ld('header.topScorer', 'Capocannoniere')}
                onPress={() => router.push(`/player/${topScorer.playerId}`)}
                style={styles.chip}
                testID="league-header-scorer"
              >
                <Goal size={13} color={chipIconColor} />
                {scorerImageUri ? (
                  <Image
                    source={{ uri: scorerImageUri }}
                    style={styles.miniPhoto}
                    contentFit="cover"
                  />
                ) : null}
                <Text style={styles.chipText} numberOfLines={1}>
                  {topScorer.name}
                  {typeof topScorer.goals === 'number' ? (
                    <Text
                      style={styles.chipStrong}
                    >{` · ${topScorer.goals} ${ld('header.goals', 'gol')}`}</Text>
                  ) : null}
                </Text>
              </Pressable>
            ) : null}

            {avgGoals !== null ? (
              <View style={styles.chip} testID="league-header-avg-goals">
                <BarChart3 size={13} color={chipIconColor} />
                <Text style={styles.chipText}>
                  <Text style={styles.chipStrong}>{avgGoals.toFixed(2)}</Text>
                  {` ${ld('header.goalsPerMatch', 'gol/partita')}`}
                </Text>
              </View>
            ) : null}

            {teamsCount !== null ? (
              <View style={styles.chip} testID="league-header-teams">
                <Users size={13} color={chipIconColor} />
                <Text style={styles.chipText}>
                  <Text style={styles.chipStrong}>{teamsCount}</Text>
                  {` ${ld('header.teams', 'squadre')}`}
                </Text>
              </View>
            ) : null}

            {datesChip ? (
              <View style={styles.chip} testID="league-header-dates">
                <CalendarRange size={13} color={chipIconColor} />
                <Text style={styles.chipText} numberOfLines={1}>
                  {[startShort, endShort].filter(Boolean).join(' – ')}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {!!error && !loading && (
          <View style={styles.statusRow}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </LinearGradient>

      <Modal
        animationType="fade"
        onRequestClose={() => setSeasonPickerVisible(false)}
        statusBarTranslucent
        transparent
        visible={seasonPickerVisible}
      >
        <View style={styles.seasonModalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close', 'Chiudi')}
            onPress={() => setSeasonPickerVisible(false)}
            style={styles.seasonBackdrop}
            testID="league-header-season-backdrop"
          />
          <View style={styles.seasonModalPanel}>
            <View style={styles.seasonModalHeader}>
              <Text style={styles.seasonModalTitle}>
                {ld('header.selectSeason', 'Seleziona stagione')}
              </Text>
              <IconButton
                icon={({ size, color }: { size: number; color: string }) => (
                  <X size={size} color={color} />
                )}
                size={20}
                iconColor={theme.colors.textPrimary}
                onPress={() => setSeasonPickerVisible(false)}
                accessibilityLabel={t('common.close', 'Chiudi')}
                style={styles.iconButton}
              />
            </View>
            <ScrollView
              contentContainerStyle={styles.seasonList}
              showsVerticalScrollIndicator={false}
              style={styles.seasonListScroll}
            >
              {seasonOptions.map((option) => {
                const selected = option.id === data?.season;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: seasonLoading, selected }}
                    disabled={seasonLoading}
                    key={option.id}
                    onPress={() => {
                      setSeasonPickerVisible(false);
                      if (!selected) context.selectSeason?.(option.id);
                    }}
                    style={({ pressed }) => [
                      styles.seasonOption,
                      selected && styles.seasonOptionSelected,
                      pressed && styles.seasonOptionPressed,
                    ]}
                    testID={`league-header-season-option.${option.id}`}
                  >
                    <Text
                      numberOfLines={1}
                      style={[styles.seasonOptionText, selected && styles.seasonOptionTextSelected]}
                    >
                      {option.name}
                    </Text>
                    {selected ? <Check size={17} color={theme.colors.accent} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
