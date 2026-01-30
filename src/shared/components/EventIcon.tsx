// File: src/shared/components/EventIcon.tsx
// Descrizione: Icona evento partita (goal, cartellini, VAR, sostituzioni, ecc.).
// Responsabilità: Visualizzare un'icona coerente per il tipo di evento.
// Utilizzo: import { EventIcon } from '@/src/shared/components/EventIcon'

import React, { memo, useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

/* eslint-disable @typescript-eslint/no-require-imports */
const ASSIST_ICON = require('@/assets/images/assist.png');
const GOAL_ICON = require('@/assets/images/goal.png');
const MISSED_PENALTY_ICON = require('@/assets/images/missed-penalty.png');
const OWN_GOAL_ICON = require('@/assets/images/own-goal.png');
const PENALTY_ICON = require('@/assets/images/penalty.png');
const RED_CARD_ICON = require('@/assets/images/red-card.png');
const SECOND_YELLOW_ICON = require('@/assets/images/second-yellow.png');
const SUBSTITUTION_ICON = require('@/assets/images/substitution.png');
const VAR_ICON = require('@/assets/images/var.png');
const YELLOW_CARD_ICON = require('@/assets/images/yellow-card.png');
/* eslint-enable @typescript-eslint/no-require-imports */

const colors = {
  fallbackBg: '#e5e7eb',
  fallbackText: '#4b5563',
} as const;

export const ASSIST_EVENT_TYPE = 9001;

export type EventIconProps = {
  typeId: number;
  size?: 'small' | 'medium' | 'large';
};

export const EventIcon = memo(function EventIcon({ typeId, size = 'small' }: EventIconProps) {
  const dimensions = useMemo(() => {
    const sizeMap = {
      small: { width: 16, height: 16 },
      medium: { width: 20, height: 20 },
      large: { width: 24, height: 24 },
    } as const;
    return sizeMap[size];
  }, [size]);

  const { width, height } = dimensions;

  const iconSource = useMemo(() => {
    switch (typeId) {
      case ASSIST_EVENT_TYPE:
        return ASSIST_ICON;
      case 14:
        return GOAL_ICON;
      case 15:
        return OWN_GOAL_ICON;
      case 16:
        return PENALTY_ICON;
      case 17:
        return MISSED_PENALTY_ICON;
      case 18:
      case 22:
        return SUBSTITUTION_ICON;
      case 19:
        return YELLOW_CARD_ICON;
      case 20:
      case 1608:
      case 1610:
      case 1611:
      case 1612:
        return RED_CARD_ICON;
      case 21:
        return SECOND_YELLOW_ICON;
      case 10:
        return VAR_ICON;
      case 23:
      case 587:
      case 1918:
      case 1994:
      case 540:
      case 545:
      case 743:
      case 1959:
      case 535:
      case 2017:
      case 1916:
      case 598:
      case 557:
        return null;
      case 1609:
      case 1613:
      case 1614:
      case 1615:
      case 1616:
      case 1617:
      case 1618:
      case 1619:
        return null;
      default:
        return null;
    }
  }, [typeId]);

  if (iconSource) {
    return (
      <Image
        source={iconSource}
        style={[styles.icon, { height, width: typeId === 21 ? width * 1.2 : width }]}
        resizeMode="contain"
      />
    );
  }

  return (
    <View style={[styles.fallback, { height, width }]}>
      <Text style={styles.fallbackText}>•</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    backgroundColor: colors.fallbackBg,
    borderRadius: 4,
    justifyContent: 'center',
  },
  fallbackText: {
    color: colors.fallbackText,
    fontSize: 10,
    fontWeight: '500',
  },
  icon: {
    // Specific size set via array merge
  },
});
