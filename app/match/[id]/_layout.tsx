// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { MatchData, MatchEventItem, MatchEvents, MatchProvider } from '@/app-lib/match/MatchContext';
import { MatchHeader } from '@/app-lib/match/MatchHeader';
import { supabase } from '@/core/supabase';
import { leagueTokens } from '@/modules/leagues/detail/constants/tokens';

export default function MatchDetailLayout() {
  const { id } = useLocalSearchParams();
  const matchId = Array.isArray(id) ? id[0] : id;
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [matchEvents, setMatchEvents] = useState<MatchEvents>({
    home: [],
    away: [],
  });

  const fetchMatchData = async () => {
    if (!supabase || !matchId) return;

    try {
      setLoading(true);
      setError(null);

      const matchAbortController = new AbortController();
      const matchTimeoutId = setTimeout(() => matchAbortController.abort(), 10000);

      const { data, error } = await supabase
        .from('fixtures')
        .select(
          `
            *,
            home_team:teams!home_team_id(id, name, logo),
            away_team:teams!away_team_id(id, name, logo),
            referee:referees(id, common_name)
          `,
        )
        .eq('id', matchId)
        .abortSignal(matchAbortController.signal)
        .single();

      clearTimeout(matchTimeoutId);

      if (error) {
        setError('Si è verificato un errore durante il caricamento della partita');
        return;
      }

      setMatchData(data);

      if (data?.status === 'FT') {
        const eventsAbortController = new AbortController();
        const eventsTimeoutId = setTimeout(() => eventsAbortController.abort(), 8000);

        const { data: eventsData } = await supabase
          .from('events')
          .select(
            `
              *,
              type(id, name),
              player:players!player_id(id, name, display_name, team_id)
            `,
          )
          .eq('fixture_id', matchId)
          .in('type', [14, 15, 16, 20])
          .not('player_id', 'is', null)
          .abortSignal(eventsAbortController.signal)
          .order('minute');

        clearTimeout(eventsTimeoutId);

        const homeEvents: MatchEventItem[] = [];
        const awayEvents: MatchEventItem[] = [];
        const homePlayerGoals: Record<number, MatchEventItem & { minutes: Array<number | string> }> = {};
        const awayPlayerGoals: Record<number, MatchEventItem & { minutes: Array<number | string> }> = {};

        eventsData?.forEach((event) => {
          if (!event.player_id) {
            return;
          }

          const playerIsHomeTeam = event.player?.team_id === data.home_team_id;
          const benefitsHomeTeam = event.type?.id === 15 ? !playerIsHomeTeam : playerIsHomeTeam;

          const eventObj: MatchEventItem = {
            id: event.id,
            type: event.type?.id,
            name: event.player?.name,
            display_name: event.player?.display_name,
            minute: event.minute,
            player_id: event.player_id,
          };

          if (benefitsHomeTeam) {
            if ([14, 15, 16].includes(event.type?.id)) {
              const playerId = event.player_id;
              if (!homePlayerGoals[playerId]) {
                homePlayerGoals[playerId] = { ...eventObj, minutes: [] };
              }
              homePlayerGoals[playerId].minutes.push(event.minute);
            } else {
              homeEvents.push(eventObj);
            }
          } else {
            if ([14, 15, 16].includes(event.type?.id)) {
              const playerId = event.player_id;
              if (!awayPlayerGoals[playerId]) {
                awayPlayerGoals[playerId] = { ...eventObj, minutes: [] };
              }
              awayPlayerGoals[playerId].minutes.push(event.minute);
            } else {
              awayEvents.push(eventObj);
            }
          }
        });

        Object.values(homePlayerGoals).forEach((playerGoal) => {
          homeEvents.push({
            ...playerGoal,
            minute: playerGoal.minutes.join(', '),
          });
        });

        Object.values(awayPlayerGoals).forEach((playerGoal) => {
          awayEvents.push({
            ...playerGoal,
            minute: playerGoal.minutes.join(', '),
          });
        });

        setMatchEvents({ home: homeEvents, away: awayEvents });
      }
    } catch (_err) {
      setError('Si è verificato un errore durante il caricamento dei dati');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);

  if (loading) {
    return (
      <View style={styles.root}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={leagueTokens.colors.highlight} />
          <Text style={styles.loadingText}>Caricamento partita...</Text>
        </View>
      </View>
    );
  }

  if (error || !matchData) {
    return (
      <View style={styles.root}>
        <View style={styles.center}>
          <Text style={styles.errorText}>
            {error || 'Nessun dato disponibile per questa partita'}
          </Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Torna Indietro</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const isFinished = matchData.status === 'FT';

  return (
    <View style={styles.root}>
      <MatchProvider
        value={{
          matchId: String(matchId ?? ''),
          isFinished,
          loading,
          matchData,
          matchEvents,
        }}
      >
        <MatchHeader />
        <View style={styles.flex}>
          <Slot />
        </View>
      </MatchProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    backgroundColor: leagueTokens.colors.highlight,
    borderRadius: 8,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backButtonText: {
    color: leagueTokens.colors.background,
    fontWeight: 'bold',
  },
  center: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  errorText: {
    color: leagueTokens.colors.cardMuted,
  },
  flex: {
    flex: 1,
  },
  loadingText: {
    color: leagueTokens.colors.text,
    marginTop: 8,
  },
  root: {
    backgroundColor: leagueTokens.colors.background,
    flex: 1,
  },
});
