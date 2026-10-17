import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { formatPlayerName } from '@/app-lib/match/utils';
import { supabase } from '@/core/supabase';
import { EventIcon } from '@/shared/components/EventIcon';
import { Image } from '@/shared/components/SafeImage';

const UNAVAILABLE_PLAYER_COLORS = {
  awayAccent: '#ef4444',
  border: '#e5e7eb',
  homeAccent: '#3b82f6',
  mutedText: '#6b7280',
  neutralSurface: '#f3f4f6',
  primaryText: '#1f2937',
  white: '#ffffff',
} as const;

type UnavailablePlayer = {
  player_id: string;
  team_id: string;
  type_id: number;
  player?: {
    display_name?: string | null;
    jersey?: string | null;
    image_path?: string | null;
  } | null;
  type?: { name?: string | null } | null;
};

type TeamSide = 'home' | 'away';

interface UnavailablePlayersProps {
  matchData: {
    id: string;
    home_team_id: string;
    away_team_id: string;
    home_team?: {
      logo: string;
    };
    away_team?: {
      logo: string;
    };
  };
}

export default function UnavailablePlayers({ matchData }: UnavailablePlayersProps) {
  const [unavailablePlayers, setUnavailablePlayers] = useState<{
    home: UnavailablePlayer[];
    away: UnavailablePlayer[];
  }>({
    home: [],
    away: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !matchData?.id) return;

    const fixtureIdNum = Number(matchData.id);
    if (!Number.isFinite(fixtureIdNum)) {
      setError('ID match non valido');
      setLoading(false);
      return;
    }

    let active = true;
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 8000);

    setLoading(true);
    setError(null);

    const request = supabase
      .from('sidelined')
      .select(
        `
          *,
          player:players(id, display_name, jersey, image_path),
          type(id, name)
        `,
      )
      .eq('fixture_id', fixtureIdNum)
      .abortSignal(abortController.signal);

    void Promise.resolve(request)
      .then(({ data, error: fetchError }) => {
        if (!active) return;
        if (fetchError) {
          setError('Errore nel caricamento dei giocatori indisponibili');
          return;
        }

        const rows = (data ?? []) as unknown as UnavailablePlayer[];
        const homePlayers = rows.filter((player) => player.team_id === matchData.home_team_id);
        const awayPlayers = rows.filter((player) => player.team_id === matchData.away_team_id);

        setUnavailablePlayers({
          home: homePlayers,
          away: awayPlayers,
        });
      })
      .catch(() => {
        if (active) {
          setError('Si è verificato un errore durante il caricamento dei giocatori indisponibili');
        }
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      clearTimeout(timeoutId);
      abortController.abort();
    };
  }, [matchData?.away_team_id, matchData?.home_team_id, matchData?.id]);

  const getUnavailabilityIcon = (typeId: number) => {
    const injuryTypes = [23, 587, 1918, 1994, 540, 545, 743, 1959, 535, 2017, 1916, 598, 557];

    if (injuryTypes.includes(typeId)) {
      return <EventIcon typeId={23} size="small" />;
    }

    if ([1609, 1612, 1613, 1614, 1615, 1616, 1617, 1618, 1619].includes(typeId)) {
      return <EventIcon typeId={1609} size="small" />;
    }

    if ([20, 1608, 1610, 1611].includes(typeId)) {
      return <EventIcon typeId={20} size="small" />;
    }

    return <EventIcon typeId={23} size="small" />;
  };

  const renderTeamColumn = (side: TeamSide) => {
    const isHome = side === 'home';
    const players = unavailablePlayers[side];
    const teamLogo = isHome ? matchData.home_team?.logo : matchData.away_team?.logo;

    return (
      <View style={[styles.teamColumn, isHome ? styles.teamColumnHome : styles.teamColumnAway]}>
        <View style={styles.teamHeader}>
          <Image
            source={{ uri: teamLogo }}
            style={styles.teamLogo}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        </View>

        {players.map((player, index) => (
          <View
            key={player.player_id}
            style={[styles.playerRow, index === players.length - 1 ? styles.playerRowLast : null]}
          >
            <View
              style={[
                styles.jerseyCircle,
                isHome ? styles.jerseyCircleHome : styles.jerseyCircleAway,
              ]}
            >
              <Text style={styles.jerseyText}>{player.player?.jersey || '?'}</Text>
            </View>

            <TouchableOpacity
              style={styles.playerLink}
              onPress={() => router.push(`/player/${player.player_id}`)}
            >
              <Text style={styles.playerName} numberOfLines={1}>
                {formatPlayerName(player.player?.display_name || 'Sconosciuto')}
              </Text>
              <Text style={styles.playerStatus} numberOfLines={1}>
                {player.type?.name || 'Indisponibile'}
              </Text>
            </TouchableOpacity>

            <View style={styles.iconWrap}>{getUnavailabilityIcon(player.type_id)}</View>
          </View>
        ))}

        {players.length === 0 ? (
          <Text style={styles.emptyText}>Nessun giocatore indisponibile</Text>
        ) : null}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.feedbackBlock}>
        <ActivityIndicator size="small" color={UNAVAILABLE_PLAYER_COLORS.homeAccent} />
        <Text style={styles.loadingText}>Caricamento giocatori indisponibili...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.feedbackBlock}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (unavailablePlayers.home.length === 0 && unavailablePlayers.away.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>INDISPONIBILI</Text>

      <View style={styles.columns}>
        {renderTeamColumn('home')}
        <View style={styles.divider} />
        {renderTeamColumn('away')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: {
    flex: 1,
    flexDirection: 'row',
  },
  container: {
    padding: 16,
  },
  divider: {
    backgroundColor: UNAVAILABLE_PLAYER_COLORS.border,
    marginHorizontal: 8,
    width: 1,
  },
  emptyText: {
    color: UNAVAILABLE_PLAYER_COLORS.mutedText,
    fontSize: 12,
    textAlign: 'center',
  },
  errorText: {
    color: UNAVAILABLE_PLAYER_COLORS.awayAccent,
    textAlign: 'center',
  },
  feedbackBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  iconWrap: {
    marginLeft: 8,
  },
  jerseyCircle: {
    alignItems: 'center',
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    marginRight: 8,
    width: 28,
  },
  jerseyCircleAway: {
    backgroundColor: UNAVAILABLE_PLAYER_COLORS.awayAccent,
  },
  jerseyCircleHome: {
    backgroundColor: UNAVAILABLE_PLAYER_COLORS.homeAccent,
  },
  jerseyText: {
    color: UNAVAILABLE_PLAYER_COLORS.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  loadingText: {
    color: UNAVAILABLE_PLAYER_COLORS.mutedText,
    marginTop: 8,
  },
  playerLink: {
    flex: 1,
  },
  playerName: {
    color: UNAVAILABLE_PLAYER_COLORS.primaryText,
    fontSize: 14,
    fontWeight: '500',
  },
  playerRow: {
    alignItems: 'center',
    borderBottomColor: UNAVAILABLE_PLAYER_COLORS.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingVertical: 8,
  },
  playerRowLast: {
    borderBottomWidth: 0,
  },
  playerStatus: {
    color: UNAVAILABLE_PLAYER_COLORS.mutedText,
    fontSize: 10,
    marginTop: 2,
  },
  teamColumn: {
    flex: 1,
  },
  teamColumnAway: {
    paddingLeft: 8,
  },
  teamColumnHome: {
    paddingRight: 8,
  },
  teamHeader: {
    alignItems: 'center',
    marginBottom: 12,
  },
  teamLogo: {
    backgroundColor: UNAVAILABLE_PLAYER_COLORS.neutralSurface,
    borderRadius: 16,
    height: 32,
    width: 32,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
});
