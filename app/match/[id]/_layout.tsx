// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import {
  MatchData,
  MatchEventItem,
  MatchEvents,
  MatchProvider,
} from '@/app-lib/match/MatchContext';
import { MatchHeader } from '@/app-lib/match/MatchHeader';
import { isMatchPreMatchMarketPickerEnabled } from '@/core/flags';
import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';
import { MarketFamilyPickerModal } from '@/shared/components/MarketFamilyPickerModal';
import type { MarketFamily } from '@/shared/markets/types';

export default function MatchDetailLayout() {
  const { id } = useLocalSearchParams();
  const matchId = Array.isArray(id) ? id[0] : id;
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const theme = useAppTheme();
  const [matchEvents, setMatchEvents] = useState<MatchEvents>({
    home: [],
    away: [],
  });
  const [prematchMarketFamily, setPrematchMarketFamily] = useState<MarketFamily | null>(null);
  const pickerEnabled = isMatchPreMatchMarketPickerEnabled();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        backButton: {
          backgroundColor: theme.colors.accent,
          borderRadius: theme.radius.sm,
          marginTop: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
        },
        backButtonText: {
          color: theme.colors.accentContrast,
          fontFamily: theme.textVariants.label.fontFamily,
        },
        center: {
          alignItems: 'center',
          flex: 1,
          justifyContent: 'center',
        },
        errorText: {
          color: theme.colors.textMuted,
        },
        flex: {
          flex: 1,
        },
        loadingText: {
          color: theme.colors.textPrimary,
          marginTop: theme.spacing.sm,
        },
        root: {
          backgroundColor: theme.colors.background,
          flex: 1,
        },
      }),
    [theme],
  );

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
            home_team:teams!home_team_id(id, name, logo, venue_name),
            away_team:teams!away_team_id(id, name, logo),
            referee:referees(id, common_name),
            league:leagues(id, name, season, current_season_name)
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
        const homePlayerGoals: Record<
          number,
          MatchEventItem & { minutes: Array<number | string> }
        > = {};
        const awayPlayerGoals: Record<
          number,
          MatchEventItem & { minutes: Array<number | string> }
        > = {};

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

        const getMinuteSortValue = (value: number | string) => {
          if (typeof value === 'number') return value;
          const numbers = String(value).match(/\d+/g);
          return numbers?.length ? Number(numbers[0]) : 0;
        };
        homeEvents.sort((a, b) => getMinuteSortValue(a.minute) - getMinuteSortValue(b.minute));
        awayEvents.sort((a, b) => getMinuteSortValue(a.minute) - getMinuteSortValue(b.minute));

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
  }, [matchId]);

  useEffect(() => {
    setPrematchMarketFamily(null);
  }, [matchId]);

  const statusValue = String(matchData?.status ?? '')
    .trim()
    .toUpperCase();
  const isFinished =
    statusValue === 'FT' ||
    statusValue === 'AET' ||
    statusValue === 'PEN' ||
    statusValue.startsWith('FT');

  useEffect(() => {
    if (!matchData || isFinished) return;
    if (!pickerEnabled) {
      setPrematchMarketFamily('statistics');
    }
  }, [isFinished, matchData, pickerEnabled]);

  if (loading) {
    return (
      <View style={styles.root}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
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
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Torna Indietro</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <MatchProvider
        value={{
          matchId: String(matchId ?? ''),
          isFinished,
          loading,
          matchData,
          matchEvents,
          prematchMarketFamily,
          setPrematchMarketFamily,
        }}
      >
        <MatchHeader />
        <View style={styles.flex}>
          <Slot />
        </View>
        <MarketFamilyPickerModal
          visible={!isFinished && pickerEnabled && prematchMarketFamily === null}
          onSelect={setPrematchMarketFamily}
        />
      </MatchProvider>
    </View>
  );
}
