/* eslint-disable react-native/no-inline-styles, react-native/no-color-literals */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ArrowLeft, Home } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { translateCountryName } from '@/app-lib/translations';

import {
  calculateAge,
  formatDate,
  getShirtColor,
  translateDetailedPosition,
  translatePosition,
} from '@/app/player/utils';

import { usePlayerContext } from './PlayerContext';

export function PlayerHeader() {
  const context = usePlayerContext();
  const playerData = context?.playerData;
  const insets = useSafeAreaInsets();

  if (!playerData) {
    return null;
  }

  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 16 + insets.top,
          paddingBottom: 16,
          paddingHorizontal: 16,
          backgroundColor: '#272C32',
        }}
      >
        <IconButton
          icon={({ size, color }) => <ArrowLeft size={size} color={color} />}
          size={24}
          iconColor="#E0E0E0"
          onPress={() => router.back()}
          accessibilityLabel="Indietro"
          style={{ margin: 0 }}
        />
        <IconButton
          icon={({ size, color }) => <Home size={size} color={color} />}
          size={24}
          iconColor="#E0E0E0"
          onPress={() => router.push('/')}
          accessibilityLabel="Home"
          style={{ margin: 0 }}
        />
      </View>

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
          <Image
            source={{
              uri:
                playerData.image_path ||
                'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&q=80',
            }}
            style={{ width: 90, height: 120, borderRadius: 8, marginRight: 16 }}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <Text style={{ color: '#E0E0E0', fontSize: 22, fontWeight: 'bold', flex: 1 }}>
                {playerData.display_name}
              </Text>
              {playerData.captain && (
                <View
                  style={{
                    backgroundColor: '#FFD700',
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: 4,
                  }}
                >
                  <Text style={{ color: '#272C32', fontSize: 10, fontWeight: 'bold' }}>C</Text>
                </View>
              )}
            </View>
            <Text style={{ color: '#B0B0B0', fontSize: 14 }}>
              {translatePosition(playerData.position?.name)}
              {playerData.detailed_position?.name
                ? ` · ${translateDetailedPosition(playerData.detailed_position?.name)}`
                : ''}
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
              <View
                style={{
                  backgroundColor: getShirtColor(playerData.position?.name),
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 6,
                  marginRight: 8,
                }}
              >
                <Text style={{ color: '#272C32', fontWeight: 'bold' }}>
                  {playerData.jersey ?? '—'}
                </Text>
              </View>
              <Text style={{ color: '#B0B0B0', fontSize: 12 }}>Numero maglia</Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
              {playerData.team?.logo ? (
                <Image
                  source={{ uri: playerData.team.logo }}
                  style={{ width: 18, height: 18, marginRight: 6 }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              ) : null}
              <Text style={{ color: '#E0E0E0', fontSize: 12 }}>
                {playerData.team?.name ?? 'Squadra'}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={{
            borderTopColor: 'rgba(255,255,255,0.08)',
            borderTopWidth: 1,
            paddingTop: 12,
            flexDirection: 'row',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
          }}
        >
          <InfoItem
            label="Nazione"
            value={translateCountryName(playerData.country?.name ?? '')}
            flag={playerData.country?.flag_image}
          />
          <InfoItem
            label="Età"
            value={
              playerData.date_of_birth
                ? `${calculateAge(playerData.date_of_birth)} (${formatDate(
                    playerData.date_of_birth,
                  )})`
                : 'N/A'
            }
          />
          <InfoItem
            label="Altezza"
            value={playerData.height ? `${playerData.height} cm` : 'N/A'}
          />
          <InfoItem
            label="Peso"
            value={playerData.weight ? `${playerData.weight} kg` : 'N/A'}
          />
        </View>
      </View>
    </View>
  );
}

function InfoItem({
  label,
  value,
  flag,
}: {
  label: string;
  value: string;
  flag?: string | null;
}) {
  return (
    <View style={{ width: '48%', marginBottom: 12 }}>
      <Text style={{ color: '#7A7A7A', fontSize: 10 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
        {flag ? (
          <Image
            source={{ uri: flag }}
            style={{ width: 16, height: 16, marginRight: 6, borderRadius: 8 }}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        ) : null}
        <Text style={{ color: '#E0E0E0', fontSize: 12 }}>{value}</Text>
      </View>
    </View>
  );
}
