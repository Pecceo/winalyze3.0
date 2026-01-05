import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { formatPlayerName } from '@/app-lib/match/utils';
import { supabase } from '@/core/supabase';
import { EventIcon } from '@/shared/components/EventIcon';

type UnavailablePlayer = {
  player_id: string;
  team_id: string;
  type_id: number;
  player?: { display_name?: string | null; jersey?: string | null; image_path?: string | null } | null;
  type?: { name?: string | null } | null;
};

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

export default function UnavailablePlayers({
  matchData,
}: UnavailablePlayersProps) {
  const [unavailablePlayers, setUnavailablePlayers] = useState<{ home: UnavailablePlayer[]; away: UnavailablePlayer[] }>({
    home: [],
    away: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchUnavailablePlayers() {
      if (!supabase || !matchData?.id) return;

      const fixtureIdNum = Number(matchData.id);
      if (!Number.isFinite(fixtureIdNum)) {
        setError('ID match non valido');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Create abort controller with timeout
        const abortController = new AbortController();
        const timeoutId = setTimeout(() => abortController.abort(), 8000);

        // Fetch sidelined players for this match
        const { data, error } = await supabase
          .from("sidelined")
          .select(
            `
            *,
            player:players(id, display_name, jersey, image_path),
            type(id, name)
          `,
          )
          .eq("fixture_id", fixtureIdNum)
          .abortSignal(abortController.signal);

        clearTimeout(timeoutId);

        if (error) {
          setError("Errore nel caricamento dei giocatori indisponibili");
          return;
        }

        // Separate players by team
        const rows = (data ?? []) as unknown as UnavailablePlayer[];
        const homePlayers = rows.filter((player) => player.team_id === matchData.home_team_id);
        const awayPlayers = rows.filter((player) => player.team_id === matchData.away_team_id);

        setUnavailablePlayers({
          home: homePlayers,
          away: awayPlayers,
        });
      } catch (_err) {
        setError('Si è verificato un errore durante il caricamento dei giocatori indisponibili');
      } finally {
        setLoading(false);
      }
    }

    fetchUnavailablePlayers();
  }, [matchData?.id]);

  // Function to get icon based on type_id
  const getUnavailabilityIcon = (typeId: number) => {
    // Check if it's an injury type (using the same logic from EventIcon)
    const injuryTypes = [
      23, 587, 1918, 1994, 540, 545, 743, 1959, 535, 2017, 1916, 598, 557,
    ];

    if (injuryTypes.includes(typeId)) {
      return <EventIcon typeId={23} size="small" />; // Use injury icon
    }

    // For unavailability types (new icon)
    if (
      [1609, 1612, 1613, 1614, 1615, 1616, 1617, 1618, 1619].includes(typeId)
    ) {
      return <EventIcon typeId={1609} size="small" />; // Use unavailability icon
    }

    // For suspensions (red cards, etc.)
    if ([20, 1608, 1610, 1611].includes(typeId)) {
      return <EventIcon typeId={20} size="small" />; // Use red card icon
    }

    // Default to injury icon for unknown types
    return <EventIcon typeId={23} size="small" />;
  };

  if (loading) {
    return (
      <View
        style={{ padding: 16, alignItems: "center", justifyContent: "center" }}
      >
        <ActivityIndicator size="small" color="#3b82f6" />
        <Text style={{ marginTop: 8, color: "#6b7280" }}>
          Caricamento giocatori indisponibili...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={{ padding: 16, alignItems: "center", justifyContent: "center" }}
      >
        <Text style={{ color: "#ef4444", textAlign: "center" }}>{error}</Text>
      </View>
    );
  }

  // Don't render if no unavailable players
  if (
    unavailablePlayers.home.length === 0 &&
    unavailablePlayers.away.length === 0
  ) {
    return null;
  }

  return (
    <View style={{ padding: 16 }}>
      <Text
        style={{
          fontSize: 18,
          fontWeight: "bold",
          marginBottom: 16,
          textAlign: "center",
        }}
      >
        INDISPONIBILI
      </Text>

      <View style={{ flexDirection: "row", flex: 1 }}>
        {/* Home team column */}
        <View style={{ flex: 1, paddingRight: 8 }}>
          {/* Home team header */}
          <View style={{ alignItems: "center", marginBottom: 12 }}>
            <Image
              source={{ uri: matchData.home_team?.logo }}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: "#f3f4f6",
              }}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          </View>

          {/* Home team unavailable players */}
          {unavailablePlayers.home.map((player, index) => (
            <View
              key={player.player_id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 8,
                borderBottomWidth:
                  index < unavailablePlayers.home.length - 1 ? 1 : 0,
                borderBottomColor: "#e5e7eb",
              }}
            >
              {/* Jersey number circle */}
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: "#3b82f6",
                  justifyContent: "center",
                  alignItems: "center",
                  marginRight: 8,
                }}
              >
                <Text
                  style={{ color: "white", fontWeight: "bold", fontSize: 12 }}
                >
                  {player.player?.jersey || "?"}
                </Text>
              </View>

              {/* Player name */}
              <TouchableOpacity
                style={{ flex: 1 }}
                onPress={() => router.push(`/player/${player.player_id}`)}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "500",
                    color: "#1f2937",
                  }}
                  numberOfLines={1}
                >
                  {formatPlayerName(
                    player.player?.display_name || "Sconosciuto",
                  )}
                </Text>
                <Text
                  style={{
                    fontSize: 10,
                    color: "#6b7280",
                    marginTop: 2,
                  }}
                  numberOfLines={1}
                >
                  {player.type?.name || "Indisponibile"}
                </Text>
              </TouchableOpacity>

              {/* Unavailability icon */}
              <View style={{ marginLeft: 8 }}>
                {getUnavailabilityIcon(player.type_id)}
              </View>
            </View>
          ))}

          {unavailablePlayers.home.length === 0 && (
            <Text
              style={{ color: "#6b7280", textAlign: "center", fontSize: 12 }}
            >
              Nessun giocatore indisponibile
            </Text>
          )}
        </View>

        {/* Divider */}
        <View
          style={{
            width: 1,
            backgroundColor: "#e5e7eb",
            marginHorizontal: 8,
          }}
        />

        {/* Away team column */}
        <View style={{ flex: 1, paddingLeft: 8 }}>
          {/* Away team header */}
          <View style={{ alignItems: "center", marginBottom: 12 }}>
            <Image
              source={{ uri: matchData.away_team?.logo }}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: "#f3f4f6",
              }}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          </View>

          {/* Away team unavailable players */}
          {unavailablePlayers.away.map((player, index) => (
            <View
              key={player.player_id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 8,
                borderBottomWidth:
                  index < unavailablePlayers.away.length - 1 ? 1 : 0,
                borderBottomColor: "#e5e7eb",
              }}
            >
              {/* Jersey number circle */}
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: "#ef4444",
                  justifyContent: "center",
                  alignItems: "center",
                  marginRight: 8,
                }}
              >
                <Text
                  style={{ color: "white", fontWeight: "bold", fontSize: 12 }}
                >
                  {player.player?.jersey || "?"}
                </Text>
              </View>

              {/* Player name */}
              <TouchableOpacity
                style={{ flex: 1 }}
                onPress={() => router.push(`/player/${player.player_id}`)}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "500",
                    color: "#1f2937",
                  }}
                  numberOfLines={1}
                >
                  {formatPlayerName(
                    player.player?.display_name || "Sconosciuto",
                  )}
                </Text>
                <Text
                  style={{
                    fontSize: 10,
                    color: "#6b7280",
                    marginTop: 2,
                  }}
                  numberOfLines={1}
                >
                  {player.type?.name || "Indisponibile"}
                </Text>
              </TouchableOpacity>

              {/* Unavailability icon */}
              <View style={{ marginLeft: 8 }}>
                {getUnavailabilityIcon(player.type_id)}
              </View>
            </View>
          ))}

          {unavailablePlayers.away.length === 0 && (
            <Text
              style={{ color: "#6b7280", textAlign: "center", fontSize: 12 }}
            >
              Nessun giocatore indisponibile
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}
