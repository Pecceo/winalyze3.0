// File: app/player/[id].tsx
// Descrizione: Layout dettaglio giocatore con loader legacy e Slot per le tab top.
// Responsabilità: Gestisce il fetch dati e delega il contenuto alle tab del dominio player.

import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { pd, registerPlayerDetailI18n } from '@/app-lib/player/i18n/register';
import { PlayerProvider, type PlayerData } from '@/app-lib/player/PlayerContext';
import { PlayerHeader } from '@/app-lib/player/PlayerHeader';
import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';
import {
  buildPlayerCompetitionScope,
  resolvePlayerSeasonKey,
  type PlayerCompetitionOption,
} from '@/modules/player/common/competitionScope';
import { getPlayerHeaderReadModel } from '@/modules/route-headers/services';

export default function PlayerDetailLayout() {
  registerPlayerDetailI18n();
  const theme = useAppTheme();
  const { id } = useLocalSearchParams();
  const playerIdParam = Array.isArray(id) ? id[0] : id;

  const [playerData, setPlayerData] = useState<PlayerData | null>(null);
  const [competitionOptions, setCompetitionOptions] = useState<PlayerCompetitionOption[]>([]);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<number | null>(null);
  const [selectedSeasonKey, setSelectedSeasonKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const styles = useMemo(
    () =>
      ({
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
      }) as const,
    [theme],
  );

  useEffect(() => {
    if (!supabase || !playerIdParam) {
      setPlayerData(null);
      setCompetitionOptions([]);
      setSelectedCompetitionId(null);
      setSelectedSeasonKey(null);
      setLoading(false);
      return;
    }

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
      setSelectedSeasonKey(null);
      setLoading(false);
      return;
    }

    let active = true;
    const abortController = new AbortController();

    void getPlayerHeaderReadModel(playerIdNum, abortController.signal, supabase)
      .then((readModel) => {
        if (!active) return;
        if (!readModel) {
          setError(
            pd(
              'layout.loadPlayerError',
              'Si è verificato un errore durante il caricamento del giocatore',
            ),
          );
          setCompetitionOptions([]);
          setSelectedSeasonKey(null);
          return;
        }

        setCompetitionOptions(readModel.competitionOptions);
        setPlayerData(readModel.playerData);
      })
      .catch(() => {
        if (!active) return;
        setError(
          pd('layout.loadDataError', 'Si è verificato un errore durante il caricamento dei dati'),
        );
        setCompetitionOptions([]);
        setSelectedSeasonKey(null);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      abortController.abort();
    };
  }, [playerIdParam]);

  useEffect(() => {
    const normalizedCompetitionId =
      selectedCompetitionId !== null &&
      !competitionOptions.some((option) => option.leagueId === selectedCompetitionId)
        ? null
        : selectedCompetitionId;

    if (normalizedCompetitionId !== selectedCompetitionId) {
      setSelectedCompetitionId(null);
      return;
    }

    const resolvedSeasonKey = resolvePlayerSeasonKey({
      options: competitionOptions,
      selectedCompetitionId: normalizedCompetitionId,
      selectedSeasonKey,
    });

    if (resolvedSeasonKey !== selectedSeasonKey) {
      setSelectedSeasonKey(resolvedSeasonKey);
    }
  }, [competitionOptions, selectedCompetitionId, selectedSeasonKey]);

  const competitionScope = useMemo(
    () =>
      buildPlayerCompetitionScope({
        selectedCompetitionId,
        selectedSeasonKey,
        options: competitionOptions,
      }),
    [competitionOptions, selectedCompetitionId, selectedSeasonKey],
  );

  if (loading) {
    return (
      <View style={[styles.root, styles.centered]} testID="screen.player.loading">
        <ActivityIndicator size="large" color={theme.colors.info} />
        <Text style={styles.loadingText}>
          {pd('layout.loadingPlayer', 'Caricamento giocatore...')}
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.root, styles.centered]} testID="screen.player.error">
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.back()}
          testID="player.error.back"
        >
          <Text style={styles.primaryBtnText}>{pd('layout.goBack', 'Torna indietro')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!playerData) {
    return (
      <View style={[styles.root, styles.centered]} testID="screen.player.empty">
        <Text style={styles.mutedText}>
          {pd('layout.noData', 'Nessun dato disponibile per questo giocatore')}
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.back()}
          testID="player.empty.back"
        >
          <Text style={styles.primaryBtnText}>{pd('layout.goBack', 'Torna indietro')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root} testID="screen.player">
      <PlayerProvider
        value={{
          playerId: String(playerIdParam ?? ''),
          playerData,
          competitionOptions,
          selectedCompetitionId,
          setSelectedCompetitionId,
          selectedSeasonKey,
          setSelectedSeasonKey,
          competitionScope,
        }}
      >
        <PlayerHeader />
        <View style={styles.content} testID="screen.player.content">
          <Slot />
        </View>
      </PlayerProvider>
    </View>
  );
}
