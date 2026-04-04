// File: app/player/[id].tsx
// Descrizione: Layout dettaglio giocatore con loader legacy e Slot per le tab top.
// Responsabilità: Gestisce il fetch dati e delega il contenuto alle tab del dominio player.

import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { pd, registerPlayerDetailI18n } from '@/app-lib/player/i18n/register';
import { PlayerProvider, type PlayerData } from '@/app-lib/player/PlayerContext';
import { PlayerHeader } from '@/app-lib/player/PlayerHeader';
import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';
import {
  buildPlayerCompetitionOptions,
  type PlayerLeagueTeamRow,
} from '@/modules/player/common/competitionOptions';
import {
  buildPlayerCompetitionScope,
  type PlayerCompetitionOption,
} from '@/modules/player/common/competitionScope';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';

type TeamWithLeagueId = PlayerData['team'] & {
  short_code?: string | null;
  league_id?: number | null;
};
type BasePlayerWithLeague = PlayerData & { league_id?: number | null };
type LeagueRow = {
  id: number;
  name: string;
  sub_type?: string | null;
  current_season_id?: number | null;
  current_season_name?: string | null;
};

export default function PlayerDetailLayout() {
  registerPlayerDetailI18n();
  const theme = useAppTheme();
  const { id } = useLocalSearchParams();
  const playerIdParam = Array.isArray(id) ? id[0] : id;

  const [playerData, setPlayerData] = useState<PlayerData | null>(null);
  const [competitionOptions, setCompetitionOptions] = useState<PlayerCompetitionOption[]>([]);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
        content: { flex: 1 },
        errorText: { color: theme.colors.danger },
        loadingText: { color: theme.colors.textMuted, marginTop: theme.spacing.sm },
        mutedText: { color: theme.colors.textMuted },
        primaryBtn: {
          backgroundColor: theme.colors.info,
          borderRadius: theme.radius.sm,
          marginTop: theme.spacing.lg,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
        },
        primaryBtnText: { color: theme.colors.white },
        root: { backgroundColor: theme.colors.background, flex: 1 },
      }),
    [theme],
  );

  const fetchPlayerData = async () => {
    if (!supabase || !playerIdParam) {
      setPlayerData(null);
      setCompetitionOptions([]);
      setSelectedCompetitionId(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const playerIdNum = Number(playerIdParam);
      if (!Number.isFinite(playerIdNum)) {
        setError(
          pd(
            'layout.loadPlayerError',
            'Si è verificato un errore durante il caricamento del giocatore',
          ),
        );
        setCompetitionOptions([]);
        return;
      }

      const { data, error } = await supabase
        .from('players')
        .select(
          `
            *,
            country:countries(id, name, flag_image),
            position:type!players_position_id_fkey(id, name),
            detailed_position:type!players_detailed_position_id_fkey(id, name),
            team:teams!fk_player_team(id, name, logo, short_code, league_id)
          `,
        )
        .eq('id', playerIdNum)
        .single();

      if (error) {
        setError(
          pd(
            'layout.loadPlayerError',
            'Si è verificato un errore durante il caricamento del giocatore',
          ),
        );
        setCompetitionOptions([]);
        return;
      }

      const basePlayer = data as unknown as BasePlayerWithLeague;
      const teamId = basePlayer?.team?.id ?? null;
      let teamColors: { primary_color?: string | null; text_color?: string | null } | null = null;
      let options: PlayerCompetitionOption[] = [];

      const teamIdNum = Number(teamId);
      if (Number.isFinite(teamIdNum)) {
        const { data: colorsRaw } = await supabase
          .from('team_colors')
          .select('primary_color, text_color')
          .eq('id', teamIdNum)
          .maybeSingle();
        teamColors = (colorsRaw ?? null) as {
          primary_color?: string | null;
          text_color?: string | null;
        } | null;

        const { data: leagueTeamsRaw } = await supabase
          .from('league_teams')
          .select(
            `
              league_id,
              season_id,
              league:leagues!league_teams_league_id_fkey(
                id,
                name,
                sub_type,
                current_season_id,
                current_season_name
              )
            `,
          )
          .eq('team_id', teamIdNum);
        options = buildPlayerCompetitionOptions((leagueTeamsRaw ?? []) as PlayerLeagueTeamRow[]);
      }

      const baseTeam = (basePlayer.team ?? null) as TeamWithLeagueId | null;
      if (!options.length) {
        const fallbackLeagueId = Number(baseTeam?.league_id ?? basePlayer.league_id);
        if (
          Number.isFinite(fallbackLeagueId) &&
          fallbackLeagueId > 0 &&
          !isHiddenLeagueId(fallbackLeagueId)
        ) {
          const { data: fallbackLeagueRaw } = await supabase
            .from('leagues')
            .select('id, name, sub_type, current_season_id, current_season_name')
            .eq('id', fallbackLeagueId)
            .maybeSingle();

          const fallbackLeague = (fallbackLeagueRaw ?? null) as LeagueRow | null;
          if (fallbackLeague?.id && fallbackLeague?.name) {
            const seasonId = Number(fallbackLeague.current_season_id);
            options = [
              {
                leagueId: fallbackLeague.id,
                leagueName: fallbackLeague.name,
                seasonId: Number.isFinite(seasonId) && seasonId > 0 ? seasonId : undefined,
                seasonName: fallbackLeague.current_season_name ?? null,
                subType: fallbackLeague.sub_type ?? null,
              },
            ];
          }
        }
      }

      setCompetitionOptions(options);

      setPlayerData({
        ...basePlayer,
        team: baseTeam
          ? {
              ...baseTeam,
              shortCode: baseTeam.shortCode ?? baseTeam.short_code ?? null,
              primaryColor: teamColors?.primary_color ?? null,
              textColor: teamColors?.text_color ?? null,
            }
          : baseTeam,
      });
    } catch {
      setError(
        pd('layout.loadDataError', 'Si è verificato un errore durante il caricamento dei dati'),
      );
      setCompetitionOptions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayerData();
  }, [playerIdParam]);

  useEffect(() => {
    if (selectedCompetitionId === null) return;
    if (!competitionOptions.some((option) => option.leagueId === selectedCompetitionId)) {
      setSelectedCompetitionId(null);
    }
  }, [competitionOptions, selectedCompetitionId]);

  const competitionScope = useMemo(
    () =>
      buildPlayerCompetitionScope({
        selectedCompetitionId,
        options: competitionOptions,
      }),
    [competitionOptions, selectedCompetitionId],
  );

  if (loading) {
    return (
      <View style={[styles.root, styles.centered]}>
        <ActivityIndicator size="large" color={theme.colors.info} />
        <Text style={styles.loadingText}>
          {pd('layout.loadingPlayer', 'Caricamento giocatore...')}
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.root, styles.centered]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.primaryBtnText}>{pd('layout.goBack', 'Torna indietro')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!playerData) {
    return (
      <View style={[styles.root, styles.centered]}>
        <Text style={styles.mutedText}>
          {pd('layout.noData', 'Nessun dato disponibile per questo giocatore')}
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.primaryBtnText}>{pd('layout.goBack', 'Torna indietro')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <PlayerProvider
        value={{
          playerId: String(playerIdParam ?? ''),
          playerData,
          competitionOptions,
          selectedCompetitionId,
          setSelectedCompetitionId,
          competitionScope,
        }}
      >
        <PlayerHeader />
        <View style={styles.content}>
          <Slot />
        </View>
      </PlayerProvider>
    </View>
  );
}
