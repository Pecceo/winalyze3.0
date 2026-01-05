// File: src/modules/match/completed/formations/screens/MatchFormationsTabScreen.tsx
// Schermo sottile: header (TeamHeader), campo (FormationField + PlayersGrid), sostituzioni (filter + list)

// Import librerie esterne
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import * as RN from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isMatchCompletedFormationsEnabled } from '@/core/flags';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { FormationField } from '../components/FormationField';
import { LoadingState } from '../components/LoadingState';
import { PlayersGrid } from '../components/PlayersGrid';
import { PlayerStatsModal } from '../components/PlayerStatsModal';
import { SubstitutionsFilter } from '../components/SubstitutionsFilter';
import { SubstitutionsList } from '../components/SubstitutionsList';
import { TeamHeader } from '../components/TeamHeader';
import { tokens } from '../constants/ui';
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
  const [selected, setSelected] = useState<{ id?: string | number; name?: string } | null>(null);

  // Feature flag guard
  const enabled = isMatchCompletedFormationsEnabled();
  useEffect(() => {
    if (!enabled) track('Match.Completed.Formations.Disabled', { fixtureId });
  }, [enabled, fixtureId]);
  if (!enabled)
    return <AppErrorState title={mf('disabled', 'Funzione temporaneamente disabilitata')} />;

  const formations = useMatchFormations({
    fixtureId,
    homeTeamId: home.id,
    awayTeamId: away.id,
  });

  const subs = useMatchSubstitutions({ fixtureId, homeTeamId: home.id, awayTeamId: away.id });

  const onPressPlayer = (id: string | number) => {
    const p = [...formations.playersHome, ...formations.playersAway].find(
      (x) => String(x.id) === String(id),
    );
    setSelected(p ? { id, name: p.name } : { id });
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
      ? playerStatsQ.data[0] ?? null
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

  return (
    <QueryState
      isLoading={formations.isLoading}
      error={formations.isError ? formations.error : null}
      isEmpty={false}
      renderLoading={() => (
        <LoadingState label={mf('loading', 'Caricamento formazioni...')} />
      )}
      renderError={() => (
        <AppErrorState title={mf('error.generic', 'Si e verificato un errore')} />
      )}
    >
      <RN.ScrollView contentContainerStyle={styles.container}>
        {/* Headers */}
        <RN.View style={styles.headers}>
          <RN.View style={styles.headerItem}>
            <TeamHeader
              {...(home.logo ? { logo: home.logo } : {})}
              {...(home.name ? { name: home.name } : {})}
              {...(formations.formationHome ? { module: `(${formations.formationHome})` } : {})}
            />
          </RN.View>
          <RN.View style={styles.headerItem}>
            <TeamHeader
              {...(away.logo ? { logo: away.logo } : {})}
              {...(away.name ? { name: away.name } : {})}
              {...(formations.formationAway ? { module: `(${formations.formationAway})` } : {})}
            />
          </RN.View>
        </RN.View>

        {/* Field */}
        <FormationField
          {...(home.logo ? { homeLogo: home.logo } : {})}
          {...(away.logo ? { awayLogo: away.logo } : {})}
        >
          <RN.View style={styles.grids}>
            <PlayersGrid
            players={formations.playersHome}
            team="home"
            {...(formations.mvpPlayerId ? { mvpId: formations.mvpPlayerId } : {})}
            onPress={onPressPlayer}
          />
          <PlayersGrid
            players={formations.playersAway}
            team="away"
            {...(formations.mvpPlayerId ? { mvpId: formations.mvpPlayerId } : {})}
            onPress={onPressPlayer}
          />
        </RN.View>
      </FormationField>

      {/* Substitutions */}
      <RN.View style={styles.subsCard}>
        <SubstitutionsFilter
          value={subs.filter}
          onChange={subs.setFilter}
          {...(home.logo ? { homeLogo: home.logo } : {})}
          {...(away.logo ? { awayLogo: away.logo } : {})}
        />

        {subs.isLoading ? (
          <LoadingState label={mf('subs.loading', 'Caricamento sostituzioni...')} />
        ) : subs.isError ? (
          <AppErrorState
            title={mf('subs.error.generic', 'Errore nel caricamento sostituzioni')}
          />
        ) : subs.isEmpty ? (
          <AppEmptyState title={mf('subs.empty', 'Nessuna sostituzione disponibile')} />
        ) : subs.filter === 'all' ? (
          <RN.View style={styles.subsAllWrap}>
            <RN.Text style={styles.subsTitle}>{mf('subs.filter.home', 'Casa')}</RN.Text>
            <SubstitutionsList items={subs.grouped.home} team="home" />
            <RN.Text style={[styles.subsTitle, { marginTop: tokens.spacing.lg }]}>
              {mf('subs.filter.away', 'Trasferta')}
            </RN.Text>
            <SubstitutionsList items={subs.grouped.away} team="away" />
          </RN.View>
        ) : (
          <SubstitutionsList
            items={subs.filtered}
            team={subs.filter === 'away' ? 'away' : 'home'}
          />
        )}
      </RN.View>

      <PlayerStatsModal
        visible={Boolean(selected?.id)}
        onClose={onCloseModal}
        onOpenProfile={onOpenProfile}
        {...(selected?.name ? { playerName: selected.name } : {})}
        {...(modalStats ? { stats: modalStats } : {})}
      />
      </RN.ScrollView>
    </QueryState>
  );
}

const styles = RN.StyleSheet.create({
  container: { flexGrow: 1 },
  grids: { flex: 1, justifyContent: 'space-around', paddingVertical: 10 },
  headerItem: { alignItems: 'center', flex: 1 },
  headers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: tokens.spacing.md,
    padding: tokens.spacing.lg,
  },
  subsCard: {
    backgroundColor: tokens.colors.bg,
    marginTop: tokens.spacing.lg,
    padding: tokens.spacing.lg,
  },
  subsAllWrap: { gap: tokens.spacing.sm },
  subsTitle: { color: tokens.colors.textSecondary, fontWeight: '700', marginBottom: tokens.spacing.sm },
});
