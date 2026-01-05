/_ eslint-disable react-native/no-inline-styles, react-native/no-color-literals _/
// File: app/player/[id].tsx
// Descrizione: Route dettaglio giocatore con header e tab legacy. La tab "Panoramica" delega al nuovo modulo player/synopsis.
// Responsabilità: Navigazione e layout header/tabs. La logica dati dell'header resta legacy (da migrare in modulo dedicato).
// Utilizzo: expo-router route /player/[id]

import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, BarChart3, Home, Info, Shirt, TrendingUp } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { PlayerFormTabScreen } from '../../../src/modules/player/form/screens/PlayerFormTabScreen';
import { PlayerStatisticsTabScreen } from '../../../src/modules/player/statistics';
import { PlayerSynopsisTabScreen } from '../../../src/modules/player/synopsis/screens/PlayerSynopsisTabScreen';
import { supabase } from '@/core/supabase';
import { translateCountryName } from '../@/app-lib/translations';

import {
calculateAge,
formatDate,
getShirtColor,
translateDetailedPosition,
translatePosition,
} from './utils';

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

export default function PlayerDetailPage() {
const { id } = useLocalSearchParams();
const playerIdParam = Array.isArray(id) ? id[0] : id;

const [activeTab, setActiveTab] = useState('panoramica');
const [playerData, setPlayerData] = useState<PlayerData | null>(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);

// Fetch player data (legacy) — TODO: migrare in modulo player/detail e validare con Zod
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

const renderTabContent = () => {
switch (activeTab) {
case 'panoramica':
return (
<PlayerSynopsisTabScreen
playerId={String(playerData?.id ?? playerIdParam)}
playerPositionName={playerData?.position?.name}
/>
);
case 'statistiche':
return playerData ? (
<PlayerStatisticsTabScreen
            playerId={String(playerData.id)}
            playerPositionName={playerData.position?.name}
          />
) : null;
case 'forma':
return playerData ? <PlayerFormTabScreen playerId={String(playerData.id)} /> : null;
default:
return null;
}
};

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
onPress={() => router.back()} >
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
onPress={() => router.back()} >
<Text style={{ color: '#272C32', fontWeight: 'bold' }}>Torna Indietro</Text>
</TouchableOpacity>
</View>
</View>
);
}

return (
<View style={{ flex: 1, backgroundColor: '#272C32' }}>
{/_ Header con back/home _/}
<View
style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 16,
          backgroundColor: '#272C32',
        }} >
