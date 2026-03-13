// File: src/modules/leagues/quotes/components/MatchList.tsx
// Descrizione: Lista partite selezionabili.
// Responsabilità: Mostrare le partite con home/away e notificare la selezione.
// Utilizzo: <MatchList matches={...} onSelect={...} />

import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { tokens } from '../constants/tokens';
import type { Fixture } from '../services/schemas';

const styles = StyleSheet.create({
  awayTeamWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  card: {
    backgroundColor: tokens.colors.transparent,
    borderRadius: tokens.radius.md,
    borderWidth: 0,
    marginBottom: tokens.spacing.sm,
  },
  cardContent: { padding: tokens.spacing.md },
  homeTeamWrap: {
    flex: 1,
  },
  logo: {
    height: 20,
    width: 20,
  },
  teamName: {
    color: tokens.colors.text,
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  teamNameAway: {
    textAlign: 'right',
  },
  teamRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  teamsWrap: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  touch: { borderRadius: tokens.radius.md },
  vs: {
    color: tokens.colors.textDim,
    fontSize: 12,
    fontWeight: '700',
  },
});

function TeamLogo({ logo, name }: { logo?: string | null; name?: string | null }) {
  if (!logo) return null;
  return (
    <Image
      source={{ uri: logo }}
      style={styles.logo}
      accessibilityLabel={`${name ?? 'Team'} logo`}
    />
  );
}

export function MatchList({
  matches,
  onSelect,
}: {
  matches: Array<Pick<Fixture, 'id' | 'home_team' | 'away_team'>>;
  onSelect: (m: Pick<Fixture, 'id' | 'home_team' | 'away_team'>) => void;
}) {
  return (
    <View>
      {matches.map((item) => (
        <View key={item.id} style={styles.card}>
          <TouchableRipple
            onPress={() => onSelect(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.home_team?.name ?? '—'} vs ${item.away_team?.name ?? '—'}`}
            testID={`match-${item.id}`}
            style={styles.touch}
          >
            <View style={styles.cardContent}>
              <View style={styles.teamsWrap}>
                <View style={[styles.teamRow, styles.homeTeamWrap]}>
                  <TeamLogo
                    logo={item.home_team?.logo ?? null}
                    name={item.home_team?.name ?? null}
                  />
                  <Text numberOfLines={1} style={styles.teamName}>
                    {item.home_team?.name ?? '—'}
                  </Text>
                </View>

                <Text style={styles.vs}>VS</Text>

                <View style={[styles.teamRow, styles.awayTeamWrap]}>
                  <Text numberOfLines={1} style={[styles.teamName, styles.teamNameAway]}>
                    {item.away_team?.name ?? '—'}
                  </Text>
                  <TeamLogo
                    logo={item.away_team?.logo ?? null}
                    name={item.away_team?.name ?? null}
                  />
                </View>
              </View>
            </View>
          </TouchableRipple>
        </View>
      ))}
    </View>
  );
}
