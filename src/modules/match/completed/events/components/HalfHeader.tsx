// File: src/modules/match/completed/events/components/HalfHeader.tsx
// Descrizione: Header di sezione per distinguere i tempi nella lista eventi.
// Responsabilità: Divisore con etichetta centrata della metà (es. "Primo tempo").
// Utilizzo: Usato come header di ogni sezione della lista eventi (timeline).

// Import librerie di base
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Nome e ruolo: HalfHeader — divisore presentazionale tra i tempi.
// Note tecniche: nessuna logica, solo stile (hairline + label centrata).
export function HalfHeader({ label }: { label: string }) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        line: {
          backgroundColor: theme.colors.border,
          flex: 1,
          height: StyleSheet.hairlineWidth,
        },
        text: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
          letterSpacing: 0.6,
          textTransform: 'uppercase',
        },
        wrapper: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
        },
      }) as const,
    [theme],
  );
  // Render JSX
  return (
    <View style={styles.wrapper}>
      <View style={styles.line} />
      <Text style={styles.text}>{label}</Text>
      <View style={styles.line} />
    </View>
  );
}

// Esportazioni: HalfHeader è esportato come named export per l'uso nella timeline degli eventi.
