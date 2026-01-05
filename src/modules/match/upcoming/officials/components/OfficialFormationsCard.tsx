// File: src/modules/match/upcoming/officials/components/OfficialFormationsCard.tsx
// Descrizione: Card presentazionale delle formazioni con layout identico al legacy.

// Import librerie di base
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import type { ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import helper/utilità
// Import componenti/moduli interni
import { OFFICIALS_COLORS, OFFICIALS_DIMENSIONS, OFFICIALS_SPACING, OFFICIALS_TYPO } from '../constants/ui';
import { of } from '../i18n/register';
import type { PlayerView } from '../types';
import { getRatingColor } from '../utils/rating';

type Props = {
  isOfficialLineup: boolean;
  homePlayers: PlayerView[];
  awayPlayers: PlayerView[];
  homeFormation: string;
  awayFormation: string;
  homeTeamLogo?: string | null;
  awayTeamLogo?: string | null;
  onPlayerPress: (playerId: string | number) => void;
};

const FIELD_LAYOUT = {
  lineTop: 3,
  lineStandard: 2,
  centerCircle: 80,
  penaltyHeight: 80,
  smallBoxHeight: 40,
  penaltyWidth: '70%' as const,
  penaltyOffset: '15%' as const,
  smallBoxWidth: '40%' as const,
  smallBoxOffset: '30%' as const,
  goalWidth: '16%' as const,
  goalOffset: '42%' as const,
};

// Nome e ruolo: OfficialFormationsCard — lavagna formazioni ufficiali/frequenti con MVP.
// Quando viene usata: tab Officials del pre-match.
// Note tecniche: layout identico al legacy, colori/token centralizzati in constants/ui.
export function OfficialFormationsCard(props: Props) {
  const {
    isOfficialLineup,
    homePlayers,
    awayPlayers,
    homeFormation,
    awayFormation,
    onPlayerPress,
  } = props;
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const baseWidth = OFFICIALS_DIMENSIONS.fieldWidth;
  const baseHeight = OFFICIALS_DIMENSIONS.fieldHeight;
  const availableWidth = Math.max(240, windowWidth - OFFICIALS_SPACING.lg * 2);
  const scaledWidth = Math.min(baseWidth, availableWidth);
  const scale = scaledWidth / baseWidth;
  const scaledHeight = Math.min(baseHeight * scale, windowHeight * 0.9);

  const fieldStyle = useMemo(
    () => [
      styles.field,
      {
        width: scaledWidth,
        height: scaledHeight,
        borderRadius: OFFICIALS_DIMENSIONS.fieldRadius * scale,
        borderWidth: OFFICIALS_DIMENSIONS.fieldBorderWidth * scale,
      },
    ],
    [scaledWidth, scaledHeight, scale],
  );

  const fieldLayerStyle = useMemo(
    () => [
      styles.fieldLayer,
      {
        paddingHorizontal: OFFICIALS_DIMENSIONS.fieldPaddingH * scale,
        paddingVertical: OFFICIALS_DIMENSIONS.fieldPaddingV * scale,
      },
    ],
    [scale],
  );

  // MVP calcolato solo in presenza di rating
  const mvpId = useMemo(() => {
    const all = [...homePlayers, ...awayPlayers].filter((p) => p.rating && p.rating > 0);
    if (all.length === 0) return null;
    return all.reduce((best, p) => (best && best.rating! > (p.rating ?? 0) ? best : p)).id;
  }, [homePlayers, awayPlayers]);

  return (
    <View style={styles.container}>
      <View style={styles.titleWrap}>
        <Text style={styles.title}>
          {(isOfficialLineup
            ? of('officialTitle', 'Formazioni ufficiali')
            : of('frequentTitle', 'Formazioni frequenti')
          ).toUpperCase()}
        </Text>
        <Text style={styles.invisibleText}>
          {isOfficialLineup
            ? of('officialTitle', 'Formazioni ufficiali')
            : of('frequentTitle', 'Formazioni frequenti')}
        </Text>
      </View>

      <View style={styles.body}>
        <View style={styles.formationsRow}>
          <View style={styles.formationItem}>
            <Text style={styles.formationHome}>{homeFormation}</Text>
          </View>
          <View style={styles.formationItem}>
            <Text style={styles.formationAway}>{awayFormation}</Text>
          </View>
        </View>
        <Text style={styles.invisibleText}>
          {`${homeFormation} ${of('formation.vs', 'vs')} ${awayFormation}`}
        </Text>

        <View style={fieldStyle}>
          <FieldMarkings scale={scale} />
          <View style={fieldLayerStyle}>
            <View style={styles.halves}>
              <View style={styles.half}>
                {renderFormation({ players: homePlayers, isHome: true, onPlayerPress, mvpId })}
              </View>
              <View style={styles.half}>
                {renderFormation({ players: awayPlayers, isHome: false, onPlayerPress, mvpId })}
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function FieldMarkings({ scale }: { scale: number }) {
  const marks = useMemo(() => createFieldStyles(scale), [scale]);
  return (
    <View style={styles.fieldMarkings}>
      <View style={marks.lineTop} />
      <View style={marks.lineBottom} />
      <View style={marks.lineCenter} />
      <View style={marks.centerCircle} />
      <View style={marks.penaltyTop} />
      <View style={marks.smallBoxTop} />
      <View style={marks.goalTop} />
      <View style={marks.penaltyBottom} />
      <View style={marks.smallBoxBottom} />
      <View style={marks.goalBottom} />
    </View>
  );
}

function renderFormation({
  players,
  isHome,
  onPlayerPress,
  mvpId,
}: {
  players: PlayerView[];
  isHome: boolean;
  onPlayerPress: (id: string | number) => void;
  mvpId: string | number | null;
}) {
  if (!players || players.length === 0) {
    return (
      <View style={styles.emptyFormation}>
        <Text style={styles.emptyFormationText}>
          {of('noFormation', 'Formazione non disponibile')}
        </Text>
      </View>
    );
  }

  // Raggruppa per riga e ordina per colonna
  const playersByRow: Record<number, PlayerView[]> = {};
  players.forEach((p) => {
    playersByRow[p.row] = playersByRow[p.row] ? [...playersByRow[p.row], p] : [p];
  });
  Object.keys(playersByRow).forEach((r) => {
    const n = Number(r);
    playersByRow[n].sort((a, b) => a.col - b.col);
  });

  const sortedRows = Object.keys(playersByRow)
    .map(Number)
    .sort((a, b) => (isHome ? a - b : b - a));

  return (
    <View style={styles.rows}>
      {sortedRows.map((row) => (
        <View key={row} style={styles.row}>
          {playersByRow[row].map((player) => (
            <TouchableRipple
              key={String(player.id)}
              style={styles.playerTouch}
              onPress={() => onPlayerPress(player.id)}
            >
              <View>
                {mvpId !== null && String(mvpId) === String(player.id) && (
                  <View style={styles.star}>
                    <Text style={styles.starText}>⭐</Text>
                  </View>
                )}

                <View
                  style={[
                    styles.jersey,
                    { borderColor: isHome ? OFFICIALS_COLORS.home : OFFICIALS_COLORS.away },
                  ]}
                >
                  <Text style={[styles.jerseyText, isHome ? styles.jerseyTextHome : styles.jerseyTextAway]}>
                    {player.jersey}
                  </Text>
                </View>

                {player.rating && player.rating > 0 && (
                  <View
                    style={[
                      styles.ratingBadge,
                      { backgroundColor: getRatingColor(player.rating) },
                    ]}
                  >
                    <Text style={styles.ratingBadgeText}>{player.rating.toFixed(1)}</Text>
                  </View>
                )}

                <Text
                  style={[
                    styles.playerName,
                    player.rating && player.rating > 0
                      ? styles.playerNameWithRating
                      : styles.playerNameWithoutRating,
                  ]}
                  numberOfLines={2}
                >
                  {player.name}
                </Text>
              </View>
            </TouchableRipple>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, padding: OFFICIALS_SPACING.lg },
  container: { flex: 1 },
  emptyFormation: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  emptyFormationText: { color: OFFICIALS_COLORS.textPrimary },
  field: {
    alignSelf: 'center',
    backgroundColor: OFFICIALS_COLORS.background,
    borderColor: OFFICIALS_COLORS.neutralStrong,
    marginBottom: OFFICIALS_SPACING.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  fieldLayer: {
    bottom: 0,
    left: 0,
    paddingHorizontal: OFFICIALS_DIMENSIONS.fieldPaddingH,
    paddingVertical: OFFICIALS_DIMENSIONS.fieldPaddingV,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  fieldMarkings: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  formationAway: { color: OFFICIALS_COLORS.away, fontWeight: '500' },
  formationHome: { color: OFFICIALS_COLORS.home, fontWeight: '500' },
  formationItem: { alignItems: 'center' },
  formationsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: OFFICIALS_SPACING.lg,
  },
  half: { flex: 0.5, paddingBottom: OFFICIALS_SPACING.md, paddingTop: OFFICIALS_SPACING.lg },
  halves: { flex: 1, flexDirection: 'column' },
  invisibleText: { height: 0, opacity: 0, position: 'absolute' },
  jersey: {
    alignItems: 'center',
    backgroundColor: OFFICIALS_COLORS.background,
    borderRadius: OFFICIALS_DIMENSIONS.jerseyRadius,
    borderWidth: OFFICIALS_DIMENSIONS.jerseyBorder,
    height: OFFICIALS_DIMENSIONS.jerseySize,
    justifyContent: 'center',
    width: OFFICIALS_DIMENSIONS.jerseySize,
    zIndex: 1,
  },
  jerseyText: { fontSize: OFFICIALS_TYPO.jersey, fontWeight: 'bold' },
  jerseyTextAway: { color: OFFICIALS_COLORS.away },
  jerseyTextHome: { color: OFFICIALS_COLORS.home },
  playerName: {
    color: OFFICIALS_COLORS.textPrimary,
    fontSize: OFFICIALS_TYPO.player,
    fontWeight: '500',
    textAlign: 'center',
    width: OFFICIALS_DIMENSIONS.playerNameWidth,
  },
  playerNameWithRating: { marginTop: OFFICIALS_SPACING.xs },
  playerNameWithoutRating: { marginTop: OFFICIALS_SPACING.sm },
  playerTouch: { alignItems: 'center', position: 'relative', zIndex: 1 },
  ratingBadge: {
    alignSelf: 'center',
    borderRadius: OFFICIALS_DIMENSIONS.ratingBadgeRadius,
    marginTop: OFFICIALS_SPACING.xs,
    paddingHorizontal: 4,
    paddingVertical: 1,
    zIndex: 1,
  },
  ratingBadgeText: { color: OFFICIALS_COLORS.badgeText, fontSize: OFFICIALS_TYPO.badge, fontWeight: 'bold' },
  row: { flexDirection: 'row', justifyContent: 'space-around', marginVertical: OFFICIALS_SPACING.xs },
  rows: { flex: 1, justifyContent: 'space-evenly', paddingVertical: OFFICIALS_SPACING.xs },
  star: { alignSelf: 'center', position: 'absolute', top: -OFFICIALS_DIMENSIONS.starOffset, zIndex: 1 },
  starText: { color: OFFICIALS_COLORS.ratingStar, fontSize: OFFICIALS_TYPO.jersey },
  title: {
    color: OFFICIALS_COLORS.textPrimary,
    fontSize: OFFICIALS_TYPO.title,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  titleWrap: { alignItems: 'center', padding: OFFICIALS_SPACING.lg },
});

function createFieldStyles(scale: number): Record<string, ViewStyle> {
  const s = (v: number) => v * scale;
  const border = OFFICIALS_DIMENSIONS.fieldBorderWidth * scale;
  return {
    centerCircle: {
      borderColor: OFFICIALS_COLORS.neutralStrong,
      borderRadius: s(FIELD_LAYOUT.centerCircle) / 2,
      borderWidth: border,
      height: s(FIELD_LAYOUT.centerCircle),
      left: '50%',
      marginLeft: -s(FIELD_LAYOUT.centerCircle) / 2,
      marginTop: -s(FIELD_LAYOUT.centerCircle) / 2,
      position: 'absolute',
      top: '50%',
      width: s(FIELD_LAYOUT.centerCircle),
    },
    goalBottom: {
      backgroundColor: OFFICIALS_COLORS.neutralStrong,
      bottom: -border,
      height: border * 2,
      left: FIELD_LAYOUT.goalOffset,
      position: 'absolute',
      width: FIELD_LAYOUT.goalWidth,
    },
    goalTop: {
      backgroundColor: OFFICIALS_COLORS.neutralStrong,
      height: border * 2,
      left: FIELD_LAYOUT.goalOffset,
      position: 'absolute',
      top: -border,
      width: FIELD_LAYOUT.goalWidth,
    },
    lineBottom: {
      backgroundColor: OFFICIALS_COLORS.neutralStrong,
      bottom: 0,
      height: s(FIELD_LAYOUT.lineStandard),
      position: 'absolute',
      width: '100%',
    },
    lineCenter: {
      backgroundColor: OFFICIALS_COLORS.neutralStrong,
      height: s(FIELD_LAYOUT.lineStandard),
      marginTop: -border / 2,
      position: 'absolute',
      top: '50%',
      width: '100%',
    },
    lineTop: {
      backgroundColor: OFFICIALS_COLORS.neutralStrong,
      height: s(FIELD_LAYOUT.lineTop),
      position: 'absolute',
      top: 0,
      width: '100%',
    },
    penaltyBottom: {
      borderColor: OFFICIALS_COLORS.neutralStrong,
      borderLeftWidth: border,
      borderRightWidth: border,
      borderTopWidth: border,
      bottom: 0,
      height: s(FIELD_LAYOUT.penaltyHeight),
      left: FIELD_LAYOUT.penaltyOffset,
      position: 'absolute',
      width: FIELD_LAYOUT.penaltyWidth,
    },
    penaltyTop: {
      borderBottomWidth: border,
      borderColor: OFFICIALS_COLORS.neutralStrong,
      borderLeftWidth: border,
      borderRightWidth: border,
      height: s(FIELD_LAYOUT.penaltyHeight),
      left: FIELD_LAYOUT.penaltyOffset,
      position: 'absolute',
      top: 0,
      width: FIELD_LAYOUT.penaltyWidth,
    },
    smallBoxBottom: {
      borderColor: OFFICIALS_COLORS.neutralStrong,
      borderLeftWidth: border,
      borderRightWidth: border,
      borderTopWidth: border,
      bottom: 0,
      height: s(FIELD_LAYOUT.smallBoxHeight),
      left: FIELD_LAYOUT.smallBoxOffset,
      position: 'absolute',
      width: FIELD_LAYOUT.smallBoxWidth,
    },
    smallBoxTop: {
      borderBottomWidth: border,
      borderColor: OFFICIALS_COLORS.neutralStrong,
      borderLeftWidth: border,
      borderRightWidth: border,
      height: s(FIELD_LAYOUT.smallBoxHeight),
      left: FIELD_LAYOUT.smallBoxOffset,
      position: 'absolute',
      top: 0,
      width: FIELD_LAYOUT.smallBoxWidth,
    },
  };
}
