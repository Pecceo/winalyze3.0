// File: src/modules/match/upcoming/headtohead/components/MinuteRing.tsx
// Descrizione: Anello del minuto medio del primo gol.
// Responsabilità: Rendere un minuto su novanta come frazione di cerchio. Nessuna logica.
// Utilizzo: Blocco "quando si sblocca" della vista classica.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import SvgBase, { Circle } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

import { mh } from '../i18n/register';

export type MinuteRingProps = {
  /** Minuto medio del primo gol. Null quando nessuna sfida coperta ha gol. */
  minute: number | null;
  testID: string;
};

const SIZE = 66;
const STROKE = 5;
/** Una partita dura novanta minuti: è la scala naturale dell'anello. */
const FULL_MINUTES = 90;

export function MinuteRing({ minute, testID }: MinuteRingProps) {
  const theme = useAppTheme();
  const radius = (SIZE - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled =
    minute === null ? 0 : Math.min(1, Math.max(0, minute / FULL_MINUTES)) * circumference;

  const styles = StyleSheet.create({
    centre: { alignItems: 'center', position: 'absolute' },
    label: { color: theme.colors.textMuted, fontSize: Math.max(9, theme.fontSizes.xs - 3) },
    root: { alignItems: 'center', height: SIZE, justifyContent: 'center', width: SIZE },
    value: {
      color: theme.colors.info,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
    },
  });

  return (
    <View
      style={styles.root}
      testID={testID}
      accessibilityLabel={`${mh('timing.firstGoal', 'primo gol in media')} ${minute ?? '—'}`}
    >
      <SvgBase width={SIZE} height={SIZE}>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={radius}
          stroke={withAlpha(theme.colors.white, 0.08)}
          strokeWidth={STROKE}
          fill="none"
        />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={radius}
          stroke={theme.colors.info}
          strokeWidth={STROKE}
          strokeDasharray={`${filled} ${circumference}`}
          strokeLinecap="round"
          fill="none"
          rotation={-90}
          originX={SIZE / 2}
          originY={SIZE / 2}
        />
      </SvgBase>
      <View style={styles.centre}>
        <Text style={styles.value}>{minute === null ? '—' : `${minute}'`}</Text>
        <Text style={styles.label}>{mh('timing.firstGoal', 'primo gol in media')}</Text>
      </View>
    </View>
  );
}
