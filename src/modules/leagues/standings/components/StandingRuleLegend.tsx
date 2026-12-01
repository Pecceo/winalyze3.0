import { ChevronDown, Trophy } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { getStandingRuleConfig } from '../constants/standingRules';
import type { StandingsViewRow } from '../hooks/useStandingsViews';
import { st } from '../i18n/register';

export function StandingRuleLegend({ rows }: { rows: StandingsViewRow[] }) {
  const theme = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const styles = useMemo(
    () => ({
      container: {
        borderTopColor: theme.colors.border,
        borderTopWidth: 1,
        marginTop: theme.spacing.md,
        paddingTop: theme.spacing.sm,
      } as ViewStyle,
      heading: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        minHeight: 44,
        paddingHorizontal: theme.spacing.xs,
      } as ViewStyle,
      headingText: {
        color: theme.colors.textPrimary,
        flex: 1,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      } as TextStyle,
      items: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
        paddingBottom: theme.spacing.sm,
      } as ViewStyle,
      itemLabel: {
        color: theme.colors.textSecondary,
        flexShrink: 1,
        fontSize: theme.fontSizes.xs,
      } as TextStyle,
      ruleMark: { borderRadius: 3, height: 14, width: 5 } as ViewStyle,
      ruleRow: {
        alignItems: 'center',
        flexBasis: '48%',
        flexDirection: 'row',
        flexGrow: 1,
        gap: theme.spacing.xs,
        minHeight: 28,
      } as ViewStyle,
    }),
    [theme],
  );

  const items = useMemo(() => {
    const seen = new Set<number>();
    const items: { id: number; color: string; label: string }[] = [];

    for (const row of rows) {
      if (row.rankKind !== 'provider') continue;
      const config = getStandingRuleConfig(row.ruleTypeId);
      if (!row.standingRuleId || !config) continue;
      if (seen.has(row.ruleTypeId!)) continue;
      seen.add(row.ruleTypeId!);
      items.push({
        id: row.ruleTypeId!,
        color: config.color,
        label: st(config.labelKey, config.labelFallback),
      });
    }

    return items;
  }, [rows]);

  if (rows.length === 0 || items.length === 0) return null;

  return (
    <View style={styles.container} testID="standings.rules">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${st('rules.title', 'Legend and qualifications')}, ${expanded ? st('rules.collapse', 'collapse') : st('rules.expand', 'expand')}`}
        onPress={() => setExpanded((current) => !current)}
        style={styles.heading}
        testID="standings.rules.toggle"
      >
        <Trophy color={theme.colors.accent} size={20} accessibilityElementsHidden />
        <Text style={styles.headingText}>{st('rules.title', 'Legend and qualifications')}</Text>
        <ChevronDown
          color={theme.colors.textMuted}
          size={20}
          style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}
          accessibilityElementsHidden
        />
      </Pressable>
      {expanded ? (
        <View style={styles.items}>
          {items.map((item) => (
            <View key={item.id} style={styles.ruleRow}>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={[styles.ruleMark, { backgroundColor: item.color }]}
              />
              <Text style={styles.itemLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
