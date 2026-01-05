// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import { Image } from 'expo-image';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, Home } from 'lucide-react-native';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PreMatchCompareScreen } from '@/modules/match/upcoming/compare';
import { OfficialsTabScreen } from '@/modules/match/upcoming/officials/screen/OfficialsTabScreen';
import { MatchBallCoordinatesTabScreen } from '@/src/modules/match/completed/ball-coordinates';
import { MatchEventsTabScreen } from '@/src/modules/match/completed/events';
import { MatchFormationsTabScreen } from '@/src/modules/match/completed/formations';
import { PreMatchAnalysisScreen } from '@/src/modules/match/upcoming/analysis';
import CombinedFormationsRoute from './upcoming/[id]/combined-formations';

import EventIcon from '../../components/EventIcon';
import { supabase } from '@/core/supabase';

// Import match components
// (rimosso BallCoordinatesTab legacy)
import { MatchFormations } from './shared/components';
import { formatPlayerName } from './shared/utils';

export default function MatchDetailPage() {
  const { id } = useLocalSearchParams();
  // Tipi minimi per evitare l'uso di @ts-nocheck e soddisfare ESLint/TS
  type TeamInfo = { id: number; name?: string | null; logo?: string | null };
  type RefereeInfo = { common_name?: string | null };
  type MatchData = {
    id: number;
    status: 'FT' | string;
    date: string;
    league_id: number;
    home_team_id: number;
    away_team_id: number;
    referee_id?: number | null;
    score_home?: number | null;
    score_away?: number | null;
    home_team?: TeamInfo | null;
    away_team?: TeamInfo | null;
    referee?: RefereeInfo | null;
  };
  type EventItem = {
    id: number;
    type?: number | null;
    name?: string | null;
    display_name?: string | null;
    minute: number | string;
    player_id?: number | null;
  };

  const [activeTab, setActiveTab] = useState<
    'eventi' | 'formazioni' | 'coordinate' | 'confronta' | 'analisi' | 'prova'
  >('eventi');
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [matchEvents, setMatchEvents] = useState<{ home: EventItem[]; away: EventItem[] }>({
    home: [],
    away: [],
  });
  const [refreshing, setRefreshing] = useState(false);

  // Fetch match data
  const fetchMatchData = async () => {
    if (!supabase || !id) return;

    try {
      setLoading(true);
      setError(null);

      // Create abort controller with timeout for match details
      const matchAbortController = new AbortController();
      const matchTimeoutId = setTimeout(() => matchAbortController.abort(), 10000);

      // Fetch match details with timeout
      const { data, error } = await supabase
        .from('fixtures')
        .select(
          `
            *,
            home_team:teams!home_team_id(id, name, logo),
            away_team:teams!away_team_id(id, name, logo),
            referee:referees(id, common_name)
          `,
        )
        .eq('id', id)
        .abortSignal(matchAbortController.signal)
        .single();

      clearTimeout(matchTimeoutId);

      if (error) {
        setError('Si è verificato un errore durante il caricamento della partita');
        return;
      }

      setMatchData(data);

      // Only fetch events if the match is finished
      if (data.status === 'FT') {
        // Create abort controller with timeout for events
        const eventsAbortController = new AbortController();
        const eventsTimeoutId = setTimeout(() => eventsAbortController.abort(), 8000);

        // Fetch match events (only goals and red cards for header)
        const { data: eventsData, error: eventsError } = await supabase
          .from('events')
          .select(
            `
              *,
              type(id, name),
              player:players!player_id(id, name, display_name, team_id)
            `,
          )
          .eq('fixture_id', id)
          .in('type', [14, 15, 16, 20]) // Goals and Red Cards only
          .not('player_id', 'is', null)
          .abortSignal(eventsAbortController.signal)
          .order('minute');

        clearTimeout(eventsTimeoutId);

        if (eventsError) {
          // Error fetching events
        } else {
          // Process events data and group by player
          const homeEvents = [];
          const awayEvents = [];
          const homePlayerGoals = {};
          const awayPlayerGoals = {};

          eventsData?.forEach((event) => {
            if (!event.player_id) {
              return;
            }

            const playerIsHomeTeam = event.player?.team_id === data.home_team_id;

            // Determine which team benefits from the goal
            let benefitsHomeTeam;
            if (event.type?.id === 15) {
              // Own Goal: benefits the opposing team
              benefitsHomeTeam = !playerIsHomeTeam;
            } else {
              // Regular Goal or Penalty: benefits the player's team
              benefitsHomeTeam = playerIsHomeTeam;
            }

            const eventObj = {
              id: event.id,
              type: event.type?.id,
              name: event.player?.name,
              display_name: event.player?.display_name,
              minute: event.minute,
              player_id: event.player_id,
            };

            if (benefitsHomeTeam) {
              // Group goals by player for home team
              if ([14, 15, 16].includes(event.type?.id)) {
                const playerId = event.player_id;
                if (!homePlayerGoals[playerId]) {
                  homePlayerGoals[playerId] = {
                    ...eventObj,
                    minutes: [],
                  };
                }
                homePlayerGoals[playerId].minutes.push(event.minute);
              } else {
                homeEvents.push(eventObj);
              }
            } else {
              // Group goals by player for away team
              if ([14, 15, 16].includes(event.type?.id)) {
                const playerId = event.player_id;
                if (!awayPlayerGoals[playerId]) {
                  awayPlayerGoals[playerId] = {
                    ...eventObj,
                    minutes: [],
                  };
                }
                awayPlayerGoals[playerId].minutes.push(event.minute);
              } else {
                awayEvents.push(eventObj);
              }
            }
          });

          // Convert grouped goals back to events array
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

          setMatchEvents({
            home: homeEvents,
            away: awayEvents,
          });
        }
      }
    } catch (err) {
      setError('Si è verificato un errore durante il caricamento dei dati');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMatchData();
    setRefreshing(false);
  };

  useEffect(() => {
    async function initializeData() {
      await fetchMatchData();
    }

    initializeData();
  }, [id]);

  // Set default active tab based on match status
  useEffect(() => {
    if (matchData) {
      if (matchData.status !== 'FT') {
        setActiveTab('confronta');
      } else {
        setActiveTab('eventi');
      }
    }
  }, [matchData]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#272C32' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={{ marginTop: 8, color: '#6b7280' }}>Caricamento partita...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#272C32' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#ef4444' }}>{error}</Text>
          <TouchableOpacity
            style={{
              marginTop: 16,
              backgroundColor: '#3b82f6',
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 8,
            }}
            onPress={() => router.back()}
          >
            <Text style={{ color: 'white' }}>Torna Indietro</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!matchData) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#272C32' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#6b7280' }}>Nessun dato disponibile per questa partita</Text>
          <TouchableOpacity
            style={{
              marginTop: 16,
              backgroundColor: '#3b82f6',
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 8,
            }}
            onPress={() => router.back()}
          >
            <Text style={{ color: 'white' }}>Torna Indietro</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isFinished = matchData.status === 'FT';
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
    <SafeAreaView style={{ flex: 1, backgroundColor: '#272C32' }}>
      {/* Header with back button and home button */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 16,
          backgroundColor: '#272C32',
        }}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#E0E0E0" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/')}>
          <Home size={24} color="#E0E0E0" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Match header */}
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
          {/* Date and time */}
          <View
            style={{
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <Text
              style={{
                color: '#E0E0E0',
                textTransform: 'capitalize',
              }}
            >
              {formattedDate} - {formattedTime}
            </Text>
          </View>

          {/* Teams and score */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              marginBottom: 16,
            }}
          >
            {/* Home team */}
            <View style={{ flex: 1, alignItems: 'center' }}>
              <TouchableOpacity onPress={() => router.push(`/team/${matchData.home_team_id}`)}>
                <Image
                  source={{ uri: matchData.home_team?.logo }}
                  style={{
                    width: 64,
                    height: 64,
                  }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  transition={1000}
                />
              </TouchableOpacity>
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
                <View
                  style={{
                    alignItems: 'center',
                    marginTop: 4,
                    paddingHorizontal: 4,
                  }}
                >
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
                        <EventIcon typeId={event.type} size="small" />
                      </View>
                      <View
                        style={{
                          flex: 1,
                          minWidth: 0,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Text
                            style={{
                              color: '#E0E0E0',
                              fontSize: 11,
                              flex: 1,
                              marginRight: 4,
                            }}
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

            {/* Score or hyphen */}
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'flex-start',
                paddingTop: 16,
              }}
            >
              {isFinished ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 28,
                      fontWeight: 'bold',
                      color: '#E0E0E0',
                    }}
                  >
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
                  <Text
                    style={{
                      fontSize: 28,
                      fontWeight: 'bold',
                      color: '#E0E0E0',
                    }}
                  >
                    {matchData.score_away}
                  </Text>
                </View>
              ) : (
                <Text
                  style={{
                    fontSize: 28,
                    fontWeight: 'bold',
                    color: '#E0E0E0',
                  }}
                >
                  -
                </Text>
              )}
            </View>

            {/* Away team */}
            <View style={{ flex: 1, alignItems: 'center' }}>
              <TouchableOpacity onPress={() => router.push(`/team/${matchData.away_team_id}`)}>
                <Image
                  source={{ uri: matchData.away_team?.logo }}
                  style={{
                    width: 64,
                    height: 64,
                  }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  transition={1000}
                />
              </TouchableOpacity>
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
                <View
                  style={{
                    alignItems: 'center',
                    marginTop: 4,
                    paddingHorizontal: 0,
                  }}
                >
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
                        <EventIcon typeId={event.type} size="small" />
                      </View>
                      <View
                        style={{
                          flex: 1,
                          minWidth: 0,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Text
                            style={{
                              color: '#E0E0E0',
                              fontSize: 11,
                              flex: 1,
                              marginRight: 4,
                            }}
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

          {/* Referee Information - Bottom with proper spacing */}
          <View
            style={{
              alignItems: 'center',
              marginTop: 24,
            }}
          >
            <Text
              style={{
                fontWeight: '500',
                color: '#E0E0E0',
                marginRight: 4,
                fontSize: 12,
              }}
            >
              Arbitro:
            </Text>
            <TouchableOpacity
              onPress={() => {
                if (matchData?.referee_id) {
                  router.push(`/referee/${matchData.referee_id}`);
                }
              }}
            >
              <Text
                style={{
                  color: '#E0E0E0',
                  fontSize: 12,
                  marginTop: 2,
                }}
              >
                {matchData?.referee?.common_name || 'Informazione non disponibile'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab Navigation */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(255, 255, 255, 0.1)',
            backgroundColor: '#272C32',
            height: 30,
            maxHeight: 30,
          }}
          contentContainerStyle={{
            alignItems: 'center',
          }}
        >
          {!isFinished ? (
            // Tabs for upcoming matches
            <>
              <TouchableOpacity
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 4,
                  borderBottomWidth: activeTab === 'confronta' ? 2 : 0,
                  borderBottomColor: '#00FF88',
                }}
                onPress={() => setActiveTab('confronta')}
              >
                <Text
                  style={{
                    color: activeTab === 'confronta' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                    fontWeight: activeTab === 'confronta' ? '500' : 'normal',
                  }}
                >
                  Confronta
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 4,
                  borderBottomWidth: activeTab === 'analisi' ? 2 : 0,
                  borderBottomColor: '#00FF88',
                }}
                onPress={() => setActiveTab('analisi')}
              >
                <Text
                  style={{
                    color: activeTab === 'analisi' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                    fontWeight: activeTab === 'analisi' ? '500' : 'normal',
                  }}
                >
                  Analisi
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 4,
                  borderBottomWidth: activeTab === 'formazioni' ? 2 : 0,
                  borderBottomColor: '#00FF88',
                }}
                onPress={() => setActiveTab('formazioni')}
              >
                <Text
                  style={{
                    color: activeTab === 'formazioni' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                    fontWeight: activeTab === 'formazioni' ? '500' : 'normal',
                  }}
                >
                  Ufficiali
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 4,
                  borderBottomWidth: activeTab === 'prova' ? 2 : 0,
                  borderBottomColor: '#00FF88',
                }}
                onPress={() => setActiveTab('prova')}
              >
                <Text
                  style={{
                    color: activeTab === 'prova' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                    fontWeight: activeTab === 'prova' ? '500' : 'normal',
                  }}
                >
                  Prova
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            // Tabs for finished matches
            <>
              <TouchableOpacity
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 4,
                  borderBottomWidth: activeTab === 'eventi' ? 2 : 0,
                  borderBottomColor: '#00FF88',
                }}
                onPress={() => setActiveTab('eventi')}
              >
                <Text
                  style={{
                    color: activeTab === 'eventi' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                    fontWeight: activeTab === 'eventi' ? '500' : 'normal',
                  }}
                >
                  Eventi
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 4,
                  borderBottomWidth: activeTab === 'formazioni' ? 2 : 0,
                  borderBottomColor: '#00FF88',
                }}
                onPress={() => setActiveTab('formazioni')}
              >
                <Text
                  style={{
                    color: activeTab === 'formazioni' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                    fontWeight: activeTab === 'formazioni' ? '500' : 'normal',
                  }}
                >
                  Formazioni
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 4,
                  borderBottomWidth: activeTab === 'coordinate' ? 2 : 0,
                  borderBottomColor: '#00FF88',
                }}
                onPress={() => setActiveTab('coordinate')}
              >
                <Text
                  style={{
                    color: activeTab === 'coordinate' ? '#00FF88' : 'rgba(224, 224, 224, 0.6)',
                    fontWeight: activeTab === 'coordinate' ? '500' : 'normal',
                  }}
                >
                  Ball Coordinates
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>

        {/* Tab content - Different content based on match status */}
        <View
          style={{
            backgroundColor: '#272C32',
            flex: 1,
          }}
        >
          {!isFinished ? (
            // Content for upcoming matches
            activeTab === 'confronta' ? (
              <PreMatchCompareScreen
                homeTeamId={matchData.home_team_id}
                awayTeamId={matchData.away_team_id}
                leagueId={matchData.league_id}
                homeTeam={{
                  name: matchData.home_team?.name || '',
                  logo: matchData.home_team?.logo || '',
                }}
                awayTeam={{
                  name: matchData.away_team?.name || '',
                  logo: matchData.away_team?.logo || '',
                }}
              />
            ) : activeTab === 'analisi' ? (
              <PreMatchAnalysisScreen
                homeTeam={{
                  id: matchData.home_team_id,
                  name: matchData.home_team?.name || '',
                  logo: matchData.home_team?.logo || '',
                }}
                awayTeam={{
                  id: matchData.away_team_id,
                  name: matchData.away_team?.name || '',
                  logo: matchData.away_team?.logo || '',
                }}
                leagueId={matchData.league_id}
              />
            ) : activeTab === 'formazioni' ? (
              <OfficialsTabScreen matchData={matchData} />
            ) : activeTab === 'prova' ? (
              <CombinedFormationsRoute matchData={matchData ?? undefined} />
            ) : (
              <MatchFormations matchData={matchData} />
            )
          ) : // Content for finished matches
          activeTab === 'eventi' ? (
            <MatchEventsTabScreen
              fixtureId={id as string}
              home_team_id={matchData.home_team_id}
              away_team_id={matchData.away_team_id}
            />
          ) : activeTab === 'formazioni' ? (
            <MatchFormationsTabScreen
              fixtureId={id as string}
              home={{
                id: matchData.home_team_id,
                name: matchData.home_team?.name,
                logo: matchData.home_team?.logo,
              }}
              away={{
                id: matchData.away_team_id,
                name: matchData.away_team?.name,
                logo: matchData.away_team?.logo,
              }}
            />
          ) : activeTab === 'coordinate' ? (
            <MatchBallCoordinatesTabScreen
              fixtureId={id as string}
              homeTeam={{
                id: matchData.home_team_id,
                name: matchData.home_team?.name,
                logo: matchData.home_team?.logo,
              }}
              awayTeam={{
                id: matchData.away_team_id,
                name: matchData.away_team?.name,
                logo: matchData.away_team?.logo,
              }}
            />
          ) : (
            <MatchFormationsTabScreen
              fixtureId={id as string}
              home={{
                id: matchData.home_team_id,
                name: matchData.home_team?.name,
                logo: matchData.home_team?.logo,
              }}
              away={{
                id: matchData.away_team_id,
                name: matchData.away_team?.name,
                logo: matchData.away_team?.logo,
              }}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
