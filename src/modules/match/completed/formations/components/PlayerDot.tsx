// File: src/modules/match/completed/formations/components/PlayerDot.tsx
// Descrizione: Punto giocatore con numero, rating e badge MVP
// Responsabilità: Componente presentazionale interattivo

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import stili o tema
import { tokens } from '../constants/ui';
import { getRatingColor } from '../utils/rating';

export type PlayerDotProps = {
  id: string | number;
  number?: string | number | null | undefined;
  rating?: number | null | undefined;
  isMvp?: boolean | undefined;
  team: 'home' | 'away';
  onPress?: ((id: string | number) => void) | undefined;
};

export function PlayerDot({ id, number, rating, isMvp, team, onPress }: PlayerDotProps) {
  const teamDotStyle = team === 'home' ? styles.dotHome : styles.dotAway;
  const pillColor = getRatingColor(rating ?? 0);
  return (
    <TouchableRipple style={styles.container} onPress={() => onPress?.(id)} testID="PlayerDot">
      <View>
        <View style={[styles.dot, teamDotStyle]}>
          <Text style={styles.number}>{number ?? '?'}</Text>
        </View>
        {typeof rating === 'number' && rating > 0 ? (
          <View style={[styles.pill, { backgroundColor: pillColor }]}>
            <Text style={styles.pillText}>{rating.toFixed(1)}</Text>
          </View>
        ) : null}
        {isMvp ? <Text style={styles.mvp}>★</Text> : null}
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', position: 'relative' },
  dot: { alignItems: 'center', borderRadius: 14, height: 28, justifyContent: 'center', width: 28 },
  dotAway: { backgroundColor: tokens.colors.away },
  dotHome: { backgroundColor: tokens.colors.home },
  mvp: { color: tokens.colors.brand, fontSize: 12, marginTop: 4 },
  number: { color: tokens.colors.textPrimary, fontSize: 12, fontWeight: '700' },
  pill: { borderRadius: 8, marginTop: 4, paddingHorizontal: 6, paddingVertical: 2 },
  pillText: { color: tokens.colors.textPrimary, fontSize: 10, fontWeight: '700' },
});
