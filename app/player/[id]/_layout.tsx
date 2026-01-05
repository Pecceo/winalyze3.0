/* eslint-disable react-native/no-inline-styles, react-native/no-color-literals */
// File: app/player/[id].tsx
// Descrizione: Layout dettaglio giocatore con loader legacy e Slot per le tab top.
// Responsabilità: Gestisce il fetch dati e delega il contenuto alle tab del dominio player.

import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { supabase } from '@/core/supabase';

import { PlayerProvider } from '@/app-lib/player/PlayerContext';
import { PlayerHeader } from '@/app-lib/player/PlayerHeader';

type PlayerData = {
  id: string | number;
  image_path?: string;
  display_name: string;
  captain?: boolean;
  country?: { flag_image?: string; name?: string } | null;
  position?: { name?: string } | null;
  detailed_position?: { name?: string } | null;
  jersey?: string | number | null;
  date_of_birth?: string | null;
  height?: number | null;
  weight?: number | null;
  team?: { logo?: string; name?: string } | null;
};

export default function PlayerDetailLayout() {
  const { id } = useLocalSearchParams();
  const playerIdParam = Array.isArray(id) ? id[0] : id;

  const [playerData, setPlayerData] = useState<PlayerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlayerData = async () => {
    if (!supabase || !playerIdParam) return;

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
            team:teams!fk_player_team(id, name, logo)
          `,
        )
        .eq('id', playerIdParam)
        .single();

      if (error) {
        setError('Si è verificato un errore durante il caricamento del giocatore');
        return;
      }

      setPlayerData(data as unknown as PlayerData);
    } catch {
      setError('Si è verificato un errore durante il caricamento dei dati');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayerData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerIdParam]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#272C32' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#00FF88" />
          <Text style={{ marginTop: 8, color: '#E0E0E0' }}>Caricamento giocatore...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: '#272C32' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#ef4444' }}>{error}</Text>
          <TouchableOpacity
            style={{
              marginTop: 16,
              backgroundColor: '#00FF88',
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 8,
            }}
            onPress={() => router.back()}
          >
            <Text style={{ color: '#272C32', fontWeight: 'bold' }}>Torna Indietro</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!playerData) {
    return (
      <View style={{ flex: 1, backgroundColor: '#272C32' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#E0E0E0' }}>Nessun dato disponibile per questo giocatore</Text>
          <TouchableOpacity
            style={{
              marginTop: 16,
              backgroundColor: '#00FF88',
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 8,
            }}
            onPress={() => router.back()}
          >
            <Text style={{ color: '#272C32', fontWeight: 'bold' }}>Torna Indietro</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#272C32' }}>
      <PlayerProvider value={{ playerId: String(playerIdParam ?? ''), playerData }}>
        <PlayerHeader />
        <View style={{ flex: 1 }}>
          <Slot />
        </View>
      </PlayerProvider>
    </View>
  );
}
