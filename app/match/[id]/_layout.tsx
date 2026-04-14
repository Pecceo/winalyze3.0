import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import type { MatchData, MatchEventItem, MatchEvents } from '@/app-lib/match/MatchContext';
import { MatchProvider } from '@/app-lib/match/MatchContext';
import { MatchHeader } from '@/app-lib/match/MatchHeader';
import { isMatchPreMatchMarketPickerEnabled } from '@/core/flags';
import { getSupabaseClient, type Tables } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';
import { MarketFamilyPickerModal } from '@/shared/components/MarketFamilyPickerModal';
import type { MarketFamily } from '@/shared/markets/types';

type MatchRouteParams = {
  id?: string | string[];
};

type MatchTeamRelation = Pick<Tables<'teams'>, 'id' | 'logo' | 'name' | 'venue_name'>;
type MatchRefereeRelation = Pick<Tables<'referees'>, 'common_name' | 'id'>;
type MatchLeagueRelation = Pick<
  Tables<'leagues'>,
  'current_season_name' | 'id' | 'name' | 'season'
>;
type MatchDetailsRow = Omit<
  Tables<'fixtures'>,
  'away_team_id' | 'date' | 'home_team_id' | 'league_id' | 'status'
> & {
  away_team: MatchTeamRelation | null;
  away_team_id: number | null;
  date: string | null;
  home_team: MatchTeamRelation | null;
  home_team_id: number | null;
  league: MatchLeagueRelation | null;
  league_id: number | null;
  referee: MatchRefereeRelation | null;
  status: string | null;
};
type MatchEventTypeRelation = Pick<Tables<'type'>, 'id' | 'name'>;
type MatchPlayerRelation = Pick<Tables<'players'>, 'display_name' | 'id' | 'name' | 'team_id'>;
type MatchEventRow = Omit<Tables<'events'>, 'type'> & {
  player: MatchPlayerRelation | null;
  type: MatchEventTypeRelation | null;
};
type QueryResult<T> = {
  data: T | null;
  error: { message?: string } | null;
};
type QueryListResult<T> = {
  data: T[] | null;
};

function toMatchData(row: MatchDetailsRow): MatchData | null {
  if (
    row.date === null ||
    row.home_team_id === null ||
    row.away_team_id === null ||
    row.league_id === null
  ) {
    return null;
  }

  return {
    id: row.id,
    status: row.status ?? '',
    date: row.date,
    league_id: row.league_id,
    home_team_id: row.home_team_id,
    away_team_id: row.away_team_id,
    referee_id: row.referee_id,
    round: row.round,
    score_home: row.score_home,
    score_away: row.score_away,
    home_team: row.home_team,
    away_team: row.away_team,
    referee: row.referee ? { common_name: row.referee.common_name } : null,
    league: row.league,
  };
}

function getMinuteSortValue(value: number | string) {
  if (typeof value === 'number') return value;
  const numbers = String(value).match(/\d+/g);
  return numbers?.length ? Number(numbers[0]) : 0;
}

export default function MatchDetailLayout() {
  const { id } = useLocalSearchParams<MatchRouteParams>();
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
      ({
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
      }) as const,
    [theme],
  );

  const fetchMatchData = async () => {
    if (!matchId) {
      setMatchData(null);
      setMatchEvents({ home: [], away: [] });
      setError('Nessun dato disponibile per questa partita');
      setLoading(false);
      return;
    }
    const numericMatchId = Number(matchId);
    if (!Number.isFinite(numericMatchId)) {
      setMatchData(null);
      setMatchEvents({ home: [], away: [] });
      setError('Nessun dato disponibile per questa partita');
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();

    try {
      setLoading(true);
      setError(null);
      setMatchEvents({ home: [], away: [] });

      const matchAbortController = new AbortController();
      const matchTimeoutId = setTimeout(() => matchAbortController.abort(), 10000);

      const { data, error: matchError } = (await supabase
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
        .eq('id', numericMatchId)
        .abortSignal(matchAbortController.signal)
        .single()) as unknown as QueryResult<MatchDetailsRow>;

      clearTimeout(matchTimeoutId);

      if (matchError) {
        setError('Si è verificato un errore durante il caricamento della partita');
        return;
      }

      if (!data) {
        setError('Nessun dato disponibile per questa partita');
        return;
      }

      const normalizedMatchData = toMatchData(data);
      if (!normalizedMatchData) {
        setError('Nessun dato disponibile per questa partita');
        return;
      }

      setMatchData(normalizedMatchData);

      if (normalizedMatchData.status === 'FT') {
        const eventsAbortController = new AbortController();
        const eventsTimeoutId = setTimeout(() => eventsAbortController.abort(), 8000);

        const { data: eventsData } = (await supabase
          .from('events')
          .select(
            `
              *,
              type(id, name),
              player:players!player_id(id, name, display_name, team_id)
            `,
          )
          .eq('fixture_id', normalizedMatchData.id)
          .in('type', [14, 15, 16, 20])
          .not('player_id', 'is', null)
          .abortSignal(eventsAbortController.signal)
          .order('minute')) as unknown as QueryListResult<MatchEventRow>;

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

          const eventTypeId = event.type?.id;
          const eventMinute = event.minute ?? 0;
          const playerIsHomeTeam = event.player?.team_id === normalizedMatchData.home_team_id;
          const benefitsHomeTeam = eventTypeId === 15 ? !playerIsHomeTeam : playerIsHomeTeam;

          const eventObj: MatchEventItem = {
            id: event.id,
            type: eventTypeId,
            name: event.player?.name,
            display_name: event.player?.display_name,
            minute: eventMinute,
            player_id: event.player_id,
          };

          if (benefitsHomeTeam) {
            if ([14, 15, 16].includes(eventTypeId ?? -1)) {
              const playerIdValue = event.player_id;
              if (!homePlayerGoals[playerIdValue]) {
                homePlayerGoals[playerIdValue] = { ...eventObj, minutes: [] };
              }
              homePlayerGoals[playerIdValue].minutes.push(eventMinute);
            } else {
              homeEvents.push(eventObj);
            }
          } else if ([14, 15, 16].includes(eventTypeId ?? -1)) {
            const playerIdValue = event.player_id;
            if (!awayPlayerGoals[playerIdValue]) {
              awayPlayerGoals[playerIdValue] = { ...eventObj, minutes: [] };
            }
            awayPlayerGoals[playerIdValue].minutes.push(eventMinute);
          } else {
            awayEvents.push(eventObj);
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

        homeEvents.sort((a, b) => getMinuteSortValue(a.minute) - getMinuteSortValue(b.minute));
        awayEvents.sort((a, b) => getMinuteSortValue(a.minute) - getMinuteSortValue(b.minute));

        setMatchEvents({ home: homeEvents, away: awayEvents });
      }
    } catch {
      setError('Si è verificato un errore durante il caricamento dei dati');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchMatchData();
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
