// File: src/modules/match/upcoming/headtohead/components/ConstantIcon.tsx
// Descrizione: Icona di un predicato, quando esiste un asset che lo rappresenta.
// Responsabilità: Mappare predicateId su un asset già presente in shared. Nessuna logica.
// Utilizzo: Apertura e richiami della sezione costanti.

import React from 'react';
import { StyleSheet } from 'react-native';

import {
  COMPARE_BALL_POSSESSION_ICON,
  COMPARE_CORNERS_ICON,
  COMPARE_FOULS_ICON,
  COMPARE_OFFSIDES_ICON,
  COMPARE_RED_CARDS_ICON,
  COMPARE_SAVES_ICON,
  COMPARE_SHOTS_ON_TARGET_ICON,
  COMPARE_TACKLES_ICON,
  COMPARE_TOTAL_SHOTS_ICON,
  COMPARE_YELLOW_CARDS_ICON,
  GOAL_ICON,
} from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';

/**
 * Solo i predicati con un asset che li rappresenta davvero. Gli assenti non hanno
 * icona: un ripiego generico direbbe all'utente qualcosa di falso.
 */
const ICONS: Record<string, number> = {
  over_1_5: GOAL_ICON,
  over_2_5: GOAL_ICON,
  over_3_5: GOAL_ICON,
  btts: GOAL_ICON,
  home_scores_2plus: GOAL_ICON,
  away_scores_2plus: GOAL_ICON,
  ht_over_0_5: GOAL_ICON,
  ht_goalless: GOAL_ICON,
  margin_2plus: GOAL_ICON,
  corners_over_8_5: COMPARE_CORNERS_ICON,
  corners_over_10_5: COMPARE_CORNERS_ICON,
  cards_over_3_5: COMPARE_YELLOW_CARDS_ICON,
  cards_over_4_5: COMPARE_YELLOW_CARDS_ICON,
  red_card: COMPARE_RED_CARDS_ICON,
  fouls_over_21_5: COMPARE_FOULS_ICON,
  home_sot_3plus: COMPARE_SHOTS_ON_TARGET_ICON,
  away_sot_3plus: COMPARE_SHOTS_ON_TARGET_ICON,
  home_possession_55plus: COMPARE_BALL_POSSESSION_ICON,
};

export type ConstantIconProps = {
  predicateId: string;
  size: number;
  testID?: string;
};

export function ConstantIcon({ predicateId, size, testID }: ConstantIconProps) {
  const styles = StyleSheet.create({ icon: { height: size, width: size } });

  const source = ICONS[predicateId];
  if (source === undefined) return null;

  return <Image source={source} style={styles.icon} contentFit="contain" testID={testID} />;
}

/**
 * Stessa idea per le medie: solo le metriche con un asset vero. Usata dal Task 6.
 */
const METRIC_ICONS: Record<string, number> = {
  goals_total: GOAL_ICON,
  goals_for: GOAL_ICON,
  goals_against: GOAL_ICON,
  ht_goals_total: GOAL_ICON,
  over_2_5_rate: GOAL_ICON,
  btts_rate: GOAL_ICON,
  corners_total: COMPARE_CORNERS_ICON,
  corners_for: COMPARE_CORNERS_ICON,
  shots_for: COMPARE_TOTAL_SHOTS_ICON,
  shots_against: COMPARE_TOTAL_SHOTS_ICON,
  sot_for: COMPARE_SHOTS_ON_TARGET_ICON,
  sot_against: COMPARE_SHOTS_ON_TARGET_ICON,
  possession_for: COMPARE_BALL_POSSESSION_ICON,
  fouls_total: COMPARE_FOULS_ICON,
  offsides_for: COMPARE_OFFSIDES_ICON,
  offsides_against: COMPARE_OFFSIDES_ICON,
  saves_for: COMPARE_SAVES_ICON,
  saves_against: COMPARE_SAVES_ICON,
  tackles_for: COMPARE_TACKLES_ICON,
  tackles_against: COMPARE_TACKLES_ICON,
  cards_total: COMPARE_YELLOW_CARDS_ICON,
  red_cards_total: COMPARE_RED_CARDS_ICON,
};

export type MetricIconProps = { metricId: string; size: number; testID?: string };

export function MetricIcon({ metricId, size, testID }: MetricIconProps) {
  const styles = StyleSheet.create({ icon: { height: size, width: size } });
  const source = METRIC_ICONS[metricId];
  if (source === undefined) return null;
  return <Image source={source} style={styles.icon} contentFit="contain" testID={testID} />;
}
