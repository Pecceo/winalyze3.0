// File: src/modules/homepage/duels/screens/DuelsAdhocScreen.tsx
// Descrizione: Schermata duello ad-hoc in stile match upcoming, alimentata dal wizard Duels.
// Responsabilità: Costruire una partita sintetica e riusare header/tab/screen pre-match.

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Button, TouchableRipple } from 'react-native-paper';
import { z } from 'zod';

import type { MatchData, MatchEvents, PenaltyShootout } from '@/app-lib/match/MatchContext';
import { MatchProvider } from '@/app-lib/match/MatchContext';
import { MatchHeader } from '@/app-lib/match/MatchHeader';
import { MatchTabFrame } from '@/app-lib/match/MatchTabFrame';
import { useHomepagePerfOpen } from '@/modules/homepage/shared/hooks/useHomepagePerfOpen';
import { PreMatchAnalysisScreen } from '@/modules/match/upcoming/analysis';
import { CombinedFormationsScreen } from '@/modules/match/upcoming/combined-formations';
import { PreMatchCompareScreen } from '@/modules/match/upcoming/compare';
import { OfficialsTabScreen } from '@/modules/match/upcoming/officials';
import { track } from '@/src/core/analytics';
import { isMatchPreMatchMarketPickerEnabled } from '@/src/core/flags';
import { t } from '@/src/core/i18n';
import { logger } from '@/src/core/logger/logger';
import { Text as AppText, useAppTheme } from '@/src/core/theme';
import { MarketFamilyPickerModal } from '@/src/shared/components/MarketFamilyPickerModal';
import type { MarketFamily } from '@/src/shared/markets/types';

import { RADII, SPACING } from '../constants';
import { DUELS_SCOPE } from '../constants/scope';
import { hd, registerHomepageDuelsI18n } from '../i18n/register';
import type { Team } from '../services/schemas';
import { fetchTeamById } from '../services/teams';

const ParamsSchema = z.object({
  homeTeamId: z.string().min(1),
  awayTeamId: z.string().min(1),
  homeLeagueId: z.string().optional(),
  awayLeagueId: z.string().optional(),
  homeSeasonId: z.string().optional(),
  awaySeasonId: z.string().optional(),
});

type DuelsTab = 'compare' | 'analysis' | 'officials' | 'duels';

type DuelsTabStyles = {
  tabBar: ViewStyle;
  tabBarContent: ViewStyle;
  tabIndicator: ViewStyle;
  tabIndicatorActive: ViewStyle;
  tabInner: ViewStyle;
  tabItem: ViewStyle;
  tabLabel: TextStyle;
};

type DuelsScreenStyles = {
  centered: ViewStyle;
  content: ViewStyle;
  error: TextStyle;
  loadingText: TextStyle;
  muted: TextStyle;
  retry: ViewStyle;
  retryText: TextStyle;
  root: ViewStyle;
};

const EMPTY_MATCH_EVENTS: MatchEvents = { away: [], home: [] };
const EMPTY_PENALTY_SHOOTOUT: PenaltyShootout = { away: [], home: [] };

const TAB_CONFIG: Array<{
  fallback: string;
  key: DuelsTab;
  labelKey: string;
  testID: string;
}> = [
  {
    fallback: 'Confronta',
    key: 'compare',
    labelKey: 'compare.tabs.compare',
    testID: 'tab.match.compare',
  },
  {
    fallback: 'Analisi',
    key: 'analysis',
    labelKey: 'compare.tabs.analysis',
    testID: 'tab.match.analysis',
  },
  {
    fallback: 'Formazioni',
    key: 'officials',
    labelKey: 'compare.tabs.formations',
    testID: 'tab.match.officials',
  },
  {
    fallback: 'Duelli',
    key: 'duels',
    labelKey: 'compare.tabs.duels',
    testID: 'tab.match.combinedFormations',
  },
];

const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1]!, 16);
  const g = parseInt(m[2]!, 16);
  const b = parseInt(m[3]!, 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const hashString = (value: string): number => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
};

const toNumericId = (value: string | number | null | undefined, fallbackSeed: string): number => {
  const parsed = Number(value);
  if (Number.isFinite(parsed)) return parsed;
  return hashString(fallbackSeed) || 1;
};

