import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowLeft,
  BicepsFlexed,
  CalendarClock,
  Home,
  PencilLine,
  PencilOff,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View, type ColorValue, type StyleProp, type ViewStyle } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDate, translateDetailedPosition, translatePosition } from '@/app/player/utils';
import { Text, useAppTheme } from '@/core/theme';
import { t } from '@/src/core/i18n';
import { isHttpUrl } from '@/src/shared/utils/url';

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

export function PlayerHeader() {
  const context = usePlayerContext();
  const playerData = context?.playerData;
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

  if (!playerData) {
    return null;
  }
  const textHex = resolvedText?.toLowerCase();
  const useBlackIcons = textHex === '#000000';
  const iconColor = useBlackIcons ? '#000000' : '#FFFFFF';
  const textPrimary = resolvedText ?? theme.colors.textPrimary;
  const textSecondary = resolvedText ? withAlpha(resolvedText, 0.72) : theme.colors.textSecondary;
  const backgroundColors = useMemo<[ColorValue, ColorValue]>(() => {
    const primary = resolvedPrimary ?? theme.colors.surface;
    return [primary, primary];
  }, [resolvedPrimary, theme.colors.surface]);
  const avatarSize = Math.round(theme.spacing['9xl']);
  const ringPadding = Math.max(2, Math.round(theme.spacing.xs / 2));
  const avatarInnerSize = avatarSize - ringPadding * 2;
  const teamBadgeLogoSize = Math.round(theme.spacing.lg);
  const lucideInfoIconSize = Math.round(theme.fontSizes.lg);
  const flagIconSize = Math.round(theme.spacing.xl);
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
    avatarColumn: { alignItems: 'center' },
    avatarImage: {
      borderRadius: avatarInnerSize / 2,
      height: avatarInnerSize,
      width: avatarInnerSize,
    },
    avatarWrap: { position: 'relative' },
    captainBadge: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.warning,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      bottom: -theme.spacing.xs,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: 2,
      position: 'absolute',
      right: -theme.spacing.xs,
    },
    captainBadgeText: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
    },
    countryFlag: {
      borderRadius: Math.round(flagIconSize / 2),
      height: flagIconSize,
      width: flagIconSize,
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
    headerBarSubtitle: {
      color: textSecondary,
      fontFamily: theme.textVariants.body.fontFamily,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    headerBarSubtitleLogo: {
      borderRadius: Math.round(teamBadgeLogoSize / 2),
      height: teamBadgeLogoSize,
      marginRight: theme.spacing.xs,
      width: teamBadgeLogoSize,
    },
    headerBarSubtitleRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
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
    infoCell: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      minWidth: 0,
    },
    infoCellSpacer: { marginRight: theme.spacing.sm },
    infoIconWrap: { alignItems: 'center', justifyContent: 'center', marginRight: theme.spacing.xs },
    infoRow: { alignItems: 'center', flexDirection: 'row', marginTop: theme.spacing.xs },
    infoText: { color: textSecondary, flexShrink: 1, fontSize: theme.fontSizes.xs },
    infoWrap: { marginTop: theme.spacing.sm },
    jerseyText: {
      color: iconColor,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      marginRight: theme.spacing.sm,
      textAlign: 'center',
    },
    positionRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xs,
    },
    positionText: {
      color: textSecondary,
      flex: 1,
      fontSize: theme.fontSizes.sm,
      marginRight: theme.spacing.sm,
    },
  });
  const backgroundStyle = [
    styles.headerBackground,
    resolvedPrimary ? { backgroundColor: resolvedPrimary } : null,
  ];
  const positionLabel =
    [basePositionLabel, detailedPositionLabel].filter(Boolean).join(', ') || t('common.unknown');
  const jerseyLabel =
    playerData.jersey !== null && playerData.jersey !== undefined
      ? String(playerData.jersey)
      : null;
  const teamDisplayName =
    playerData.team?.name && playerData.team?.name !== 'undefined'
      ? playerData.team?.name
      : t('common.unknown');
  const birthDateLabel = formatDate(playerData.date_of_birth ?? null);
  const heightLabel = playerData.height ? `${playerData.height} cm` : null;
  const weightLabel = playerData.weight ? `${playerData.weight} kg` : null;
  const bodyLabel = [heightLabel, weightLabel].filter(Boolean).join(' / ') || t('common.na');
  const contractStartLabel = formatDate(playerData.start ?? null);
  const contractEndLabel = formatDate(playerData.end ?? null);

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
            accessibilityLabel={t('player.back', 'Indietro')}
            style={styles.iconButton}
          />
          <View style={styles.headerBarTitleWrap}>
            <Text style={styles.headerBarTitle} numberOfLines={1}>
              {displayName}
            </Text>
            <View style={styles.headerBarSubtitleRow}>
              {teamLogoUri ? (
                <Image
                  source={{ uri: teamLogoUri }}
                  style={styles.headerBarSubtitleLogo}
                  contentFit="cover"
                />
              ) : null}
              <Text style={styles.headerBarSubtitle} numberOfLines={1}>
                {teamDisplayName}
              </Text>
            </View>
          </View>
          <IconButton
            icon={({ size, color }: { size: number; color: string }) => (
              <Home size={size} color={color} />
            )}
            size={24}
            iconColor={textPrimary}
            onPress={() => router.push('/')}
            accessibilityLabel={t('player.home', 'Home')}
            style={styles.iconButton}
          />
        </View>

        <View style={styles.headerRow}>
          <View style={styles.avatarColumn}>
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
              {playerData.captain ? (
                <View style={styles.captainBadge}>
                  <Text style={styles.captainBadgeText}>C</Text>
                </View>
              ) : null}
            </View>
          </View>
          <View style={styles.headerText}>
            <View style={styles.positionRow}>
              <Text style={styles.positionText} numberOfLines={1}>
                {positionLabel}
              </Text>
              {jerseyLabel ? <Text style={styles.jerseyText}>#{jerseyLabel}</Text> : null}
              {countryFlagUri ? (
                <Image
                  source={{ uri: countryFlagUri }}
                  style={styles.countryFlag}
                  contentFit="cover"
                />
              ) : null}
            </View>

            <View style={styles.infoWrap}>
              <View style={styles.infoRow}>
                <InfoCell
                  icon={<CalendarClock size={lucideInfoIconSize} color={iconColor} />}
                  value={birthDateLabel}
                  styles={styles}
                  style={styles.infoCellSpacer}
                />
                <InfoCell
                  icon={<BicepsFlexed size={lucideInfoIconSize} color={iconColor} />}
                  value={bodyLabel}
                  styles={styles}
                />
              </View>

              <View style={styles.infoRow}>
                <InfoCell
                  icon={<PencilLine size={lucideInfoIconSize} color={iconColor} />}
                  value={contractStartLabel}
                  styles={styles}
                  style={styles.infoCellSpacer}
                />
                <InfoCell
                  icon={<PencilOff size={lucideInfoIconSize} color={iconColor} />}
                  value={contractEndLabel}
                  styles={styles}
                />
              </View>
            </View>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

function InfoCell({
  icon,
  value,
  styles,
  style,
}: {
  icon: React.ReactNode;
  value: string;
  styles: ReturnType<typeof StyleSheet.create>;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.infoCell, style]}>
      <View style={styles.infoIconWrap}>{icon}</View>
      <Text style={styles.infoText} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}
