// File: src/modules/match/upcoming/combined-formations/components/Field.tsx
// Descrizione: Campo semplificato che mostra moduli e lista giocatori casa/trasferta.
// Responsabilità: Presentare le formazioni e propagare l'evento di selezione giocatore.
// Utilizzo: Usato dalla CombinedFormationsScreen.

// Import librerie di base
import React, { memo, useCallback, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { combinedTokens } from '../constants/tokens';
import { cf } from '../i18n/register';
import type { PlayerView } from '../types';

// Import componenti/moduli interni
// (PlayerBadge non usato in questa versione del campo)

const HIT_SLOP = { top: 8, right: 8, bottom: 8, left: 8 };

export type FieldProps = {
  homeFormation: string;
  awayFormation: string;
  homePlayers: PlayerView[];
  awayPlayers: PlayerView[];
  selectedPlayer?: PlayerView | null;
  nearbyPlayers?: PlayerView[];
  // Posizione normalizzata [0..1] dal hook
  getPlayerPosition?: (p: PlayerView) => { x: number; y: number };
  onPlayerPress?: (p: PlayerView) => void;
};

export const Field = memo(function Field({
  homeFormation,
  awayFormation,
  homePlayers,
  awayPlayers,
  selectedPlayer,
  nearbyPlayers,
  getPlayerPosition,
  onPlayerPress,
}: FieldProps) {
  const width = combinedTokens.field.width;
  const height = combinedTokens.field.height;
  const padding = combinedTokens.field.padding;

  const fieldPlayersHome = useMemo(() => homePlayers.filter((p) => p.row !== 1), [homePlayers]);
  const fieldPlayersAway = useMemo(() => awayPlayers.filter((p) => p.row !== 1), [awayPlayers]);

  const isNearby = useCallback(
    (p: PlayerView) => !!nearbyPlayers?.some((x) => String(x.id) === String(p.id)),
    [nearbyPlayers],
  );

  const renderDot = useCallback(
    (p: PlayerView, color: 'home' | 'away') => {
      const sel = selectedPlayer && String(selectedPlayer.id) === String(p.id);
      const near = isNearby(p);
      const pos = getPlayerPosition ? getPlayerPosition(p) : { x: 0.5, y: 0.5 };
      // Mappa pos su campo unico (legacy). y può superare 1.0 per alcuni casi away
      const usableH = height - padding * 2;
      const y = padding + pos.y * usableH;
      const x = padding + pos.x * (width - padding * 2);
      const teamLabel =
        color === 'home'
          ? cf('home', 'Casa')
          : cf('away', 'Ospiti');

      return (
        <TouchableRipple
          key={String(p.id)}
          accessibilityRole="button"
          accessibilityState={{ selected: !!sel }}
          accessibilityLabel={`${p.name} ${teamLabel}`}
          hitSlop={HIT_SLOP}
          onPress={() => onPlayerPress?.(p)}
          /* eslint-disable-next-line react-native/no-inline-styles */
          style={[styles.playerWrapper, { top: y - 18, left: x - 18 }]}
          testID={`combined-player-${p.id}`}
        >
          <View>
            <View
              style={[
                styles.dot,
                color === 'home' ? styles.dotHome : styles.dotAway,
                sel ? styles.dotSelected : near ? styles.dotNearby : styles.dotDefault,
              ]}
            >
              <Text style={styles.dorsal}>{p.number ?? ''}</Text>
            </View>
            <View style={styles.nameTag}>
              <Text style={styles.nameText} numberOfLines={1}>
                {p.name}
              </Text>
            </View>
          </View>
        </TouchableRipple>
      );
    },
    [getPlayerPosition, height, isNearby, onPlayerPress, padding, selectedPlayer, width],
  );

  return (
    <View>
      <Text style={styles.caption}>
        {cf('home', 'Casa')}: {homeFormation || '-'}
      </Text>
      <Text style={styles.caption}>
        {cf('away', 'Ospiti')}: {awayFormation || '-'}
      </Text>

      <View style={[styles.field, { width, height }]}>
        {/* Marcature del campo */}
        <View style={styles.markings}>
          {/* Linee porta */}
          <View style={styles.topGoalLine} />
          <View style={styles.bottomGoalLine} />
          {/* Linea di centrocampo */}
          <View style={styles.centerLine} />
          {/* Cerchio di centrocampo */}
          <View style={styles.centerCircle} />
          {/* Aree rigore/porta semplificate */}
          <View style={styles.topPenalty} />
          <View style={styles.topGoalArea} />
          <View style={styles.topGoal} />
          <View style={styles.bottomPenalty} />
          <View style={styles.bottomGoalArea} />
          <View style={styles.bottomGoal} />
        </View>

        {/* Layer giocatori */}
        <View style={styles.playersLayer}>
          {fieldPlayersHome.map((p) => renderDot(p, 'home'))}
          {fieldPlayersAway.map((p) => renderDot(p, 'away'))}
        </View>
      </View>
    </View>
  );
});

Field.displayName = 'Field';

const styles = StyleSheet.create({
  bottomGoal: {
    backgroundColor: combinedTokens.colors.line,
    bottom: -2,
    height: 4,
    left: '42%',
    position: 'absolute',
    width: '16%',
  },
  bottomGoalArea: {
    borderColor: combinedTokens.colors.line,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderTopWidth: 2,
    bottom: 0,
    height: 25,
    left: '30%',
    position: 'absolute',
    width: '40%',
  },
  bottomGoalLine: {
    backgroundColor: combinedTokens.colors.line,
    bottom: 0,
    height: 2,
    position: 'absolute',
    width: '100%',
  },
  bottomPenalty: {
    borderColor: combinedTokens.colors.line,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderTopWidth: 2,
    bottom: 0,
    height: 50,
    left: '15%',
    position: 'absolute',
    width: '70%',
  },
  caption: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.md,
    fontWeight: '600',
  },
  centerCircle: {
    borderColor: combinedTokens.colors.line,
    borderRadius: 30,
    borderWidth: 2,
    height: 60,
    left: '50%',
    marginLeft: -30,
    marginTop: -30,
    position: 'absolute',
    top: '50%',
    width: 60,
  },
  centerLine: {
    backgroundColor: combinedTokens.colors.line,
    height: 2,
    marginTop: -1,
    position: 'absolute',
    top: '50%',
    width: '100%',
  },
  dorsal: {
    color: combinedTokens.colors.text,
    fontSize: 12,
    fontWeight: 'bold',
  },
  dot: {
    alignItems: 'center',
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    width: 36,
  },
  dotAway: {
    backgroundColor: combinedTokens.colors.away,
  },
  dotDefault: {
    borderColor: combinedTokens.colors.text,
    borderWidth: 2,
  },
  dotHome: {
    backgroundColor: combinedTokens.colors.home,
  },
  dotNearby: {
    borderColor: combinedTokens.colors.nearbyBorder,
    borderWidth: 4,
    elevation: 5,
    shadowColor: combinedTokens.colors.shadow,
  },
  dotSelected: {
    borderColor: combinedTokens.colors.selectedBorder,
    borderWidth: 4,
    elevation: 5,
    shadowColor: combinedTokens.colors.shadow,
  },
  field: {
    alignSelf: 'center',
    backgroundColor: combinedTokens.colors.fieldBg,
    borderColor: combinedTokens.colors.line,
    borderRadius: 8,
    borderWidth: 2,
    marginTop: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  markings: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  nameTag: {
    backgroundColor: combinedTokens.colors.cardBg,
    borderRadius: combinedTokens.radius.sm,
    marginTop: 4,
    maxWidth: 90,
    paddingHorizontal: combinedTokens.spacing.xs,
    paddingVertical: 2,
  },
  nameText: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.sm,
    textAlign: 'center',
  },
  playerWrapper: {
    alignItems: 'center',
    position: 'absolute',
  },
  playersLayer: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  topGoal: {
    backgroundColor: combinedTokens.colors.line,
    height: 4,
    left: '42%',
    position: 'absolute',
    top: -2,
    width: '16%',
  },
  topGoalArea: {
    borderBottomWidth: 2,
    borderColor: combinedTokens.colors.line,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    height: 25,
    left: '30%',
    position: 'absolute',
    top: 0,
    width: '40%',
  },
  topGoalLine: {
    backgroundColor: combinedTokens.colors.line,
    height: 3,
    position: 'absolute',
    top: 0,
    width: '100%',
  },
  topPenalty: {
    borderBottomWidth: 2,
    borderColor: combinedTokens.colors.line,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    height: 50,
    left: '15%',
    position: 'absolute',
    top: 0,
    width: '70%',
  },
});