const createSyntheticMatchId = (homeTeamId: string, awayTeamId: string): number => {
  const hash = hashString(`${homeTeamId}:${awayTeamId}`) || 1;
  return -Math.min(hash, 2_147_483_647);
};

const buildFallbackTeam = (id: string): Team => ({
  id: String(id),
  logo: null,
  name: `Team ${id}`,
  shortCode: null,
});

export function DuelsAdhocScreen() {
  registerHomepageDuelsI18n();
  const rawParams = useLocalSearchParams();
  const params = rawParams as unknown as Record<string, string | string[] | undefined>;
  const parsed = ParamsSchema.safeParse({
    awayLeagueId:
      typeof params.awayLeagueId === 'string'
        ? params.awayLeagueId
        : Array.isArray(params.awayLeagueId)
          ? params.awayLeagueId[0]
          : undefined,
    awayTeamId:
      typeof params.awayTeamId === 'string'
        ? params.awayTeamId
        : Array.isArray(params.awayTeamId)
          ? params.awayTeamId[0]
          : undefined,
    homeLeagueId:
      typeof params.homeLeagueId === 'string'
        ? params.homeLeagueId
        : Array.isArray(params.homeLeagueId)
          ? params.homeLeagueId[0]
          : undefined,
    homeSeasonId:
      typeof params.homeSeasonId === 'string'
        ? params.homeSeasonId
        : Array.isArray(params.homeSeasonId)
          ? params.homeSeasonId[0]
          : undefined,
    homeTeamId:
      typeof params.homeTeamId === 'string'
        ? params.homeTeamId
        : Array.isArray(params.homeTeamId)
          ? params.homeTeamId[0]
          : undefined,
    awaySeasonId:
      typeof params.awaySeasonId === 'string'
        ? params.awaySeasonId
        : Array.isArray(params.awaySeasonId)
          ? params.awaySeasonId[0]
          : undefined,
  });

  const parsedParams = parsed.success ? parsed.data : null;
  const paramsHomeTeamId = parsedParams?.homeTeamId ?? '';
  const paramsAwayTeamId = parsedParams?.awayTeamId ?? '';
  const homeLeagueId = parsedParams?.homeLeagueId ?? '';
  const awayLeagueId = parsedParams?.awayLeagueId ?? '';
  const homeSeasonId = parsedParams?.homeSeasonId ?? '';
  const awaySeasonId = parsedParams?.awaySeasonId ?? '';
  const leagueIdToUse = homeLeagueId || awayLeagueId || '';
  const seasonIdToUse = homeSeasonId || awaySeasonId || '';
  const sameLeague = Boolean(
    homeLeagueId && awayLeagueId && String(homeLeagueId) === String(awayLeagueId),
  );

  const [activeTab, setActiveTab] = useState<DuelsTab>('compare');
  const [homeTeam, setHomeTeam] = useState<Team | null>(null);
  const [awayTeam, setAwayTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [marketFamily, setMarketFamily] = useState<MarketFamily | null>(null);
  const pickerEnabled = isMatchPreMatchMarketPickerEnabled();
  const theme = useAppTheme();
  const brandBlue = theme.colors.matchBrand ?? theme.colors.info;
  const styles = useMemo(() => createStyles(theme, brandBlue), [brandBlue, theme]);

  const duelsAdhocPerf = useMemo(() => {
    const teamsLoadedCount = Number(Boolean(homeTeam)) + Number(Boolean(awayTeam));
    const status = error ? 'error' : teamsLoadedCount < 2 ? 'empty' : 'success';

    return {
      metrics: {
        activeTab,
        sameLeague,
        screen: 'adhoc',
        teamsLoadedCount,
      },
      status,
    } as const;
  }, [activeTab, awayTeam, error, homeTeam, sameLeague]);

  useHomepagePerfOpen({
    analyticsEvent: 'Homepage.DuelsAdhoc.Perf.Open',
    loading,
    metrics: duelsAdhocPerf.metrics,
    scope: 'homepage.duels',
    status: duelsAdhocPerf.status,
  });

  useEffect(() => {
    async function run(p: { awayTeamId: string; homeTeamId: string }) {
      const fallbackHome = buildFallbackTeam(p.homeTeamId);
      const fallbackAway = buildFallbackTeam(p.awayTeamId);
      try {
        setLoading(true);
        setError(null);
        setHomeTeam(fallbackHome);
        setAwayTeam(fallbackAway);

        const [home, away] = await Promise.all([
          fetchTeamById(p.homeTeamId),
          fetchTeamById(p.awayTeamId),
        ]);
        setHomeTeam(home ?? fallbackHome);
        setAwayTeam(away ?? fallbackAway);
      } catch {
        setError(hd('compare.error', 'Si e verificato un errore durante il caricamento dei dati'));
      } finally {
        setLoading(false);
      }
    }

    if (!paramsHomeTeamId || !paramsAwayTeamId) {
      setError(hd('compare.missingIds', 'ID squadre mancanti'));
      setLoading(false);
      return;
    }
    void run({ awayTeamId: paramsAwayTeamId, homeTeamId: paramsHomeTeamId });
  }, [paramsAwayTeamId, paramsHomeTeamId]);

  useEffect(() => {
    if (!paramsHomeTeamId || !paramsAwayTeamId) {
      setMarketFamily(null);
      return;
    }
    setMarketFamily(pickerEnabled ? null : 'statistics');
  }, [paramsAwayTeamId, paramsHomeTeamId, pickerEnabled]);

  useEffect(() => {
    const payload = parsed.success
      ? {
          awayLeagueId: awayLeagueId || undefined,
          awaySeasonId: awaySeasonId || undefined,
          awayTeamId: paramsAwayTeamId,
          homeLeagueId: homeLeagueId || undefined,
          homeSeasonId: homeSeasonId || undefined,
          homeTeamId: paramsHomeTeamId,
        }
      : { invalid: true };

    track('Duels.Opened', { screen: 'adhoc' });
    logger.info(DUELS_SCOPE, 'adhoc:enter', payload);
  }, [
    awayLeagueId,
    awaySeasonId,
    homeLeagueId,
    homeSeasonId,
    paramsAwayTeamId,
    paramsHomeTeamId,
    parsed.success,
  ]);

  const syntheticMatchData = useMemo<MatchData | null>(() => {
    if (!homeTeam || !awayTeam || !paramsHomeTeamId || !paramsAwayTeamId) return null;

    const syntheticId = createSyntheticMatchId(paramsHomeTeamId, paramsAwayTeamId);
    const homeTeamNumericId = toNumericId(homeTeam.id, `home:${paramsHomeTeamId}`);
    const awayTeamNumericId = toNumericId(awayTeam.id, `away:${paramsAwayTeamId}`);
    const leagueNumericId = toNumericId(
      leagueIdToUse,
      `duel:${paramsHomeTeamId}:${paramsAwayTeamId}`,
    );
    const seasonNumericId = seasonIdToUse
      ? toNumericId(seasonIdToUse, `season:${paramsHomeTeamId}:${paramsAwayTeamId}`)
      : null;

    return {
      away_team: {
        id: awayTeamNumericId,
        logo: awayTeam.logo ?? null,
        name: awayTeam.name,
        venue_name: null,
      },
      away_team_id: awayTeamNumericId,
      centerLabel: t('common.vs', 'VS').toUpperCase(),
      date: new Date().toISOString(),
      home_team: {
        id: homeTeamNumericId,
        logo: homeTeam.logo ?? null,
        name: homeTeam.name,
        venue_name: null,
      },
      home_team_id: homeTeamNumericId,
      id: syntheticId,
      isSynthetic: true,
      league: {
        current_season_name: hd('compare.synthetic.season', 'Ad hoc'),
        id: leagueNumericId,
        name: hd('compare.synthetic.league', 'Duelli'),
        season: seasonNumericId,
        sub_type: null,
      },
      league_id: leagueNumericId,
      name_round: hd('compare.synthetic.round', 'Confronto'),
      referee: { common_name: 'N/D' },
      round: hd('compare.synthetic.round', 'Confronto'),
      score_away: null,
      score_home: null,
      season_id: seasonNumericId,
      status: 'NS',
    };
  }, [awayTeam, homeTeam, leagueIdToUse, paramsAwayTeamId, paramsHomeTeamId, seasonIdToUse]);

  const handleTabChange = (next: DuelsTab) => {
    if (next === activeTab) return;
    setActiveTab(next);
    track('Duels.Adhoc.TabChanged', { tab: next });
    logger.info(DUELS_SCOPE, 'adhoc:tab', { tab: next });
  };

  if (loading) {
    return (
      <View style={styles.centered} testID="screen.home.duelsAdhoc.loading">
        <ActivityIndicator size="large" color={theme.colors.accent} />
        <AppText style={styles.loadingText}>
          {hd('compare.loading', 'Caricamento confronto...')}
        </AppText>
      </View>
    );
  }

  if (error || !homeTeam || !awayTeam || !syntheticMatchData) {
    return (
      <View style={styles.centered} testID="screen.home.duelsAdhoc.error">
        <Text style={error ? styles.error : styles.muted}>
          {error ?? hd('compare.error.dataUnavailable', 'Dati delle squadre non disponibili')}
        </Text>
        <Button
          mode="contained"
          buttonColor={theme.colors.accent}
          textColor={theme.colors.accentContrast}
          style={styles.retry}
          labelStyle={styles.retryText}
          onPress={() => {
            track('Duels.Navigate.Official', { action: 'back' });
            router.back();
          }}
        >
          {hd('compare.back', 'Torna Indietro')}
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.root} testID="screen.home.duelsAdhoc">
      <MatchProvider
        value={{
          isFinished: false,
          loading: false,
          matchData: syntheticMatchData,
          matchEvents: EMPTY_MATCH_EVENTS,
          matchId: String(syntheticMatchData.id),
          penaltyShootout: EMPTY_PENALTY_SHOOTOUT,
          prematchMarketFamily: marketFamily,
          setPrematchMarketFamily: setMarketFamily,
        }}
      >
        <MatchHeader />
        <DuelsTopTabBar activeTab={activeTab} onChange={handleTabChange} />
        <View style={styles.content} testID="duelsAdhoc.tabContent">
          {activeTab === 'compare' ? (
            <MatchTabFrame>
              {marketFamily ? (
                <PreMatchCompareScreen
                  awayTeam={{
                    logo: awayTeam.logo ?? '',
                    name: awayTeam.name,
                  }}
                  awayTeamId={String(awayTeam.id)}
                  homeTeam={{
                    logo: homeTeam.logo ?? '',
                    name: homeTeam.name,
                  }}
                  homeTeamId={String(homeTeam.id)}
                  leagueId={leagueIdToUse}
                  marketFamily={marketFamily}
                  seasonId={seasonIdToUse || null}
                />
              ) : (
                <WaitingMarketSelection />
              )}
            </MatchTabFrame>
          ) : null}
          {activeTab === 'analysis' ? (
            <MatchTabFrame>
              {marketFamily ? (
                <PreMatchAnalysisScreen
                  awayTeam={{
                    id: String(awayTeam.id),
                    logo: awayTeam.logo ?? '',
                    name: awayTeam.name,
                  }}
                  homeTeam={{
                    id: String(homeTeam.id),
                    logo: homeTeam.logo ?? '',
                    name: homeTeam.name,
                  }}
                  awayLeagueId={awayLeagueId || leagueIdToUse}
                  homeLeagueId={homeLeagueId || leagueIdToUse}
                  leagueId={leagueIdToUse}
                  marketFamily={marketFamily}
                  seasonId={seasonIdToUse || null}
                />
              ) : (
                <WaitingMarketSelection />
              )}
            </MatchTabFrame>
          ) : null}
          {activeTab === 'officials' ? (
            <MatchTabFrame>
              <OfficialsTabScreen
                matchData={{
                  away_team: { logo: awayTeam.logo ?? null },
                  away_team_id: awayTeam.id,
                  date: syntheticMatchData.date,
                  home_team: { logo: homeTeam.logo ?? null },
                  home_team_id: homeTeam.id,
                  id: syntheticMatchData.id,
                  season_id: syntheticMatchData.season_id ?? null,
                  status: syntheticMatchData.status,
                }}
                teams={{
                  awayTeam: { logo: awayTeam.logo ?? null, name: awayTeam.name },
                  awayTeamId: awayTeam.id,
                  homeTeam: { logo: homeTeam.logo ?? null, name: homeTeam.name },
                  homeTeamId: homeTeam.id,
                }}
              />
            </MatchTabFrame>
          ) : null}
          {activeTab === 'duels' ? (
            <MatchTabFrame>
              <CombinedFormationsScreen
                matchData={{
                  away_team: { logo: awayTeam.logo ?? null },
                  away_team_id: awayTeam.id,
                  away_team_logo: awayTeam.logo ?? null,
                  home_team: { logo: homeTeam.logo ?? null },
                  home_team_id: homeTeam.id,
                  home_team_logo: homeTeam.logo ?? null,
                  id: syntheticMatchData.id,
                  league_id: syntheticMatchData.league_id,
                  season_id: syntheticMatchData.season_id ?? null,
                }}
              />
            </MatchTabFrame>
          ) : null}
        </View>
        <MarketFamilyPickerModal
          visible={pickerEnabled && marketFamily === null}
          onSelect={setMarketFamily}
        />
      </MatchProvider>
    </View>
  );
}

function DuelsTopTabBar({
  activeTab,
  onChange,
}: {
  activeTab: DuelsTab;
  onChange: (tab: DuelsTab) => void;
}) {
  const theme = useAppTheme();
  const brandBlue = theme.colors.matchBrand ?? theme.colors.info;
  const inactiveColor = withAlpha(theme.colors.white, 0.6);
  const styles = useMemo(() => createTabStyles(theme, brandBlue), [brandBlue, theme]);

  return (
    <ScrollView
      horizontal
      bounces={false}
      showsHorizontalScrollIndicator={false}
      style={styles.tabBar}
      contentContainerStyle={styles.tabBarContent}
      testID="duelsAdhoc.tabs"
    >
      {TAB_CONFIG.map((tab) => {
        const active = activeTab === tab.key;
        const label = hd(tab.labelKey, tab.fallback);
        return (
          <TouchableRipple
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(tab.key)}
            style={styles.tabItem}
            testID={tab.testID}
          >
            <View style={styles.tabInner}>
              <AppText
                style={[styles.tabLabel, { color: active ? theme.colors.white : inactiveColor }]}
              >
                {label}
              </AppText>
              <View style={[styles.tabIndicator, active ? styles.tabIndicatorActive : null]} />
            </View>
          </TouchableRipple>
        );
      })}
    </ScrollView>
  );
}

