// File: src/modules/homepage/home/components/LeagueCard.tsx
// Descrizione: Card compatta per carousel Leghe.

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Box, Text, useAppTheme } from '@/core/theme';
import { t } from '@/src/core/i18n';
import { isHttpUrl } from '@/src/shared/utils/url';

interface LeagueCardProps {
  id: string;
  name?: string;
  logoUrl?: string;
  color?: string;
  size: number;
  testID?: string;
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
  const logoUri = useMemo(() => {
    if (isHttpUrl(logoUrl)) return logoUrl as string;
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(displayName)}`;
  }, [logoUrl, displayName]);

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
          height: size * 0.42,
          width: size * 0.42,
        },
        logoPlate: {
          alignItems: 'center',
          backgroundColor: theme.colors.white,
          borderRadius: theme.radius.md,
          height: size * 0.62,
          justifyContent: 'center',
          width: size * 0.62,
          ...theme.shadows.soft,
        },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.sm,
          marginTop: theme.spacing.sm,
          textAlign: 'center',
        },
        wrapper: {
          alignItems: 'center',
          width: size,
        },
      }),
    [theme, size],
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
      onPress={() => router.push(`/league/${id}`)}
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
        <View style={styles.cardInner}>
          <View style={styles.logoPlate}>
            <Image source={{ uri: logoUri }} style={styles.logo} contentFit="contain" />
          </View>
        </View>
      </LinearGradient>
      <Box paddingTop="sm" paddingHorizontal="xs">
        <Text style={styles.title} numberOfLines={2}>
          {displayName}
        </Text>
      </Box>
    </Pressable>
  );
});
