// File: src/modules/homepage/home/components/LeagueCard.tsx
// Descrizione: Card compatta per carousel Leghe.

import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Trophy } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { leagueEntryHref } from '@/shared/navigation/detailRoutes';
import { t } from '@/src/core/i18n';
import { isHttpUrl } from '@/src/shared/utils/url';

import { LEAGUE_LOGO_CACHE_POLICY } from '../lib/leagueLogo';

interface LeagueCardProps {
  id: string;
  name?: string;
  logoUrl?: string;
  color?: string;
  size: number;
  testID?: string;
}

function getReadableTextColor(background: string | undefined, fallback: string): string {
  if (!background || !/^#[0-9a-fA-F]{6}$/.test(background)) return fallback;
  const red = Number.parseInt(background.slice(1, 3), 16) / 255;
  const green = Number.parseInt(background.slice(3, 5), 16) / 255;
  const blue = Number.parseInt(background.slice(5, 7), 16) / 255;
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > 0.62 ? '#071018' : '#FFFFFF';
}

export const LeagueCard = memo(function LeagueCard({
  id,
  name,
  logoUrl,
  color,
  size,
  testID,
}: LeagueCardProps) {
  const router = useRouter();
  const theme = useAppTheme();

  const displayName = name && name !== 'undefined' ? name : t('common.unknown');
  const resolvedColor = useMemo(() => {
    if (!color) return undefined;
    const trimmed = color.trim();
    if (!trimmed) return undefined;
    const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) return undefined;
    return normalized;
  }, [color]);
  const logoUri = useMemo(() => (isHttpUrl(logoUrl) ? (logoUrl as string) : undefined), [logoUrl]);
  const titleColor = getReadableTextColor(resolvedColor, theme.colors.textPrimary);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          height: size,
          overflow: 'hidden',
          width: size,
          ...theme.shadows.soft,
        },
        cardInner: {
          alignItems: 'center',
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.sm,
        },
        logo: {
          height: size * 0.43,
          width: size * 0.43,
        },
        logoSlot: {
          alignItems: 'center',
          borderRadius: theme.radius.md,
          height: size * 0.57,
          justifyContent: 'center',
          width: size * 0.57,
        },
        shade: {
          bottom: 0,
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        },
        title: {
          color: titleColor,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xs,
          marginTop: theme.spacing.sm,
          textAlign: 'center',
        },
        wrapper: {
          alignItems: 'center',
          height: size,
          width: size,
        },
      }),
    [theme, size, titleColor],
  );
  const backgroundColors = useMemo<[string, string]>(
    () =>
      resolvedColor
        ? [resolvedColor, resolvedColor]
        : [theme.colors.surface, theme.colors.surfaceAlt],
    [resolvedColor, theme.colors.surface, theme.colors.surfaceAlt],
  );
  const cardStyle = useMemo(
    () => [styles.card, resolvedColor ? { backgroundColor: resolvedColor } : null],
    [styles.card, resolvedColor],
  );

  return (
    <Pressable
      onPress={() => router.push(leagueEntryHref(id))}
      accessibilityRole="button"
      accessibilityLabel={`Apri campionato ${displayName}`}
      testID={testID ?? `home.league.${id}`}
      style={styles.wrapper}
    >
      <LinearGradient
        colors={backgroundColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={cardStyle}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.10)', 'rgba(0,0,0,0.17)']}
          style={styles.shade}
        />
        <View style={styles.cardInner}>
          <View style={styles.logoSlot} testID={`home.league.${id}.logoSlot`}>
            {logoUri ? (
              <Image
                source={{ uri: logoUri }}
                style={styles.logo}
                contentFit="contain"
                cachePolicy={LEAGUE_LOGO_CACHE_POLICY}
                testID={`home.league.${id}.logo`}
              />
            ) : (
              <Trophy size={Math.round(size * 0.28)} color={theme.colors.accent} />
            )}
          </View>
          <Text style={styles.title} numberOfLines={2}>
            {displayName}
          </Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
});
