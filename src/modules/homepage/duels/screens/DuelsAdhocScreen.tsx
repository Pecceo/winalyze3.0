// File: src/modules/homepage/duels/screens/DuelsAdhocScreen.tsx
// Descrizione: Schermata di confronto ad-hoc (senza fixtureId) dopo il wizard Duels (ex Compare Teams).
// Responsabilità: Recupero dettagli squadre, orchestrazione Tab Confronta/Analisi riusando i componenti esistenti.
// Nota: Per ora supporta al meglio il caso stesso campionato; per campionati diversi mostra un avviso e usa i dati disponibili.

import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, SegmentedButtons, Surface, TouchableRipple } from 'react-native-paper';
import { z } from 'zod';

import { useHomepagePerfOpen } from '@/modules/homepage/shared/hooks/useHomepagePerfOpen';
import { track } from '@/src/core/analytics';
import { isMatchPreMatchMarketPickerEnabled } from '@/src/core/flags';
import { t } from '@/src/core/i18n';
import { logger } from '@/src/core/logger/logger';
import { MarketFamilyPickerModal } from '@/src/shared/components/MarketFamilyPickerModal';
import type { MarketFamily } from '@/src/shared/markets/types';

import { COLORS, RADII, SPACING, TYPO } from '../constants';
import { DUELS_SCOPE } from '../constants/scope';
import { DICEBEAR_AVATAR_URL } from '../constants/urls';
import { hd, registerHomepageDuelsI18n } from '../i18n/register';
import { fetchTeamById } from '../services/teams';

// Lazy-load heavy components to decouple typechecking
const PreMatchCompareScreenLazy = lazy(() =>
  import('@/modules/match/upcoming/compare').then((m) => ({ default: m.PreMatchCompareScreen })),
);
const PreMatchAnalysisScreenLazy = lazy(() =>
  import('@/modules/match/upcoming/analysis').then((m) => ({ default: m.PreMatchAnalysisScreen })),
);
const OfficialsRoute = lazy(() => import('app/match/upcoming/[id]/officials'));

// Route params validation schema
const ParamsSchema = z.object({
  homeTeamId: z.string().min(1),
  awayTeamId: z.string().min(1),
  homeLeagueId: z.string().optional(),
  awayLeagueId: z.string().optional(),
});

// Nome e ruolo: DuelsAdhocScreen — schermata di confronto senza fixture ufficiale.
// Quando viene usata: navigazione post-wizard quando non esiste fixture upcoming/live.
// Note tecniche: Lazy load di componenti pesanti; gestisce due tab locali.

