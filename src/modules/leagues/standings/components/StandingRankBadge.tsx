// File: src/modules/leagues/standings/components/StandingRankBadge.tsx
// Descrizione: Badge posizione classifica con colore regola.

import React, { useCallback, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { GestureResponderEvent, TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { getStandingRuleConfig } from '../constants/standingRules';
import { st } from '../i18n/register';

type Props = {
  rank: number;
  ruleTypeId?: number | null;
  width: number;
  onRulePress?: (rule: { color: string; label: string; textColor: string }) => void;
};

function parseHexColor(color: string): { red: number; green: number; blue: number } | null {
  const normalized = color.replace('#', '');
  const numeric = Number.parseInt(normalized, 16);

  if (normalized.length !== 6 || Number.isNaN(numeric)) return null;

  return {
    blue: numeric & 255,
    green: (numeric >> 8) & 255,
    red: (numeric >> 16) & 255,
  };
}

function isLightColor(color: string) {
  const rgb = parseHexColor(color);
  if (!rgb) return false;
  const luminance = (rgb.red * 299 + rgb.green * 587 + rgb.blue * 114) / 1000;
  return luminance >= 150;
}

export function StandingRankBadge({ rank, ruleTypeId, width, onRulePress }: Props) {
  const theme = useAppTheme();
  const rule = getStandingRuleConfig(ruleTypeId);
  const ruleLabel = rule ? st(rule.labelKey, rule.labelFallback) : null;

  const styles = useMemo(() => {
    const badgeSize = Math.min(
      Math.max(Math.round(theme.fontSizes.sm * 1.55), theme.spacing.xl),
      Math.max(theme.spacing.lg, width - 2),
    );
    const backgroundColor = rule?.color ?? theme.colors.surfaceAlt;
    const textColor = isLightColor(backgroundColor) ? theme.colors.black : theme.colors.white;
    const next: {
      badge: ViewStyle;
      number: TextStyle;
      wrapper: ViewStyle;
    } = {
      badge: {
        alignItems: 'center',
        backgroundColor,
        borderRadius: badgeSize / 2,
        height: badgeSize,
        justifyContent: 'center',
        width: badgeSize,
      },
      number: {
        color: textColor,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
      },
      wrapper: {
        alignItems: 'center',
        justifyContent: 'center',
        width,
      },
    };

    return next;
  }, [rule?.color, theme, width]);

  const onPress = useCallback(
    (event?: GestureResponderEvent) => {
      if (!rule || !ruleLabel) return;
      event?.stopPropagation?.();
      const textColor = isLightColor(rule.color) ? theme.colors.black : theme.colors.white;
      onRulePress?.({ color: rule.color, label: ruleLabel, textColor });
    },
    [onRulePress, rule, ruleLabel, theme.colors.black, theme.colors.white],
  );

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole={ruleLabel ? 'button' : undefined}
        accessibilityLabel={ruleLabel ? `${rank}. ${ruleLabel}` : String(rank)}
        disabled={!ruleLabel}
        hitSlop={4}
        onPress={onPress}
        style={styles.badge}
        testID={`standings.rankBadge.${rank}`}
      >
        <Text style={styles.number}>{rank}</Text>
      </Pressable>
    </View>
  );
}
