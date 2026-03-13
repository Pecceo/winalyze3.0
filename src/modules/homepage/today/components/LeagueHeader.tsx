// File: src/modules/homepage/today/components/LeagueHeader.tsx
// Descrizione: Header cliccabile per sezione lega (tab Today) con logo e nome.

// Import librerie di base
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { ArrowBigDown, ArrowBigUp } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { Text as AppText, useAppTheme } from '@/core/theme';

// Import componenti/modulo
import { ht } from '../i18n/register';
import type { League } from '../services/schemas';

export type LeagueHeaderProps = {
  league: League | null;
  isCollapsed: boolean;
  onToggle: () => void;
  accessibilityLabel?: string;
  testID?: string;
};

export function LeagueHeader({
  league,
  isCollapsed,
  onToggle,
  accessibilityLabel,
  testID,
}: LeagueHeaderProps) {
  const theme = useAppTheme();
  const blurIntensity = theme.mode === 'dark' ? 55 : 35;
  const cardRadius = theme.radius.md;
  const titleSize = Math.round((theme.fontSizes.lg + theme.fontSizes.xl) / 2);
  const iconSize = Math.round(theme.fontSizes.xl);
  const logoSize = Math.round(theme.spacing['3xl']);
  const Icon = isCollapsed ? ArrowBigDown : ArrowBigUp;
  const leagueLogoUri =
    league?.logo ||
    (league?.name
      ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(league.name)}`
      : undefined);
  const countryFlagUri = league?.countryFlag ?? undefined;
  const styles = useMemo(() => {
    const next: {
      countryFlag: ImageStyle;
      container: ViewStyle;
      iconWrap: ViewStyle;
      logo: ImageStyle;
      row: ViewStyle;
      titleRow: ViewStyle;
      title: TextStyle;
      touch: ViewStyle;
      touchContent: ViewStyle;
    } = {
      countryFlag: {
        borderRadius: theme.radius.xs,
        height: Math.round(logoSize * 0.6),
        marginLeft: theme.spacing.sm,
        width: Math.round(logoSize * 0.9),
      },
      container: {
        backgroundColor: theme.colors.transparent,
        borderRadius: cardRadius,
        borderWidth: StyleSheet.hairlineWidth,
        marginBottom: theme.spacing.sm,
        overflow: 'hidden',
        width: '100%',
      },
      iconWrap: { alignItems: 'center', justifyContent: 'center' },
      logo: {
        borderRadius: theme.radius.sm,
        height: logoSize,
        marginRight: theme.spacing.sm,
        width: logoSize,
      },
      row: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        minWidth: 0,
      },
      titleRow: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        minWidth: 0,
      },
      title: {
        color: theme.colors.textPrimary,
        flexShrink: 1,
        fontFamily: theme.fonts.semibold,
        fontSize: titleSize,
      },
      touch: { borderRadius: cardRadius, width: '100%' },
      touchContent: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: theme.spacing.md,
        width: '100%',
      },
    };

    return next;
  }, [theme, cardRadius, logoSize, titleSize]);

  return (
    <Surface style={[styles.container, { borderColor: theme.colors.glassBorder }]} elevation={1}>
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
        accessibilityLabel={
          accessibilityLabel ??
          `${ht('league.section', 'Sezione lega')}: ${
            league?.name ?? ht('league.unknown', 'Campionato')
          }`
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
            <Image
              source={leagueLogoUri || undefined}
              style={styles.logo}
              contentFit="contain"
              cachePolicy="memory-disk"
              onError={() =>
                logger.warn('LeagueHeader.logo:error', { uri: leagueLogoUri, id: league?.id })
              }
            />
            <View style={styles.titleRow}>
              <AppText style={styles.title} numberOfLines={1} ellipsizeMode="tail">
                {league?.name ?? ht('league.unknown', 'Campionato')}
              </AppText>
              {countryFlagUri ? (
                <Image source={countryFlagUri} style={styles.countryFlag} contentFit="cover" />
              ) : null}
            </View>
          </View>
          <View style={styles.iconWrap}>
            <Icon
              size={iconSize}
              color={theme.colors.textPrimary}
              accessibilityLabel={
                isCollapsed ? t('common.collapsed', 'collassato') : t('common.expanded', 'espanso')
              }
            />
          </View>
        </View>
      </TouchableRipple>
    </Surface>
  );
}
