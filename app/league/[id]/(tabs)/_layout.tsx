import { withLayoutContext } from 'expo-router';
import {
  createMaterialTopTabNavigator,
  type MaterialTopTabNavigationOptions,
} from 'expo-router/js-top-tabs';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { useSupabaseAuth } from '@/core/auth/SupabaseAuthProvider';
import {
  isLeaguesQuotesEnabled,
  isLeaguesSearchEnabled,
  isLeaguesStandingsEnabled,
  isLeaguesTeamsEnabled,
} from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import { isMinorFromBirthDate } from '@/core/utils/birthDate';
import { ld } from '@/src/modules/leagues/detail/i18n/register';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator, undefined, true);

type AppTheme = ReturnType<typeof useAppTheme>;

type LeagueTabsModel = ReturnType<typeof resolveLeagueTabsModel>;
type LeagueTabsStyles = ReturnType<typeof buildLeagueTabsStyles>;

function resolveLeagueTabsModel({
  authLoading,
  birthDate,
  leagueLoading,
  leagueName,
  leagueSubType,
}: {
  authLoading: boolean;
  birthDate?: string | null;
  leagueLoading: boolean;
  leagueName?: string | null;
  leagueSubType?: string | null;
}) {
  const isAuthReady = !authLoading;
  const isMinor = isAuthReady ? isMinorFromBirthDate(birthDate ?? null) : false;
  const isDomesticCup = (leagueSubType ?? '').trim().toLowerCase() === 'domestic_cup';
  const leagueKindPending =
    leagueLoading ||
    ((leagueSubType === null || leagueSubType === undefined) && leagueName === 'Caricamento...');

  return {
    activeTint: '#FFFFFF',
    backgroundColor: '#090C12',
    inactiveTint: '#A7B1BF',
    indicatorColor: '#62D9F5',
    leagueKindPending,
    showQuotesTab: isLeaguesQuotesEnabled() && isAuthReady && !isMinor,
    showResearchTab: !isDomesticCup && isLeaguesSearchEnabled(),
    showStandingsTab: !isDomesticCup && isLeaguesStandingsEnabled(),
    showTeamsTab: !isDomesticCup && isLeaguesTeamsEnabled(),
  };
}

function buildLeagueTabsStyles(theme: AppTheme) {
  return {
    quotesTabBadge: {
      backgroundColor: theme.colors.accent,
      borderRadius: 999,
      marginLeft: theme.spacing.xs,
      paddingHorizontal: theme.spacing.xs + 1,
      paddingVertical: 1,
    },
    quotesTabBadgeText: {
      color: theme.colors.accentContrast ?? theme.colors.black,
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
    tabsLoadingPlaceholder: {
      backgroundColor: theme.colors.transparent,
      flex: 1,
    },
  };
}

function LeagueTabsNavigator({
  model,
  styles,
  theme,
}: {
  model: LeagueTabsModel;
  styles: LeagueTabsStyles;
  theme: AppTheme;
}): React.JSX.Element {
  const renderTabLabel = (testID: string, label: string, color: string) => (
    <Text style={[styles.quotesTabLabelText, { color }]} testID={testID}>
      {label}
    </Text>
  );
  const renderQuotesTabLabel = (color: string) => (
    <View style={styles.quotesTabLabel} testID="tab.league.quotes">
      <Text style={[styles.quotesTabLabelText, { color }]}>{ld('tabs.quotes', 'Quote')}</Text>
      <View style={styles.quotesTabBadge}>
        <Text style={styles.quotesTabBadgeText}>{ld('tabs.betaBadge', 'Beta')}</Text>
      </View>
    </View>
  );
  const screenOptions: MaterialTopTabNavigationOptions = {
    tabBarStyle: {
      backgroundColor: model.backgroundColor,
      borderBottomColor: theme.colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    sceneStyle: { backgroundColor: theme.colors.transparent },
    tabBarIndicatorStyle: { backgroundColor: model.indicatorColor },
    tabBarActiveTintColor: model.activeTint,
    tabBarInactiveTintColor: model.inactiveTint,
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
      <TopTabs.Screen
        name="matchday"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.league.matchday', ld('tabs.matchday', 'Giornata'), color),
          tabBarTestID: 'tab.league.matchday',
          title: ld('tabs.matchday', 'Giornata'),
        }}
      />
      {model.showStandingsTab ? (
        <TopTabs.Screen
          name="standings"
          options={{
            tabBarLabel: ({ color }: { color: string }) =>
              renderTabLabel('tab.league.standings', ld('tabs.standings', 'Classifica'), color),
            tabBarTestID: 'tab.league.standings',
            title: ld('tabs.standings', 'Classifica'),
          }}
        />
      ) : null}
      <TopTabs.Screen
        name="statistics"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.league.statistics', ld('tabs.statistics', 'Statistiche'), color),
          tabBarTestID: 'tab.league.statistics',
          title: ld('tabs.statistics', 'Statistiche'),
        }}
      />
      {model.showTeamsTab ? (
        <TopTabs.Screen
          name="teams"
          options={{
            tabBarLabel: ({ color }: { color: string }) =>
              renderTabLabel('tab.league.teams', ld('tabs.teams', 'Squadre'), color),
            tabBarTestID: 'tab.league.teams',
            title: ld('tabs.teams', 'Squadre'),
          }}
        />
      ) : null}
      <TopTabs.Screen
        name="performance"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.league.performance', ld('tabs.performance', 'Rendimenti'), color),
          tabBarTestID: 'tab.league.performance',
          title: ld('tabs.performance', 'Rendimenti'),
        }}
      />
      <TopTabs.Screen
        name="referee"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.league.referee', ld('tabs.referee', 'Arbitri'), color),
          tabBarTestID: 'tab.league.referee',
          title: ld('tabs.referee', 'Arbitri'),
        }}
      />
      {model.showResearchTab ? (
        <TopTabs.Screen
          name="research"
          options={{
            tabBarLabel: ({ color }: { color: string }) =>
              renderTabLabel('tab.league.research', ld('tabs.research', 'Ricerca'), color),
            tabBarTestID: 'tab.league.research',
            title: ld('tabs.research', 'Ricerca'),
          }}
        />
      ) : null}
      {model.showQuotesTab ? (
        <TopTabs.Screen
          name="quotes"
          options={{
            tabBarTestID: 'tab.league.quotes',
            tabBarLabel: ({ color }: { color: string }) => renderQuotesTabLabel(color),
            title: ld('tabs.quotes', 'Quote'),
          }}
        />
      ) : null}
    </TopTabs>
  );
}

export default function LeagueTabsLayout() {
  const theme = useAppTheme();
  const league = useLeagueContext();
  const auth = useSupabaseAuth();
  const leagueData = league?.leagueData ?? null;
  const model = resolveLeagueTabsModel({
    authLoading: auth.loading,
    birthDate: auth.user?.birthDate,
    leagueLoading: league?.loading === true,
    leagueName: leagueData?.name,
    leagueSubType: leagueData?.subType,
  });
  const styles = useMemo(() => buildLeagueTabsStyles(theme), [theme]);

  if (model.leagueKindPending) {
    return <View style={styles.tabsLoadingPlaceholder} testID="screen.league.tabs.loading" />;
  }

  return <LeagueTabsNavigator model={model} styles={styles} theme={theme} />;
}
