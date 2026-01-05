// File: src/modules/homepage/home/components/NewsItem.tsx
// Descrizione: Card news placeholder con stile "lock screen".

import { BlurView } from 'expo-blur';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Box, Text, useAppTheme } from '@/core/theme';

import { useHomeTokens } from '../hooks/useHomeTokens';

interface NewsItemProps {
  title: string;
  source: string;
  initials: string;
  accentColor: string;
}

export function NewsItem({ title, source, initials, accentColor }: NewsItemProps) {
  const theme = useAppTheme();
  const { layout } = useHomeTokens();

  const blurIntensity = theme.mode === 'dark' ? 55 : 35;

  const styles = useMemo(() => {
    const next: {
      avatar: ViewStyle;
      avatarText: TextStyle;
      blurFill: ViewStyle;
      card: ViewStyle;
      content: ViewStyle;
      overlayFill: ViewStyle;
      sourcePill: ViewStyle;
      sourceText: TextStyle;
    } = {
      avatar: {
        alignItems: 'center',
        backgroundColor: accentColor,
        borderRadius: layout.newsAvatar / 2,
        height: layout.newsAvatar,
        justifyContent: 'center',
        width: layout.newsAvatar,
      },
      avatarText: { color: theme.colors.white },
      blurFill: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: theme.radius.lg,
      },
      card: {
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        overflow: 'hidden',
        ...theme.shadows.soft,
      },
      content: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.md,
        padding: theme.spacing.lg,
      },
      overlayFill: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: theme.colors.tabBarBg,
        borderRadius: theme.radius.lg,
      },
      sourcePill: {
        alignSelf: 'flex-start',
        backgroundColor: theme.colors.glassOverlay,
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.radius.pill,
        borderWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
      },
      sourceText: {
        color: theme.colors.textSecondary,
        letterSpacing: 0.4,
        textTransform: 'uppercase',
      },
    };

    return next;
  }, [theme, layout.newsAvatar, accentColor]);

  return (
    <View style={styles.card}>
      <BlurView
        intensity={blurIntensity}
        tint={theme.mode === 'dark' ? 'dark' : 'light'}
        style={styles.blurFill}
      />
      <View pointerEvents="none" style={styles.overlayFill} />
      <View style={styles.content}>
        <View style={styles.avatar}>
          <Text variant="label" style={styles.avatarText}>
            {initials}
          </Text>
        </View>
        <Box flex={1} gap="xs">
          <View style={styles.sourcePill}>
            <Text variant="caption" style={styles.sourceText}>
              {source}
            </Text>
          </View>
          <Text variant="body" numberOfLines={2}>
            {title}
          </Text>
        </Box>
      </View>
    </View>
  );
}