<TouchableOpacity onPress={() => router.back()}>
<ArrowLeft size={24} color="#E0E0E0" />
</TouchableOpacity>
<TouchableOpacity onPress={() => router.push('/')}>
<Home size={24} color="#E0E0E0" />
</TouchableOpacity>
</View>

      <ScrollView style={{ flex: 1 }}>
        {/* Player header */}
        <View
          style={{
            backgroundColor: '#272C32',
            padding: 16,
            marginBottom: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 2,
            elevation: 1,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 }}>
            {/* Player image */}
            <Image
              source={{
                uri:
                  playerData.image_path ||
                  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&q=80',
              }}
              style={{ width: 80, height: 80, borderRadius: 40, marginRight: 16 }}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 4,
                }}
              >
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                    <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#E0E0E0' }}>
                      {playerData.display_name}
                    </Text>
                    {playerData.captain && (
                      <View
                        style={{
                          backgroundColor: '#fbbf24',
                          borderRadius: 12,
                          width: 24,
                          height: 24,
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginLeft: 8,
                        }}
                      >
                        <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 14 }}>C</Text>
                      </View>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                    {playerData.country?.flag_image && (
                      <Image
                        source={{ uri: playerData.country?.flag_image }}
                        style={{ width: 20, height: 20, borderRadius: 10, marginRight: 8 }}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                    )}
                    <Text style={{ color: 'rgba(224, 224, 224, 0.7)' }}>
                      {translateCountryName(playerData.country?.name)}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ color: '#E0E0E0', fontWeight: '500' }}>
                      {translatePosition(playerData.position?.name)}
                    </Text>
                    {playerData.detailed_position?.name && (
                      <Text style={{ color: 'rgba(224, 224, 224, 0.7)', marginLeft: 4 }}>
                        • {translateDetailedPosition(playerData.detailed_position.name)}
                      </Text>
                    )}
                  </View>
                </View>

                {/* Jersey */}
                <View
                  style={{ alignItems: 'center', justifyContent: 'center', position: 'relative' }}
                >
                  <Shirt
                    size={40}
                    color={getShirtColor(playerData.position?.name).color}
                    fill={getShirtColor(playerData.position?.name).color}
                  />
                  <Text
                    style={{
                      position: 'absolute',
                      color: getShirtColor(playerData.position?.name).textColor,
                      fontWeight: 'bold',
                      fontSize: 12,
                    }}
                  >
                    {playerData.jersey || '?'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Player info */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-around',
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: 'rgba(255, 255, 255, 0.1)',
            }}
          >
            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: 'rgba(224, 224, 224, 0.7)', fontSize: 12 }}>ETÀ</Text>
              <Text style={{ fontWeight: '500', color: '#E0E0E0', marginTop: 4 }}>
                {calculateAge(playerData.date_of_birth) || 'N/A'}
              </Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: 'rgba(224, 224, 224, 0.7)', fontSize: 12 }}>ALTEZZA</Text>
              <Text style={{ fontWeight: '500', color: '#E0E0E0', marginTop: 4 }}>
                {playerData.height ? `${playerData.height} cm` : 'N/A'}
              </Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: 'rgba(224, 224, 224, 0.7)', fontSize: 12 }}>PESO</Text>
              <Text style={{ fontWeight: '500', color: '#E0E0E0', marginTop: 4 }}>
                {playerData.weight ? `${playerData.weight} kg` : 'N/A'}
              </Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: 'rgba(224, 224, 224, 0.7)', fontSize: 12 }}>NATO IL</Text>
              <Text style={{ fontWeight: '500', color: '#E0E0E0', marginTop: 4 }}>
                {formatDate(playerData.date_of_birth)}
              </Text>
            </View>
          </View>

          {/* Team info */}
          {playerData.team && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: 'rgba(255, 255, 255, 0.1)',
              }}
            >
              <Image
                source={{ uri: playerData.team.logo || undefined }}
                style={{ width: 24, height: 24, borderRadius: 12, marginRight: 8 }}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
              <Text style={{ color: '#E0E0E0', fontWeight: '500' }}>{playerData.team.name}</Text>
            </View>
          )}
        </View>

        {/* Tab navigation */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#272C32',
            marginBottom: 8,
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(255, 255, 255, 0.1)',
          }}
        >
          <TouchableOpacity
            style={{
              flex: 1,
              paddingVertical: 12,
              alignItems: 'center',
              borderBottomWidth: activeTab === 'panoramica' ? 2 : 0,
              borderBottomColor: '#00FF88',
              flexDirection: 'row',
              justifyContent: 'center',
            }}
            onPress={() => setActiveTab('panoramica')}
          >
            <Info
              size={16}
              color={activeTab === 'panoramica' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)'}
              style={{ marginRight: 4 }}
            />
            <Text
              style={{
                color: activeTab === 'panoramica' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                fontWeight: activeTab === 'panoramica' ? '500' : 'normal',
              }}
            >
              Panoramica
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              paddingVertical: 12,
              alignItems: 'center',
              borderBottomWidth: activeTab === 'statistiche' ? 2 : 0,
              borderBottomColor: '#00FF88',
              flexDirection: 'row',
              justifyContent: 'center',
            }}
            onPress={() => setActiveTab('statistiche')}
          >
            <BarChart3
              size={16}
              color={activeTab === 'statistiche' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)'}
              style={{ marginRight: 4 }}
            />
            <Text
              style={{
                color: activeTab === 'statistiche' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                fontWeight: activeTab === 'statistiche' ? '500' : 'normal',
              }}
            >
              Statistiche
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              paddingVertical: 12,
              alignItems: 'center',
              borderBottomWidth: activeTab === 'forma' ? 2 : 0,
              borderBottomColor: '#00FF88',
              flexDirection: 'row',
              justifyContent: 'center',
            }}
            onPress={() => setActiveTab('forma')}
          >
            <TrendingUp
              size={16}
              color={activeTab === 'forma' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)'}
              style={{ marginRight: 4 }}
            />
            <Text
              style={{
                color: activeTab === 'forma' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                fontWeight: activeTab === 'forma' ? '500' : 'normal',
              }}
            >
              Forma
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab content */}
        <View style={{ flex: 1, backgroundColor: '#272C32', minHeight: 400 }}>
          {renderTabContent()}
        </View>
      </ScrollView>
    </View>

);
}
