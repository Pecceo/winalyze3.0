import {
  createMaterialTopTabNavigator,
  type MaterialTopTabNavigationOptions,
} from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { useSupabaseAuth } from '@/core/auth/SupabaseAuthProvider';
import { isLeaguesQuotesEnabled, isLeaguesSearchEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import { isMinorFromBirthDate } from '@/core/utils/birthDate';
import { ld } from '@/src/modules/leagues/detail/i18n/register';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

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

export default function LeagueTabsLayout() {
  const theme = useAppTheme();
  const league = useLeagueContext();
  const auth = useSupabaseAuth();
  const normalizedSubType = (league?.leagueData?.subType ?? '').trim().toLowerCase();
  const isDomesticCup = normalizedSubType === 'domestic_cup';
  const isAuthReady = !auth.loading;
  const isMinor = isAuthReady ? isMinorFromBirthDate(auth.user?.birthDate ?? null) : false;
  const quotesEnabled = isLeaguesQuotesEnabled();
  const researchEnabled = isLeaguesSearchEnabled();
  const quotesTabHidden = !quotesEnabled || !isAuthReady || isMinor;
  const backgroundColor = normalizeHexColor(league?.leagueData?.backgroundColor);
  const textColor = normalizeHexColor(league?.leagueData?.textColor);
  const activeTint = textColor ?? theme.colors.textPrimary;
  const inactiveTint = textColor ? withAlpha(textColor, 0.6) : theme.colors.textMuted;
  const indicatorColor = textColor ?? theme.colors.textPrimary;
  const badgeTextColor = theme.colors.accentContrast ?? theme.colors.black;
  const styles = useMemo(
    () => ({
      quotesTabBadge: {
        backgroundColor: theme.colors.accent,
        borderRadius: 999,
        marginLeft: theme.spacing.xs,
        paddingHorizontal: theme.spacing.xs + 1,
        paddingVertical: 1,
      },
      quotesTabBadgeText: {
        color: badgeTextColor,
        fontSize: 9,
        fontWeight: '700' as const,
        letterSpacing: 0.4,
        textTransform: 'uppercase' as const,
      },
      quotesTabLabel: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
      },
      quotesTabLabelText: {
        fontFamily: theme.textVariants.tabLabel.fontFamily,
        fontSize: theme.textVariants.tabLabel.fontSize,
        fontWeight: '600' as const,
        textTransform: 'none' as const,
      },
    }),
    [badgeTextColor, theme],
  );

  const renderQuotesTabLabel = (color: string) => (
    <View style={styles.quotesTabLabel}>
      <Text style={[styles.quotesTabLabelText, { color }]}>{ld('tabs.quotes', 'Quote')}</Text>
      <View style={styles.quotesTabBadge}>
        <Text style={styles.quotesTabBadgeText}>{ld('tabs.betaBadge', 'Beta')}</Text>
      </View>
    </View>
  );

  const screenOptions: MaterialTopTabNavigationOptions = {
    tabBarStyle: {
      backgroundColor: backgroundColor ?? theme.colors.surfaceAlt,
      borderBottomColor: theme.colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    sceneStyle: { backgroundColor: theme.colors.transparent },
    tabBarIndicatorStyle: { backgroundColor: indicatorColor },
    tabBarActiveTintColor: activeTint,
    tabBarInactiveTintColor: inactiveTint,
    swipeEnabled: false,
    tabBarScrollEnabled: true,
    tabBarItemStyle: { width: 'auto' },
    tabBarLabelStyle: {
      fontFamily: theme.textVariants.tabLabel.fontFamily,
      fontSize: theme.textVariants.tabLabel.fontSize,
      textTransform: 'none',
    },
  };

  return (
    <TopTabs screenOptions={screenOptions}>
      <TopTabs.Screen name="matchday" options={{ title: ld('tabs.matchday', 'Giornata') }} />
      {!isDomesticCup ? (
        <TopTabs.Screen
          name="standings"
          options={{
            title: ld('tabs.standings', 'Classifica'),
          }}
        />
      ) : null}
      {!isDomesticCup ? (
        <TopTabs.Screen name="teams" options={{ title: ld('tabs.teams', 'Squadre') }} />
      ) : null}
      <TopTabs.Screen name="statistics" options={{ title: ld('tabs.statistics', 'Statistiche') }} />
      <TopTabs.Screen
        name="performance"
        options={{ title: ld('tabs.performance', 'Rendimenti') }}
      />
      <TopTabs.Screen name="referee" options={{ title: ld('tabs.referee', 'Arbitri') }} />
      <TopTabs.Screen
        name="predictions"
        options={{ title: ld('tabs.predictions', 'Pronostici') }}
      />
      {!isDomesticCup && researchEnabled ? (
        <TopTabs.Screen name="research" options={{ title: ld('tabs.research', 'Ricerca') }} />
      ) : null}
      <TopTabs.Screen
        name="quotes"
        options={{
          href: quotesTabHidden ? null : undefined,
          tabBarLabel: ({ color }: { color: string }) => renderQuotesTabLabel(color),
          title: ld('tabs.quotes', 'Quote'),
        }}
      />
    </TopTabs>
  );
}
