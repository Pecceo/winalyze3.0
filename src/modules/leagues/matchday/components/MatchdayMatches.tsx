// File: src/modules/leagues/matchday/components/MatchdayMatches.tsx
// Descrizione: Lista partite del turno (UI) per il modulo leagues/matchday.
// Responsabilità: Renderizzare l'elenco replicando la UI legacy, usando tokens e named exports.
// Utilizzo: <MatchdayMatches matches={fixtures} onNavigate={...} />

// Import librerie di base
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import stili o tema
import { styles as moduleStyles, tokens } from '../constants/tokens';
import { formatKickoffTime, formatMatchdayHeader } from '../utils/format';

// Tipi
export interface MatchMini {
  id: string;
  date: string;
  status: string;
  score_home?: number | null | undefined;
  score_away?: number | null | undefined;
  home_team?: { id: string; name: string; logo?: string | null } | null;
  away_team?: { id: string; name: string; logo?: string | null } | null;
}

export interface MatchdayMatchesProps {
  matches: MatchMini[];
  onNavigate?: (matchId: string) => void;
}

const local = StyleSheet.create({
  chevron: { transform: [{ rotate: '0deg' }] },
  chevronExpanded: { transform: [{ rotate: '90deg' }] },
  container: {},
  groupWrap: { marginBottom: tokens.spacing.xs },
  headerTouch: { paddingHorizontal: tokens.spacing.md, paddingVertical: tokens.spacing.sm },
  headerTouchContent: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  matchTouch: { borderRadius: tokens.radius.md },
  matchTouchContent: { padding: tokens.spacing.sm },
});

export function MatchdayMatches({ matches = [], onNavigate }: MatchdayMatchesProps) {
  const router = useRouter();

  // Group matches by day
  const matchesByDay = useMemo(() => {
    const grouped: Record<string, MatchMini[]> = {};
    matches.forEach((m) => {
      const key = formatMatchdayHeader(m.date);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(m);
    });
    return grouped;
  }, [matches]);

  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const toggleDay = (day: string) => setExpandedDays((prev) => ({ ...prev, [day]: !prev[day] }));

  return (
    <View style={local.container}>
      {Object.entries(matchesByDay).map(([day, dayMatches]) => (
        <View key={day} style={local.groupWrap}>
          <View style={moduleStyles.sectionHeader}>
            <TouchableRipple
              onPress={() => toggleDay(day)}
              accessibilityRole="button"
              accessibilityLabel={`Giornata ${day}`}
              accessibilityHint="Tocca per espandere o comprimere le partite della giornata"
              accessibilityState={{ expanded: Boolean(expandedDays[day]) }}
              testID={`matchday.header.${day}`}
              style={local.headerTouch}
            >
              <View style={local.headerTouchContent}>
                <Text style={moduleStyles.sectionTitle}>{day}</Text>
                <ChevronRight
                  size={tokens.size.icon}
                  color={tokens.colors.textPrimary}
                  style={expandedDays[day] ? local.chevronExpanded : local.chevron}
                />
              </View>
            </TouchableRipple>
          </View>

          {expandedDays[day] &&
            dayMatches.map((match) => {
              const isFinished = match.status === 'FT';
              const hhmm = formatKickoffTime(match.date);
              return (
                <View key={match.id} style={moduleStyles.card}>
                  <TouchableRipple
                    style={local.matchTouch}
                    onPress={() =>
                      onNavigate ? onNavigate(match.id) : router.push(`/match/${match.id}`)
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Apri partita ${
                      match.home_team?.name ?? 'Sconosciuta'
                    } - ${match.away_team?.name ?? 'Sconosciuta'}`}
                    testID={`matchday.card.${match.id}`}
                  >
                    <View style={local.matchTouchContent}>
                      <View
                        style={
                          isFinished ? moduleStyles.statusLineFinished : moduleStyles.statusLineInfo
                        }
                      />

                      <View style={moduleStyles.row}>
                        <View style={moduleStyles.col}>
                          <View style={moduleStyles.teamRow}>
                            <Image
                              source={match.home_team?.logo ? { uri: match.home_team.logo } : null}
                              style={moduleStyles.logo}
                              contentFit="cover"
                              cachePolicy="memory-disk"
                            />
                            <Text style={moduleStyles.teamName} numberOfLines={2}>
                              {match.home_team?.name || 'Sconosciuta'}
                            </Text>
                          </View>

                          <View style={moduleStyles.teamRow}>
                            <Image
                              source={match.away_team?.logo ? { uri: match.away_team.logo } : null}
                              style={moduleStyles.logo}
                              contentFit="cover"
                              cachePolicy="memory-disk"
                            />
                            <Text style={moduleStyles.teamName} numberOfLines={2}>
                              {match.away_team?.name || 'Sconosciuta'}
                            </Text>
                          </View>
                        </View>

                        <View style={moduleStyles.centered}>
                          {isFinished ? (
                            <Text style={moduleStyles.score}>
                              {match.score_home ?? '-'} - {match.score_away ?? '-'}
                            </Text>
                          ) : (
                            <Text style={moduleStyles.time}>{hhmm}</Text>
                          )}
                        </View>
                      </View>
                    </View>
                  </TouchableRipple>
                </View>
              );
            })}
        </View>
      ))}
    </View>
  );
}

export {};
