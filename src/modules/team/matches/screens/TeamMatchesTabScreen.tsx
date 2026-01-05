// File: src/modules/team/matches/screens/TeamMatchesTabScreen.tsx
// Descrizione: Schermo sottile per la tab "Partite" con elenco completo della stagione.

import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { logger } from '@/core/logger/logger';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { LoadingState } from '../components/LoadingState';
import { MatchItem } from '../components/MatchItem';
import { COLORS, RADII, SPACING, TYPO } from '../constants';
import { useTeamMatches } from '../hooks/useTeamMatches';
import { registerTeamMatchesI18n, tm } from '../i18n/register';
import type { TeamMatch } from '../types';

type Props = {
  teamId: string;
  leagueId?: number | null;
};

function splitMatches(matches: TeamMatch[]) {
  const sorted = [...matches].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  const upcoming: TeamMatch[] = [];
  const played: TeamMatch[] = [];

  sorted.forEach((m) => {
    if (m.status === 'FT') {
      played.push(m);
    } else {
      upcoming.push(m);
    }
  });

  // Per le giocate preferiamo mostrare le più recenti in alto
  played.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return { upcoming, played };
}

export function TeamMatchesTabScreen({ teamId, leagueId }: Props) {
  registerTeamMatchesI18n();
  const { matches, loading, error, seasonName, refetch } = useTeamMatches(teamId, leagueId);

  useEffect(() => {
    if (error) {
      logger.error('TeamMatchesTabScreen: fetch error', { error });
    }
  }, [error]);

  const { upcoming, played } = useMemo(() => splitMatches(matches), [matches]);

  return (
    <QueryState
      isLoading={loading}
      error={error ?? null}
      isEmpty={!matches.length}
      renderLoading={() => <LoadingState message={tm('loading', 'Caricamento partite...')} />}
      renderError={() => (
        <AppErrorState
          title={tm('error.generic', 'Errore nel caricamento delle partite')}
          onRetry={refetch}
          retryLabel={tm('retry', 'Riprova')}
        />
      )}
      renderEmpty={() => (
        <AppEmptyState title={tm('empty', 'Non ci sono partite per questa stagione')} />
      )}
    >
      <View style={styles.container}>
        {seasonName ? (
          <View style={styles.seasonBadge}>
            <Text style={styles.seasonText}>
              {tm('season', 'Stagione')} {seasonName}
            </Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {tm('sections.upcoming', 'Prossime partite')}
          </Text>
          {upcoming.length ? (
            upcoming.map((m) => <MatchItem key={m.id} match={m} teamId={teamId} />)
          ) : (
            <AppEmptyState title={tm('emptyStates.upcoming', 'Nessuna partita in calendario')} />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {tm('sections.played', 'Partite giocate')}
          </Text>
          {played.length ? (
            played.map((m) => <MatchItem key={m.id} match={m} teamId={teamId} />)
          ) : (
            <AppEmptyState
              title={tm('emptyStates.played', 'Non ci sono partite concluse per ora')}
            />
          )}
        </View>
      </View>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg },
  seasonBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.divider,
    borderRadius: RADII.sm,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  seasonText: { color: COLORS.text, fontSize: TYPO.body, fontWeight: '600' },
  section: {
    backgroundColor: COLORS.background,
    borderColor: COLORS.divider,
    borderRadius: RADII.md,
    borderWidth: 1,
    marginBottom: SPACING.lg,
    padding: SPACING.md,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: TYPO.heading,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
});
