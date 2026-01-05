/* eslint-disable react-native/no-inline-styles, react-native/no-color-literals */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ArrowLeft, Home } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { IconButton, TouchableRipple } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EventIcon } from '@/shared/components/EventIcon';

import { useMatchContext } from './MatchContext';
import { formatPlayerName } from './utils';

export function MatchHeader() {
  const match = useMatchContext();
  const insets = useSafeAreaInsets();

  if (!match || !match.matchData) {
    return null;
  }

  const { matchData, matchEvents, isFinished } = match;
  const matchDate = new Date(matchData.date);
  const formattedDate = matchDate.toLocaleDateString('it-IT', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const formattedTime = matchDate.toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
  });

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
        <View style={{ alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ color: '#E0E0E0', textTransform: 'capitalize' }}>
            {formattedDate} - {formattedTime}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 }}>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <TouchableRipple
              onPress={() => router.push(`/team/${matchData.home_team_id}`)}
              style={{ borderRadius: 8 }}
            >
              <Image
                source={{ uri: matchData.home_team?.logo ?? undefined }}
                style={{ width: 64, height: 64 }}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={1000}
              />
            </TouchableRipple>
            <Text
              style={{
                marginTop: 8,
                fontWeight: '500',
                color: '#E0E0E0',
                textAlign: 'center',
                minHeight: 40,
              }}
              numberOfLines={2}
            >
              {matchData.home_team?.name}
            </Text>
            {isFinished && (
              <View style={{ alignItems: 'center', marginTop: 4, paddingHorizontal: 4 }}>
                {matchEvents.home.map((event, index) => (
                  <View
                    key={index}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      marginBottom: 6,
                      minHeight: 24,
                      width: '100%',
                    }}
                  >
                    <View
                      style={{
                        marginRight: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 16,
                        height: 16,
                      }}
                    >
                      <EventIcon typeId={event.type ?? 0} size="small" />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Text
                          style={{ color: '#E0E0E0', fontSize: 11, flex: 1, marginRight: 4 }}
                          numberOfLines={2}
                          ellipsizeMode="tail"
                        >
                          {formatPlayerName(event.display_name || event.name)}
                        </Text>
                        <Text
                          style={{
                            color: '#E0E0E0',
                            fontSize: 11,
                            fontWeight: '500',
                            minWidth: 25,
                            textAlign: 'right',
                          }}
                        >
                          {event.minute}&apos;
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'flex-start',
              paddingTop: 16,
            }}
          >
            {isFinished ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#E0E0E0' }}>
                  {matchData.score_home}
                </Text>
                <Text
                  style={{
                    fontSize: 28,
                    fontWeight: 'bold',
                    color: '#E0E0E0',
                    marginHorizontal: 8,
                  }}
                >
                  -
                </Text>
                <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#E0E0E0' }}>
                  {matchData.score_away}
                </Text>
              </View>
            ) : (
              <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#E0E0E0' }}>-</Text>
            )}
          </View>

          <View style={{ flex: 1, alignItems: 'center' }}>
            <TouchableRipple
              onPress={() => router.push(`/team/${matchData.away_team_id}`)}
              style={{ borderRadius: 8 }}
            >
              <Image
                source={{ uri: matchData.away_team?.logo ?? undefined }}
                style={{ width: 64, height: 64 }}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={1000}
              />
            </TouchableRipple>
            <Text
              style={{
                marginTop: 8,
                fontWeight: '500',
                color: '#E0E0E0',
                textAlign: 'center',
                minHeight: 40,
              }}
              numberOfLines={2}
            >
              {matchData.away_team?.name}
            </Text>
            {isFinished && (
              <View style={{ alignItems: 'center', marginTop: 4, paddingHorizontal: 0 }}>
                {matchEvents.away.map((event, index) => (
                  <View
                    key={index}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      marginBottom: 6,
                      minHeight: 24,
                      width: '100%',
                      marginLeft: -8,
                    }}
                  >
                    <View
                      style={{
                        marginRight: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 16,
                        height: 16,
                      }}
                    >
                      <EventIcon typeId={event.type ?? 0} size="small" />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Text
                          style={{ color: '#E0E0E0', fontSize: 11, flex: 1, marginRight: 4 }}
                          numberOfLines={2}
                          ellipsizeMode="tail"
                        >
                          {formatPlayerName(event.display_name || event.name)}
                        </Text>
                        <Text
                          style={{
                            color: '#E0E0E0',
                            fontSize: 11,
                            fontWeight: '500',
                            minWidth: 25,
                            textAlign: 'right',
                          }}
                        >
                          {event.minute}&apos;
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <Text style={{ fontWeight: '500', color: '#E0E0E0', marginRight: 4, fontSize: 12 }}>
            Arbitro:
          </Text>
          <TouchableRipple
            onPress={() => {
              if (matchData?.referee_id) {
                router.push(`/referee/${matchData.referee_id}`);
              }
            }}
            style={{ borderRadius: 6 }}
          >
            <Text style={{ color: '#E0E0E0', fontSize: 12, marginTop: 2 }}>
              {matchData?.referee?.common_name || 'Informazione non disponibile'}
            </Text>
          </TouchableRipple>
        </View>
      </View>
    </View>
  );
}