export function DuelsAdhocScreen() {
  registerHomepageDuelsI18n();
  const rawParams = useLocalSearchParams();
  const params = rawParams as unknown as Record<string, string | string[] | undefined>;
  const parsed = ParamsSchema.safeParse({
    homeTeamId:
      typeof params.homeTeamId === 'string'
        ? params.homeTeamId
        : Array.isArray(params.homeTeamId)
          ? params.homeTeamId[0]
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
    awayLeagueId:
      typeof params.awayLeagueId === 'string'
        ? params.awayLeagueId
        : Array.isArray(params.awayLeagueId)
          ? params.awayLeagueId[0]
          : undefined,
  });

  const [activeTab, setActiveTab] = useState<'confronta' | 'analisi'>('confronta');
  const [homeTeam, setHomeTeam] = useState<{
    id: string;
    name: string;
    logo: string | null;
  } | null>(null);
  const [awayTeam, setAwayTeam] = useState<{
    id: string;
    name: string;
    logo: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [marketFamily, setMarketFamily] = useState<MarketFamily | null>(null);
  const pickerEnabled = isMatchPreMatchMarketPickerEnabled();

  const sameLeague = useMemo(
    () =>
      parsed.success &&
      !!parsed.data.homeLeagueId &&
      !!parsed.data.awayLeagueId &&
      String(parsed.data.homeLeagueId) === String(parsed.data.awayLeagueId),
    [parsed.success, parsed.data],
  );
  const leagueIdToUse = useMemo(
    () => (parsed.success ? String(parsed.data.homeLeagueId ?? '') : ''),
    [parsed.success, parsed.data],
  );
  const paramsHomeTeamId = parsed.success ? String(parsed.data.homeTeamId) : '';
  const paramsAwayTeamId = parsed.success ? String(parsed.data.awayTeamId) : '';
  const duelsAdhocPerf = useMemo(() => {
    const teamsLoadedCount = Number(Boolean(homeTeam)) + Number(Boolean(awayTeam));
    const status = error ? 'error' : teamsLoadedCount < 2 ? 'empty' : 'success';

    return {
      metrics: {
        sameLeague,
        screen: 'adhoc',
        teamsLoadedCount,
      },
      status,
    };
  }, [awayTeam, error, homeTeam, sameLeague]);

  useHomepagePerfOpen({
    analyticsEvent: 'Homepage.DuelsAdhoc.Perf.Open',
    loading,
    metrics: duelsAdhocPerf.metrics,
    scope: 'homepage.duels',
    status: duelsAdhocPerf.status,
  });

  useEffect(() => {
    const buildFallbackTeam = (id: string) => ({
      id: String(id),
      name: `Team ${id}`,
      logo: null,
    });

    async function run(p: { homeTeamId: string; awayTeamId: string }) {
      try {
        setLoading(true);
        setError(null);
        setHomeTeam(buildFallbackTeam(p.homeTeamId));
        setAwayTeam(buildFallbackTeam(p.awayTeamId));
        setLoading(false);

        const [h, a] = await Promise.all([
          fetchTeamById(String(p.homeTeamId)),
          fetchTeamById(String(p.awayTeamId)),
        ]);
        setHomeTeam(h);
        setAwayTeam(a);
      } catch {
        setError(hd('compare.error', 'Si e verificato un errore durante il caricamento dei dati'));
      }
    }

    if (!paramsHomeTeamId || !paramsAwayTeamId) {
      setError(hd('compare.missingIds', 'ID squadre mancanti'));
      setLoading(false);
      return;
    }
    run({ homeTeamId: paramsHomeTeamId, awayTeamId: paramsAwayTeamId });
  }, [paramsAwayTeamId, paramsHomeTeamId]);

  useEffect(() => {
    if (!paramsHomeTeamId || !paramsAwayTeamId) {
      setMarketFamily(null);
      return;
    }
    if (!pickerEnabled) {
      setMarketFamily('statistics');
      return;
    }
    setMarketFamily(null);
  }, [paramsAwayTeamId, paramsHomeTeamId, pickerEnabled]);

  // Effetti (useEffect): tracking ingresso screen
  useEffect(() => {
    track('Duels.Opened', { screen: 'adhoc' });
    logger.info(DUELS_SCOPE, 'adhoc:enter', parsed.success ? parsed.data : { invalid: true });
  }, [parsed.success]);

  const handleTabChange = (value: string) => {
    const next = value === 'analisi' ? 'analisi' : 'confronta';
    if (next === activeTab) return;
    setActiveTab(next);
    track('Duels.Adhoc.Launched', { tab: next === 'confronta' ? 'compare' : 'analysis' });
    logger.info(DUELS_SCOPE, 'adhoc:tab', { tab: next === 'confronta' ? 'compare' : 'analysis' });
  };

  if (loading) {
    return (
      <View style={styles.centered} testID="screen.home.duelsAdhoc.loading">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.muted}>{hd('compare.loading', 'Caricamento confronto...')}</Text>
      </View>
    );
  }

  if (error || !homeTeam || !awayTeam) {
    return (
      <View style={styles.centered} testID="screen.home.duelsAdhoc.error">
        <Text style={error ? styles.error : styles.muted}>
          {error ?? hd('compare.error.dataUnavailable', 'Dati delle squadre non disponibili')}
        </Text>
        <Button
          mode="contained"
          buttonColor={COLORS.primary}
          textColor={COLORS.surface}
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
    <View style={styles.safe} testID="screen.home.duelsAdhoc">
      {/* Header */}
      <View style={styles.header}>
        <TouchableRipple
          onPress={() => {
            track('Duels.Navigate.Official', { action: 'back' });
            router.back();
          }}
          accessibilityRole="button"
          accessibilityLabel={hd('compare.back', 'Torna Indietro')}
          testID="duelsAdhoc.back"
          style={styles.headerBackButton}
        >
          <Text style={styles.headerBack}>{t('common.backSymbol')}</Text>
        </TouchableRipple>
        <Text style={styles.headerTitle}>{hd('compare.header.title', 'Confronta Squadre')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Team strip */}
        <Surface style={styles.strip} elevation={1}>
          <View style={styles.teamCol}>
            <Image
              source={{ uri: homeTeam.logo ?? DICEBEAR_AVATAR_URL(homeTeam.name) }}
              style={styles.logo}
              contentFit="contain"
            />
            <Text style={styles.teamName} numberOfLines={2}>
              {homeTeam.name}
            </Text>
          </View>
          <View style={styles.vsWrap}>
            <Text style={styles.vs}>{t('common.vs')}</Text>
          </View>
          <View style={styles.teamCol}>
            <Image
              source={{ uri: awayTeam.logo ?? DICEBEAR_AVATAR_URL(awayTeam.name) }}
              style={styles.logo}
              contentFit="contain"
            />
            <Text style={styles.teamName} numberOfLines={2}>
              {awayTeam.name}
            </Text>
          </View>
        </Surface>

        {/* Cross-league notice */}
        {!sameLeague && (
          <Surface style={styles.notice} elevation={1}>
            <Text style={styles.noticeText}>
              {hd(
                'compare.crossLeagueNotice',
                'Le squadre appartengono a campionati diversi. I valori sono mostrati usando le rispettive basi dati; alcune metriche potrebbero non essere comparabili 1:1.',
              )}
            </Text>
          </Surface>
        )}

        {/* Tabs */}
        <SegmentedButtons
          value={activeTab}
          onValueChange={handleTabChange}
          style={styles.tabs}
          buttons={[
            {
              value: 'confronta',
              label: hd('compare.tabs.compare', 'Confronta'),
              accessibilityLabel: hd('compare.tabs.compare', 'Confronta'),
              testID: 'duelsAdhoc.tab.compare',
            },
            {
              value: 'analisi',
              label: hd('compare.tabs.analysis', 'Analisi'),
              accessibilityLabel: hd('compare.tabs.analysis', 'Analisi'),
              testID: 'duelsAdhoc.tab.analysis',
            },
          ]}
        />

        <Suspense
          fallback={
            <View style={styles.centered}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          }
        >
          {/* Panels */}
          <View style={styles.panel}>
            {/* Tabs Confronta/Analisi già presenti */}
            {activeTab === 'confronta' ? (
              marketFamily ? (
                <PreMatchCompareScreenLazy
                  homeTeamId={String(homeTeam.id)}
                  awayTeamId={String(awayTeam.id)}
                  leagueId={leagueIdToUse}
                  marketFamily={marketFamily}
                  homeTeam={{ name: homeTeam.name, logo: homeTeam.logo ?? '' }}
                  awayTeam={{ name: awayTeam.name, logo: awayTeam.logo ?? '' }}
                />
              ) : (
                <View style={styles.centered}>
                  <Text style={styles.muted}>
                    {t(
                      'match.prematch.marketPicker.waitingSelection',
                      'Seleziona il tipo di mercati per continuare',
                    )}
                  </Text>
                </View>
              )
            ) : marketFamily ? (
              <PreMatchAnalysisScreenLazy
                homeTeam={{
                  id: String(homeTeam.id),
                  name: homeTeam.name,
                  logo: homeTeam.logo ?? '',
                }}
                awayTeam={{
                  id: String(awayTeam.id),
                  name: awayTeam.name,
                  logo: awayTeam.logo ?? '',
                }}
                leagueId={leagueIdToUse}
                marketFamily={marketFamily}
              />
            ) : (
              <View style={styles.centered}>
                <Text style={styles.muted}>
                  {t(
                    'match.prematch.marketPicker.waitingSelection',
                    'Seleziona il tipo di mercati per continuare',
                  )}
                </Text>
              </View>
            )}

            {/* Sezione Ufficiali / Prova sempre disponibile */}
            <View style={styles.formationsBlock}>
              <View style={styles.formationsHeaderRow}>
                <Text style={styles.formationsHeaderText}>
                  {hd('compare.formations.title', 'Formazioni')}
                </Text>
              </View>
              <OfficialsRoute
                matchData={{
                  id: `adhoc-${homeTeam.id}-${awayTeam.id}`,
                  home_team_id: homeTeam.id,
                  away_team_id: awayTeam.id,
                  status: 'NS',
                  home_team: { logo: homeTeam.logo ?? null },
                  away_team: { logo: awayTeam.logo ?? null },
                }}
                teams={{
                  homeTeamId: homeTeam.id,
                  awayTeamId: awayTeam.id,
                  homeTeam: { name: homeTeam.name, logo: homeTeam.logo ?? '' },
                  awayTeam: { name: awayTeam.name, logo: awayTeam.logo ?? '' },
                }}
              />
            </View>
          </View>
        </Suspense>
      </ScrollView>
      <MarketFamilyPickerModal
        visible={pickerEnabled && marketFamily === null}
        onSelect={setMarketFamily}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  error: { color: COLORS.danger },
  formationsBlock: { marginTop: SPACING.md },
  formationsHeaderRow: { flexDirection: 'row' },
  formationsHeaderText: { color: COLORS.text, fontWeight: '600' },
  header: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    padding: SPACING.md,
  },
  headerBack: { color: COLORS.text, fontSize: 20, fontWeight: 'bold' },
  headerBackButton: {
    borderRadius: 16,
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.xs,
  },
  headerSpacer: { width: 24 },
  headerTitle: {
    color: COLORS.text,
    fontSize: TYPO.heading,
    fontWeight: '500',
    marginLeft: SPACING.md,
  },
  logo: { borderRadius: 32, height: 64, width: 64 },
  muted: { color: COLORS.muted, marginTop: SPACING.sm },
  notice: {
    backgroundColor: COLORS.success,
    borderRadius: RADII.sm,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    padding: SPACING.sm,
  },
  noticeText: { color: COLORS.surface, fontSize: 12 },
  panel: { backgroundColor: COLORS.transparent },
  retry: {
    alignItems: 'center',
    borderRadius: RADII.sm,
    marginTop: SPACING.md,
  },
  retryText: { color: COLORS.surface, textTransform: 'none' },
  safe: { backgroundColor: COLORS.transparent, flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: SPACING.lg },
  strip: {
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    marginBottom: SPACING.sm,
    padding: SPACING.md,
  },
  tabs: { backgroundColor: COLORS.surface, marginBottom: SPACING.sm },
  teamCol: { alignItems: 'center', flex: 2 },
  teamName: { color: COLORS.text, fontWeight: '500', marginTop: SPACING.sm, textAlign: 'center' },
  vs: { color: COLORS.muted, fontSize: 20, fontWeight: 'bold' },
  vsWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
