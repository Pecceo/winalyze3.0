// File: src/modules/match/upcoming/headtohead/components/RivalryContextCard.tsx
// Descrizione: Avviso contestuale per una coppia registrata come rivalita.
// Responsabilita: Rendere il fatto senza trasformarlo in una previsione automatica.
// Utilizzo: Prima dell'header H2H e nello stato senza precedenti.

import { Swords } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

import { mh } from '../i18n/register';
import type { H2HRivalryStatus } from '../types/domain';

export type RivalryContextCardProps = {
  rivalry: H2HRivalryStatus;
};

const ICON_SIZE = 36;

export function RivalryContextCard({ rivalry }: RivalryContextCardProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    body: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      lineHeight: Math.round(theme.fontSizes.xs * 1.5),
      marginTop: 2,
    },
    copy: { flex: 1 },
    icon: {
      alignItems: 'center',
      backgroundColor: withAlpha(theme.colors.warning, 0.14),
      borderRadius: theme.radius.pill,
      height: ICON_SIZE,
      justifyContent: 'center',
      width: ICON_SIZE,
    },
    root: {
      alignItems: 'flex-start',
      backgroundColor: theme.colors.transparent,
      borderColor: withAlpha(theme.colors.warning, 0.35),
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.md,
    },
    title: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
  });

  if (rivalry.status !== 'listed') return null;

  const title = mh('rivalry.title', 'Rivalità');
  const description = mh(
    'rivalry.description',
    'Queste squadre sono registrate come rivali: è un contesto potenzialmente più intenso. Falli e cartellini restano valutati sui dati reali della coppia.',
  );

  return (
    <View
      style={styles.root}
      testID="headtohead.rivalry"
      accessible
      accessibilityLabel={`${title}. ${description}`}
    >
      <View style={styles.icon} testID="headtohead.rivalry.icon">
        <Swords size={20} color={theme.colors.warning} accessibilityElementsHidden />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{description}</Text>
      </View>
    </View>
  );
}
