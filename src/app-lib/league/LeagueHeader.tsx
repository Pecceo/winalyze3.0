import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, CalendarCheck, CalendarClock, Home, Trophy } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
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

export function LeagueHeader() {
  const context = useLeagueContext();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  if (!context) {
    return null;
  }

  const { leagueData, leagueId, loading, error } = context;
  const data = leagueData ?? {
    id: leagueId,
    name: 'Lega',
    country: 'N/A',
    logo: null,
    countryFlag: null,
    currentSeasonName: null,
    season: null,
    startingAt: null,
    endingAt: null,
    lastUpdated: null,
    backgroundColor: null,
    textColor: null,
  };
  const displayName = data.name && data.name !== 'undefined' ? data.name : t('common.unknown');
  const logoSize = Math.round(theme.spacing['6xl']);
  const flagSize = Math.round(theme.spacing.md);
  const metaIconSize = Math.round(theme.fontSizes.xs);
  const leagueLogoUri = useMemo(() => {
    if (isHttpUrl(data.logo ?? undefined)) return data.logo as string;
    return undefined;
  }, [data.logo]);
  const flagUri = useMemo(() => {
    if (isHttpUrl(data.countryFlag ?? undefined)) return data.countryFlag as string;
    return undefined;
  }, [data.countryFlag]);
  const resolvedBackground = useMemo(
    () => normalizeHexColor(data.backgroundColor),
    [data.backgroundColor],
  );
  const resolvedText = useMemo(() => normalizeHexColor(data.textColor), [data.textColor]);
  const textPrimary = resolvedText ?? theme.colors.textPrimary;
  const textSecondary = resolvedText ? withAlpha(resolvedText, 0.72) : theme.colors.textSecondary;
  const textMuted = resolvedText ? withAlpha(resolvedText, 0.6) : theme.colors.textMuted;
  const skeletonBase = resolvedText ?? theme.colors.textPrimary;
  const skeletonColor = withAlpha(skeletonBase, theme.mode === 'dark' ? 0.18 : 0.12);
  const backgroundColors = useMemo<readonly [string, string]>(
    () =>
      resolvedBackground
        ? [resolvedBackground, resolvedBackground]
        : [theme.colors.surface, theme.colors.surfaceAlt],
    [resolvedBackground, theme.colors.surface, theme.colors.surfaceAlt],
  );
  const styles = StyleSheet.create({
    countryFlag: { borderRadius: theme.radius.xs, height: flagSize, width: flagSize },
    countryName: {
      color: textSecondary,
      fontSize: theme.fontSizes.sm,
      marginLeft: theme.spacing.xs,
    },
    countryRow: { alignItems: 'center', flexDirection: 'row' },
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
      fontSize: theme.fontSizes.md,
      textAlign: 'center',
    },
    headerBarTitleSkeleton: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.pill,
      height: Math.max(10, Math.round(theme.fontSizes.sm)),
      width: Math.round(theme.spacing['6xl'] * 2),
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
    iconButton: { margin: 0 },
    logo: {
      borderRadius: theme.radius.md,
      height: logoSize,
      width: logoSize,
    },
    logoSkeleton: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.md,
      height: logoSize,
      width: logoSize,
    },
    metaItem: {
      alignItems: 'center',
      flexDirection: 'row',
      marginRight: theme.spacing.xs,
      marginTop: 0,
    },
    metaRowPrimary: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: theme.spacing.xs,
    },
    metaRowSecondary: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: theme.spacing.xs,
    },
    metaSeparator: {
      backgroundColor: textSecondary,
      borderRadius: 2,
      height: 4,
      marginHorizontal: theme.spacing.xs,
      width: 4,
    },
    metaText: {
      color: textSecondary,
      fontSize: theme.fontSizes.xs,
      marginLeft: theme.spacing.xs,
    },
    mutedSmall: { color: textMuted, fontSize: theme.fontSizes.xs },
    skeletonLinePrimary: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.pill,
      height: Math.max(8, Math.round(theme.fontSizes.xs)),
      marginBottom: theme.spacing.xs,
      width: Math.round(theme.spacing['7xl'] * 2),
    },
    skeletonLineSecondary: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.pill,
      height: Math.max(8, Math.round(theme.fontSizes.xs)),
      width: Math.round(theme.spacing['6xl'] * 2),
    },
    skeletonTextWrap: {
      flex: 1,
      marginLeft: theme.spacing.md,
    },
    statusRow: {
      marginTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
    },
  });
  const backgroundStyle = [
    styles.headerBackground,
    resolvedBackground ? { backgroundColor: resolvedBackground } : null,
  ];
  const locale = getLocale();
  const seasonValue =
    data.currentSeasonName?.trim() ||
    (typeof data.season === 'number' ? String(data.season) : undefined);
  const formatDate = (raw?: string | null) => {
    if (!raw) return undefined;
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return undefined;
    return date.toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };
  const startDate = formatDate(data.startingAt);
  const endDate = formatDate(data.endingAt);
  const showSkeleton = loading;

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
            accessibilityLabel="Indietro"
            style={styles.iconButton}
          />
          <View style={styles.headerBarTitleWrap}>
            {showSkeleton ? (
              <View style={styles.headerBarTitleSkeleton} />
            ) : (
              <Text style={styles.headerBarTitle} numberOfLines={1}>
                {displayName}
              </Text>
            )}
          </View>
          <IconButton
            icon={({ size, color }: { size: number; color: string }) => (
              <Home size={size} color={color} />
            )}
            size={24}
            iconColor={textPrimary}
            onPress={() => router.push('/')}
            accessibilityLabel="Home"
            style={styles.iconButton}
          />
        </View>

        <View style={styles.headerRow}>
          {showSkeleton ? (
            <>
              <View style={styles.logoSkeleton} />
              <View style={styles.skeletonTextWrap}>
                <View style={styles.skeletonLinePrimary} />
                <View style={styles.skeletonLineSecondary} />
              </View>
            </>
          ) : (
            <>
              {leagueLogoUri ? (
                <Image source={{ uri: leagueLogoUri }} style={styles.logo} contentFit="contain" />
              ) : (
                <View style={styles.logo} />
              )}
              <View style={styles.headerText}>
                <View style={styles.metaRowPrimary}>
                  <View style={styles.countryRow}>
                    {flagUri ? (
                      <Image
                        source={{ uri: flagUri }}
                        style={styles.countryFlag}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                    ) : (
                      <View style={styles.countryFlag} />
                    )}
                    <Text style={styles.countryName} numberOfLines={1}>
                      {translateCountryNameByLocale(data.country, locale)}
                    </Text>
                  </View>
                  {seasonValue && (
                    <>
                      <View style={styles.metaSeparator} />
                      <View style={styles.metaItem}>
                        <Trophy size={metaIconSize} color={textSecondary} />
                        <Text style={styles.metaText} numberOfLines={1}>
                          {ld('header.season', 'Stagione')}: {seasonValue}
                        </Text>
                      </View>
                    </>
                  )}
                </View>
                {(startDate || endDate) && (
                  <View style={styles.metaRowSecondary}>
                    {startDate && (
                      <View style={styles.metaItem}>
                        <CalendarClock size={metaIconSize} color={textSecondary} />
                        <Text style={styles.metaText} numberOfLines={1}>
                          {ld('header.start', 'Inizio')}: {startDate}
                        </Text>
                      </View>
                    )}
                    {endDate && (
                      <View style={styles.metaItem}>
                        <CalendarCheck size={metaIconSize} color={textSecondary} />
                        <Text style={styles.metaText} numberOfLines={1}>
                          {ld('header.end', 'Fine')}: {endDate}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            </>
          )}
        </View>

        {!!error && !showSkeleton && (
          <View style={styles.statusRow}>
            <Text style={styles.mutedSmall}>{error}</Text>
          </View>
        )}
      </LinearGradient>
    </View>
  );
}
