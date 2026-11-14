// File: src/modules/homepage/today/components/LeagueHeader.tsx
// Descrizione: Header cliccabile per sezione lega (tab Today) con logo e nome.

// Import librerie di base
import { BlurView } from 'expo-blur';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';
import ListLogoSvg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

// Import helper/utilità
import { t, useLocale } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { Text as AppText, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { translateCountryNameByLocale } from '@/src/shared/i18n/country';

// Import componenti/modulo
import { ht } from '../i18n/register';
import type { League } from '../services/schemas';
import { withAlpha } from '../utils/color';

export type LeagueHeaderProps = {
  league: League | null;
  isCollapsed: boolean;
  onToggle: () => void;
  accessibilityLabel?: string;
  testID?: string;
  matchCount?: number;
  liveCount?: number;
};

type LeagueHeaderIndicatorStyles = {
  countChip: ViewStyle;
  countText: TextStyle;
  headerRight: ViewStyle;
  iconWrap: ViewStyle;
  liveChip: ViewStyle;
  liveChipText: TextStyle;
};

function resolveLeagueHeaderContent(league: League | null) {
  const name = league?.name ?? ht('league.unknown', 'Campionato');
  return {
    countryFlagUri: league?.countryFlag ?? undefined,
    leagueLogoUri: league?.logo || undefined,
    name,
  };
}

const LeagueHeaderIndicators = memo(function LeagueHeaderIndicators({
  iconColor,
  iconSize,
  isCollapsed,
  liveCount,
  matchCount,
  styles,
}: {
  iconColor: string;
  iconSize: number;
  isCollapsed: boolean;
  liveCount?: number;
  matchCount?: number;
  styles: LeagueHeaderIndicatorStyles;
}) {
  const Icon = isCollapsed ? ChevronDown : ChevronUp;
  return (
    <View style={styles.headerRight}>
      {typeof liveCount === 'number' && liveCount > 0 ? (
        <View style={styles.liveChip}>
          <AppText style={styles.liveChipText}>
            {ht('summary.liveCount', '{{count}} live', { count: liveCount })}
          </AppText>
        </View>
      ) : null}
      {typeof matchCount === 'number' ? (
        <View style={styles.countChip}>
          <AppText style={styles.countText}>{String(matchCount)}</AppText>
        </View>
      ) : null}
      <View style={styles.iconWrap}>
        <Icon
          size={iconSize}
          color={iconColor}
          accessibilityLabel={
            isCollapsed ? t('common.collapsed', 'collassato') : t('common.expanded', 'espanso')
          }
        />
      </View>
    </View>
  );
});

export function LeagueHeader({
  league,
  isCollapsed,
  onToggle,
  accessibilityLabel,
  testID,
  matchCount,
  liveCount,
}: LeagueHeaderProps) {
  const theme = useAppTheme();
  const locale = useLocale();
  const blurIntensity = theme.mode === 'dark' ? 55 : 35;
  const cardRadius = theme.radius.md;
  const titleSize = theme.fontSizes.sm;
  const iconSize = theme.fontSizes.lg;
  const logoSize = 46;
  const logoHaloId = `today-league-logo-halo-${(league?.id ?? 'unknown').replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  const { countryFlagUri, leagueLogoUri, name } = resolveLeagueHeaderContent(league);
  const styles = useMemo(() => {
    const next: {
      countChip: ViewStyle;
      countText: TextStyle;
      countryFlag: ImageStyle;
      countryName: TextStyle;
      countryRow: ViewStyle;
      container: ViewStyle;
      containerClip: ViewStyle;
      containerExpanded: ViewStyle;
      headerRight: ViewStyle;
      iconWrap: ViewStyle;
      liveChip: ViewStyle;
      liveChipText: TextStyle;
      logo: ImageStyle;
      logoHalo: ViewStyle;
      logoSlot: ViewStyle;
      placeholder: ViewStyle;
      row: ViewStyle;
      titleRow: ViewStyle;
      title: TextStyle;
      touch: ViewStyle;
      touchContent: ViewStyle;
    } = {
      countChip: {
        backgroundColor: withAlpha(theme.colors.textMuted, 0.14),
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
      },
      countText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xs,
      },
      countryFlag: {
        borderRadius: theme.radius.xs,
        height: 14,
        marginRight: theme.spacing.xs,
        width: 20,
      },
      countryName: { color: theme.colors.textSecondary, flexShrink: 1, fontSize: theme.fontSizes.xs },
      countryRow: { alignItems: 'center', flexDirection: 'row', marginTop: 2 },
      container: {
        backgroundColor: theme.colors.transparent,
        borderRadius: cardRadius,
        borderWidth: StyleSheet.hairlineWidth,
        marginBottom: 0,
        width: '100%',
      },
      containerClip: { borderRadius: cardRadius, overflow: 'hidden', position: 'relative' },
      containerExpanded: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
      headerRight: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
      iconWrap: { alignItems: 'center', justifyContent: 'center' },
      liveChip: {
        backgroundColor: withAlpha(theme.colors.danger, 0.16),
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
      },
      liveChipText: {
        color: theme.colors.danger,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xs,
      },
      logo: {
        height: 34,
        width: 34,
      },
      logoHalo: { left: -9, position: 'absolute', top: -9 },
      logoSlot: { alignItems: 'center', borderRadius: theme.radius.sm, height: logoSize, justifyContent: 'center', marginRight: theme.spacing.md, width: logoSize },
      placeholder: { backgroundColor: withAlpha(theme.colors.textMuted, 0.18), borderRadius: theme.radius.sm },
      row: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        minWidth: 0,
      },
      titleRow: {
        alignItems: 'flex-start',
        flex: 1,
        flexDirection: 'column',
        minWidth: 0,
      },
      title: {
        color: theme.colors.textPrimary,
        flexShrink: 1,
        fontFamily: theme.fonts.bold,
        fontSize: titleSize,
      },
      touch: { borderRadius: cardRadius, width: '100%' },
      touchContent: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
        width: '100%',
      },
    };

    return next;
  }, [theme, cardRadius, logoSize, titleSize]);
  const indicatorStyles = useMemo<LeagueHeaderIndicatorStyles>(
    () => ({
      countChip: styles.countChip,
      countText: styles.countText,
      headerRight: styles.headerRight,
      iconWrap: styles.iconWrap,
      liveChip: styles.liveChip,
      liveChipText: styles.liveChipText,
    }),
    [styles],
  );

  return (
    <Surface style={[styles.container, !isCollapsed && styles.containerExpanded, { borderColor: theme.colors.glassBorder }]} elevation={0}>
      <View style={[styles.containerClip, !isCollapsed && styles.containerExpanded]}>
        <BlurView
          intensity={blurIntensity}
          tint={theme.mode === 'dark' ? 'dark' : 'light'}
          style={[StyleSheet.absoluteFill, { borderRadius: cardRadius }]}
        />
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.colors.tabBarBg, borderRadius: cardRadius },
          ]}
        />
        <TouchableRipple
          accessibilityRole="button"
          accessibilityState={{ expanded: !isCollapsed }}
          accessibilityLabel={
            accessibilityLabel ?? `${ht('league.section', 'Sezione lega')}: ${name}`
          }
          accessibilityHint={ht(
            'league.toggleHint',
            'Tocca per espandere o comprimere la lista delle partite',
          )}
          testID={testID ?? `league-header-${league?.id ?? 'unknown'}`}
          style={styles.touch}
          onPress={onToggle}
        >
          <View style={styles.touchContent}>
            <View style={styles.row}>
              <View style={styles.logoSlot}>
                {leagueLogoUri && theme.mode === 'dark' ? (
                  <ListLogoSvg
                    width={64}
                    height={64}
                    viewBox="0 0 64 64"
                    style={styles.logoHalo}
                    pointerEvents="none"
                    accessible={false}
                  >
                    <Defs>
                      <RadialGradient id={logoHaloId} cx="50%" cy="50%" r="50%">
                        <Stop offset={0} stopColor="#EFE6FF" stopOpacity={0.78} />
                        <Stop offset={0.38} stopColor="#E7DDF7" stopOpacity={0.6} />
                        <Stop offset={0.68} stopColor="#D8CEEB" stopOpacity={0.18} />
                        <Stop offset={1} stopColor="#D8CEEB" stopOpacity={0} />
                      </RadialGradient>
                    </Defs>
                    <Rect width={64} height={64} fill={`url(#${logoHaloId})`} />
                  </ListLogoSvg>
                ) : null}
                {leagueLogoUri ? <Image
                  source={leagueLogoUri || undefined}
                  style={styles.logo}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  onError={() =>
                    logger.warn('LeagueHeader.logo:error', { uri: leagueLogoUri, id: league?.id })
                  }
                /> : <View style={[styles.logo, styles.placeholder]} />}
              </View>
              <View style={styles.titleRow}>
                <AppText style={styles.title} numberOfLines={1} ellipsizeMode="tail">
                  {name}
                </AppText>
                {countryFlagUri || league?.countryName ? <View style={styles.countryRow}>
                  {countryFlagUri ? <Image source={countryFlagUri} style={styles.countryFlag} contentFit="cover" /> : null}
                  {league?.countryName ? <AppText style={styles.countryName} numberOfLines={1}>{translateCountryNameByLocale(league.countryName, locale)}</AppText> : null}
                </View> : null}
              </View>
            </View>
            <LeagueHeaderIndicators
              iconColor={theme.colors.textPrimary}
              iconSize={iconSize}
              isCollapsed={isCollapsed}
              liveCount={liveCount}
              matchCount={matchCount}
              styles={indicatorStyles}
            />
          </View>
        </TouchableRipple>
      </View>
    </Surface>
  );
}
