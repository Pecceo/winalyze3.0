// File: src/modules/match/completed/formations/screens/MatchFormationsTabScreen.tsx
// Schermo sottile: campo (FormationField + PlayersGrid), sostituzioni (filter + list)

// Import librerie esterne
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import * as RN from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isMatchCompletedFormationsEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { FormationField } from '../components/FormationField';
import { LoadingState } from '../components/LoadingState';
import { PlayersGrid } from '../components/PlayersGrid';
import { PlayerStatsModal } from '../components/PlayerStatsModal';
import { SubstitutionsFilter } from '../components/SubstitutionsFilter';
import { SubstitutionsList } from '../components/SubstitutionsList';
import { TeamHeader } from '../components/TeamHeader';
import { useMatchFormations } from '../hooks/useMatchFormations';
import { useMatchSubstitutions } from '../hooks/useMatchSubstitutions';
import { usePlayerMatchStats } from '../hooks/usePlayerMatchStats';
import { registerMatchFormationsI18n, mf } from '../i18n/register';
import type { TPlayerMatchStatsRow } from '../services/schemas';

export function MatchFormationsTabScreen({
  fixtureId,
  home,
  away,
}: {
  fixtureId: string | number;
  home: { id: string | number; name?: string; logo?: string };
  away: { id: string | number; name?: string; logo?: string };
}) {
  registerMatchFormationsI18n();
  const [selected, setSelected] = useState<{
    id?: string | number;
    name?: string;
    photo?: string | null;
  } | null>(null);
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        container: { flexGrow: 1, paddingHorizontal: theme.spacing.sm },
        fieldLogo: {
          alignItems: 'center',
          position: 'absolute',
          right: theme.spacing.sm,
        },
        fieldLogoAway: { bottom: theme.spacing.sm, right: theme.spacing.sm },
        fieldLogoHome: { top: theme.spacing.sm },
        gridHalf: { flex: 1, justifyContent: 'center' },
        gridHalfAway: { transform: [{ translateY: theme.spacing.md }] },
        gridHalfHome: { transform: [{ translateY: theme.spacing.xs }] },
        grids: { flex: 1, justifyContent: 'space-between', paddingVertical: theme.spacing.sm },
        subsCard: {
          backgroundColor: theme.colors.transparent,
          marginTop: theme.spacing.sm,
          paddingBottom: theme.spacing.sm,
        },
        subsList: { marginTop: theme.spacing.xs },
        subsTitle: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
          marginBottom: theme.spacing.xs,
        },
      }) as const,
    [theme],
  );

  // Feature flag guard
  const enabled = isMatchCompletedFormationsEnabled();
  useEffect(() => {
    if (!enabled) track('Match.Completed.Formations.Disabled', { fixtureId });
  }, [enabled, fixtureId]);

  const formations = useMatchFormations({
    enabled,
    fixtureId,
    homeTeamId: home.id,
    awayTeamId: away.id,
  });

  const subs = useMatchSubstitutions({
    enabled,
    fixtureId,
    homeTeamId: home.id,
    awayTeamId: away.id,
  });

  const onPressPlayer = (id: string | number) => {
    const p = [...formations.playersHome, ...formations.playersAway].find(
      (x) => String(x.id) === String(id),
    );
    setSelected(p ? { id, name: p.name, photo: p.photo ?? null } : { id });
    track('Match.Completed.Formations.Modal.Opened', { playerId: id });
  };

  const onOpenProfile = () => {
    if (!selected?.id) return;
    track('Match.Completed.Formations.Navigate.Player', { playerId: selected.id });
    router.push(`/player/${selected.id}`);
  };

  const onCloseModal = () => {
    setSelected(null);
    track('Match.Completed.Formations.Modal.Closed');
  };

  const playerStatsQ = usePlayerMatchStats(
    selected?.id ? { fixtureId, playerId: selected.id } : undefined,
  );

  const modalStats = useMemo(() => {
    const first: TPlayerMatchStatsRow | null = Array.isArray(playerStatsQ.data)
      ? (playerStatsQ.data[0] ?? null)
      : null;
    const row = first;
    if (!row) return null;
    return {
      minutes_played: row.minutes_played,
      rating: row.rating,
      goals: row.goals,
      assist: row.assist,
      shots_total: row.shots_total,
      shots_on_target: row.shots_on_target,
      key_passes: row.key_passes,
      tackles: row.tackles,
      interceptions: row.interceptions,
      saves: row.saves,
      passes: row.passes,
      accurate_passes: row.accurate_passes,
      accurate_passes_percentage: row.accurate_passes_percentage,
    } as const;
  }, [playerStatsQ.data]);

  const lineupsRowsCount = Array.isArray(formations.lineups) ? formations.lineups.length : 0;
  const statisticsRowsCount = Array.isArray(formations.stats) ? formations.stats.length : 0;
  const homePlayersCount = Array.isArray(formations.playersHome)
    ? formations.playersHome.length
    : 0;
  const awayPlayersCount = Array.isArray(formations.playersAway)
    ? formations.playersAway.length
    : 0;
  const substitutionsCount = Array.isArray(subs.all) ? subs.all.length : 0;
  const visibleSubstitutionsCount = Array.isArray(subs.filtered) ? subs.filtered.length : 0;

  const perfMetrics = useMemo(
    () => ({
      lineupsRowsCount,
      statisticsRowsCount,
      homePlayersCount,
      awayPlayersCount,
      playersCount: homePlayersCount + awayPlayersCount,
      substitutionsCount,
      visibleSubstitutionsCount,
      homeFormation: formations.formationHome,
      awayFormation: formations.formationAway,
    }),
    [
      awayPlayersCount,
      formations.formationAway,
      formations.formationHome,
      homePlayersCount,
      lineupsRowsCount,
      statisticsRowsCount,
      substitutionsCount,
      visibleSubstitutionsCount,
    ],
  );
  const perfStatus: MatchPerfStatus = !enabled
    ? 'disabled'
    : formations.isError
      ? 'error'
      : homePlayersCount + awayPlayersCount + substitutionsCount > 0
        ? 'success'
        : 'empty';
  useMatchPerfOpen({
    analyticsEvent: 'Match.Completed.Formations.Perf.Open',
    loading: enabled ? formations.isLoading || subs.isLoading : false,
    metrics: perfMetrics,
    resetKey: fixtureId,
    scope: 'match.completed.formations',
    status: perfStatus,
  });

  if (!enabled)
    return (
      <AppErrorState
        title={mf('disabled', 'Funzione temporaneamente disabilitata')}
        testID="screen.match.formations.disabled"
      />
    );

  return (
    <QueryState
      isLoading={formations.isLoading}
      error={formations.isError ? true : null}
      isEmpty={false}
      renderLoading={() => (
        <RN.View testID="screen.match.formations.loading">
          <LoadingState label={mf('loading', 'Caricamento formazioni...')} />
        </RN.View>
      )}
      renderError={() => (
        <AppErrorState
          title={mf('error.generic', 'Si e verificato un errore')}
          testID="screen.match.formations.error"
        />
      )}
    >
      <RN.ScrollView contentContainerStyle={styles.container} testID="screen.match.formations">
        {/* Field */}
        <FormationField>
          <RN.View pointerEvents="none" style={[styles.fieldLogo, styles.fieldLogoHome]}>
            <TeamHeader
              {...(home.logo ? { logo: home.logo } : {})}
              {...(formations.formationHome ? { module: `(${formations.formationHome})` } : {})}
              showName={false}
              logoSize={theme.spacing['3xl']}
            />
          </RN.View>
          <RN.View pointerEvents="none" style={[styles.fieldLogo, styles.fieldLogoAway]}>
            <TeamHeader
              {...(away.logo ? { logo: away.logo } : {})}
              {...(formations.formationAway ? { module: `(${formations.formationAway})` } : {})}
              showName={false}
              logoSize={theme.spacing['3xl']}
            />
          </RN.View>
          <RN.View style={styles.grids}>
            <RN.View style={[styles.gridHalf, styles.gridHalfHome]}>
              <PlayersGrid
                players={formations.playersHome}
                team="home"
                {...(formations.mvpPlayerId ? { mvpId: formations.mvpPlayerId } : {})}
                onPress={onPressPlayer}
              />
            </RN.View>
            <RN.View style={[styles.gridHalf, styles.gridHalfAway]}>
              <PlayersGrid
                players={formations.playersAway}
                team="away"
                invertRows
                {...(formations.mvpPlayerId ? { mvpId: formations.mvpPlayerId } : {})}
                onPress={onPressPlayer}
              />
            </RN.View>
          </RN.View>
        </FormationField>

        {/* Substitutions */}
        <RN.View style={styles.subsCard}>
          {subs.isLoading ? (
            <RN.View testID="match.formations.substitutions.loading">
              <LoadingState label={mf('subs.loading', 'Caricamento sostituzioni...')} />
            </RN.View>
          ) : subs.isError ? (
            <AppErrorState
              title={mf('subs.error.generic', 'Errore nel caricamento sostituzioni')}
              testID="match.formations.substitutions.error"
            />
          ) : subs.isEmpty ? (
            <AppEmptyState
              title={mf('subs.empty', 'Nessuna sostituzione disponibile')}
              testID="match.formations.substitutions.empty"
            />
          ) : (
            <RN.View>
              <SubstitutionsFilter
                value={subs.filter}
                onChange={subs.setFilter}
                homeLogo={home.logo}
                awayLogo={away.logo}
                showAll={false}
              />
              <RN.View style={styles.subsList}>
                <SubstitutionsList
                  items={subs.filtered}
                  coachName={subs.filter === 'away' ? subs.coachAway : subs.coachHome}
                />
              </RN.View>
            </RN.View>
          )}
        </RN.View>

        <PlayerStatsModal
          visible={Boolean(selected?.id)}
          onClose={onCloseModal}
          onOpenProfile={onOpenProfile}
          {...(selected?.name ? { playerName: selected.name } : {})}
          {...(selected?.photo ? { playerImage: selected.photo } : {})}
          {...(modalStats ? { stats: modalStats } : {})}
        />
      </RN.ScrollView>
    </QueryState>
  );
}
