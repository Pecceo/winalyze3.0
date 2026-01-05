// File: src/shared/components/EventIcon.tsx
// Descrizione: Icona evento partita (goal, cartellini, VAR, sostituzioni, ecc.).
// Responsabilità: Visualizzare un'icona coerente per il tipo di evento.
// Utilizzo: import { EventIcon } from '@/src/shared/components/EventIcon'

import React, { memo, useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

const colors = {
  fallbackBg: '#e5e7eb',
  fallbackText: '#4b5563',
} as const;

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
      case 14:
        return { uri: 'https://i.ibb.co/Q3gNN6gs/GOL.png' } as const;
      case 15:
        return { uri: 'https://i.ibb.co/QBx3MhM/AUTOGOL.png' } as const;
      case 16:
        return { uri: 'https://i.ibb.co/tT36T9gh/RIGORE.png' } as const;
      case 17:
        return { uri: 'https://i.ibb.co/Zz0XPSSB/RIGORE-SBAGLIATO.png' } as const;
      case 18:
      case 22:
        return { uri: 'https://i.ibb.co/7xfbFdNZ/SOSTITUZIONE.png' } as const;
      case 19:
        return { uri: 'https://i.ibb.co/bgJdZ5rL/CARTELLINO-GIALLO.png' } as const;
      case 20:
      case 1608:
      case 1610:
      case 1611:
      case 1612:
        return { uri: 'https://i.ibb.co/gMQzyT9F/CARTELLINO-ROSSO.png' } as const;
      case 21:
        return { uri: 'https://i.ibb.co/kgp7F0cy/DOPPIO-CARTELLINO-GIALLO.png' } as const;
      case 10:
        return { uri: 'https://i.ibb.co/fdMKnwNF/VAR.png' } as const;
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
        return { uri: 'https://i.ibb.co/Pv8DgxM6/INFORTUNIO.png' } as const;
      case 1609:
      case 1613:
      case 1614:
      case 1615:
      case 1616:
      case 1617:
      case 1618:
      case 1619:
        return { uri: 'https://i.ibb.co/zT0fLRQb/INDISPONIBILE.png' } as const;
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
