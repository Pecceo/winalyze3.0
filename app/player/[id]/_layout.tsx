// File: app/player/[id].tsx
// Descrizione: Layout dettaglio giocatore con loader legacy e Slot per le tab top.
// Responsabilità: Gestisce il fetch dati e delega il contenuto alle tab del dominio player.

import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { PlayerProvider, type PlayerData } from '@/app-lib/player/PlayerContext';
import { PlayerHeader } from '@/app-lib/player/PlayerHeader';
import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';

export default function PlayerDetailLayout() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams();
  const playerIdParam = Array.isArray(id) ? id[0] : id;

  const [playerData, setPlayerData] = useState<PlayerData | null>(null);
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
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('players')
        .select(
          `
            *,
            country:countries(id, name, flag_image),
            position:type!players_position_id_fkey(id, name),
            detailed_position:type!players_detailed_position_id_fkey(id, name),
            team:teams!fk_player_team(id, name, logo, short_code)
          `,
        )
        .eq('id', playerIdParam)
        .single();

      if (error) {
        setError('Si è verificato un errore durante il caricamento del giocatore');
        return;
      }

      const basePlayer = data as unknown as PlayerData;
      const teamId = basePlayer?.team?.id ?? null;
      let teamColors: { primary_color?: string | null; text_color?: string | null } | null = null;

      if (teamId !== null && teamId !== undefined) {
        const { data: colorsRaw } = await supabase
          .from('team_colors')
          .select('primary_color, text_color')
          .eq('id', teamId)
          .maybeSingle();
        teamColors = (colorsRaw ?? null) as {
          primary_color?: string | null;
          text_color?: string | null;
        } | null;
      }

      const baseTeam = (basePlayer.team ?? null) as
        | (PlayerData['team'] & { short_code?: string | null })
        | null;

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
      setError('Si è verificato un errore durante il caricamento dei dati');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayerData();
  }, [playerIdParam]);

  if (loading) {
    return (
      <View style={[styles.root, styles.centered]}>
        <ActivityIndicator size="large" color={theme.colors.info} />
        <Text style={styles.loadingText}>Caricamento giocatore...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.root, styles.centered]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.primaryBtnText}>Torna Indietro</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!playerData) {
    return (
      <View style={[styles.root, styles.centered]}>
        <Text style={styles.mutedText}>Nessun dato disponibile per questo giocatore</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.primaryBtnText}>Torna Indietro</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <PlayerProvider value={{ playerId: String(playerIdParam ?? ''), playerData }}>
        <PlayerHeader />
        <View style={styles.content}>
          <Slot />
        </View>
      </PlayerProvider>
    </View>
  );
}
