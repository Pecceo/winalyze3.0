// File: src/modules/leagues/quotes/components/MatchList.tsx
// Descrizione: Lista partite selezionabili con loghi e chevron.
// Responsabilità: Mostrare le partite con home/away e notificare la selezione.
// Utilizzo: <MatchList matches={...} onSelect={...} />

import { ChevronRight } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { Image } from '@/shared/components/SafeImage';

import { tokens } from '../constants/tokens';
import type { Fixture } from '../services/schemas';

function TeamLogo({ logo, name }: { logo?: string | null; name?: string | null }) {
  if (!logo) return <View style={styles.logoPlaceholder} />;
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
        <TouchableRipple
          key={item.id}
          onPress={() => onSelect(item)}
          accessibilityRole="button"
          accessibilityLabel={`${item.home_team?.name ?? '—'} vs ${item.away_team?.name ?? '—'}`}
          testID={`match-${item.id}`}
          style={styles.card}
          borderless
        >
          <View style={styles.content}>
            <View style={[styles.teamRow, styles.homeTeamWrap]}>
              <TeamLogo logo={item.home_team?.logo ?? null} name={item.home_team?.name ?? null} />
              <Text numberOfLines={1} style={styles.teamName}>
                {item.home_team?.name ?? '—'}
              </Text>
            </View>

            <Text style={styles.vs}>VS</Text>

            <View style={[styles.teamRow, styles.awayTeamWrap]}>
              <Text numberOfLines={1} style={[styles.teamName, styles.teamNameAway]}>
                {item.away_team?.name ?? '—'}
              </Text>
              <TeamLogo logo={item.away_team?.logo ?? null} name={item.away_team?.name ?? null} />
            </View>

            <ChevronRight size={16} color={tokens.colors.textMuted} />
          </View>
        </TouchableRipple>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  awayTeamWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  card: {
    backgroundColor: tokens.colors.transparent,
    borderRadius: tokens.radius.lg,
    borderWidth: 0,
    marginBottom: tokens.spacing.sm,
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.md,
  },
  homeTeamWrap: {
    flex: 1,
  },
  logo: {
    height: 22,
    width: 22,
  },
  logoPlaceholder: {
    backgroundColor: tokens.colors.surfaceAlt,
    borderRadius: 999,
    height: 22,
    width: 22,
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
  vs: {
    color: tokens.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
});