function WaitingMarketSelection() {
  const theme = useAppTheme();
  const styles = useMemo<{ center: ViewStyle; message: TextStyle }>(
    () => ({
      center: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        padding: theme.spacing.xl,
      },
      message: {
        color: theme.colors.textPrimary,
        textAlign: 'center',
      },
    }),
    [theme],
  );

  return (
    <View style={styles.center}>
      <AppText style={styles.message}>
        {t(
          'match.prematch.marketPicker.waitingSelection',
          'Seleziona il tipo di mercati per continuare',
        )}
      </AppText>
    </View>
  );
}

const createStyles = (
  theme: ReturnType<typeof useAppTheme>,
  brandBlue: string,
): DuelsScreenStyles => ({
  centered: {
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  content: {
    backgroundColor: theme.colors.transparent,
    flex: 1,
  },
  error: { color: theme.colors.danger, textAlign: 'center' },
  loadingText: { color: theme.colors.textPrimary, marginTop: theme.spacing.sm },
  muted: { color: theme.colors.textMuted, textAlign: 'center' },
  retry: {
    alignItems: 'center',
    backgroundColor: brandBlue,
    borderRadius: RADII.sm,
    marginTop: SPACING.md,
  },
  retryText: {
    color: theme.colors.accentContrast,
    textTransform: 'none',
  },
  root: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },
});

const createTabStyles = (
  theme: ReturnType<typeof useAppTheme>,
  brandBlue: string,
): DuelsTabStyles => ({
  tabBar: {
    backgroundColor: brandBlue,
    flexGrow: 0,
  },
  tabBarContent: {
    alignItems: 'stretch',
    flexGrow: 1,
  },
  tabIndicator: {
    backgroundColor: theme.colors.transparent,
    height: 2,
    marginTop: theme.spacing.xs,
    width: '100%',
  },
  tabIndicatorActive: {
    backgroundColor: theme.colors.white,
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  tabItem: {
    minWidth: 112,
  },
  tabLabel: {
    fontFamily: theme.textVariants.tabLabel.fontFamily,
    fontSize: theme.textVariants.tabLabel.fontSize,
    textTransform: 'none',
  },
});
