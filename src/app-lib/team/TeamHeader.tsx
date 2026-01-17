import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, Building2, CalendarClock, Home } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
import { STADIUM_ICON_BLACK, STADIUM_ICON_WHITE } from '@/shared/assets/images';
import { t } from '@/src/core/i18n';
import { isHttpUrl } from '@/src/shared/utils/url';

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

export function TeamHeader() {
  const team = useTeamContext();
  const teamData = team?.teamData;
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
  const rankLabel = teamData.leaguePosition
    ? `${teamData.leaguePosition}° in classifica${
        teamData.leagueName ? ` ${teamData.leagueName}` : ''
      }`
    : 'Classifica non disponibile';
  const cityLabel = teamData.city || 'N/A';
  const stadiumLabel = teamData.venue_name || 'N/A';
  const foundedLabel =
    teamData.founded !== null && teamData.founded !== undefined ? String(teamData.founded) : 'N/A';
  const styles = StyleSheet.create({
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
            accessibilityLabel="Indietro"
            style={styles.iconButton}
          />
          <View style={styles.headerBarTitleWrap}>
            <Text style={styles.headerBarTitle} numberOfLines={1}>
              {displayName}
            </Text>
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
          {logoUri ? (
            <Image source={{ uri: logoUri }} style={styles.logo} contentFit="cover" />
          ) : (
            <View style={styles.logoPlaceholder} />
          )}
          <View style={styles.headerText}>
            <Text style={styles.rankText} numberOfLines={2}>
              {rankLabel}
            </Text>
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
    </View>
  );
}
