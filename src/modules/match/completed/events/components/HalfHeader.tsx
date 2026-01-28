// File: src/modules/match/completed/events/components/HalfHeader.tsx
// Descrizione: Header di sezione per distinguere primo e secondo tempo nella lista eventi.
// Responsabilità: Visualizzare l'etichetta della metà (es. "Primo tempo", "Secondo tempo").
// Utilizzo: Usato come renderSectionHeader nella SectionList degli eventi.

// Import librerie di base
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Nome e ruolo: HalfHeader — componente puramente presentazionale per separatori di tempo.
// Quando viene usata: come header di ogni sezione della lista eventi.
// Note tecniche: nessuna logica, solo stile.
export function HalfHeader({ label }: { label: string }) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        text: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.md,
        },
        wrapper: {
          alignItems: 'center',
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
        },
      }) as const,
    [theme],
  );
  // Render JSX
  return (
    <View style={styles.wrapper}>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

// Esportazioni: HalfHeader è esportato come named export per l'uso nella SectionList degli eventi.
