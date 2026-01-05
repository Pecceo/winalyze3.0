// File: src/modules/homepage/today/components/LoadingState.tsx
// Descrizione: Stato di caricamento generico per la tab Today.
// Responsabilità: Mostrare skeleton e messaggio durante il fetch.
// Utilizzo: Usato da TodayScreen quando q.loading è true.

// Import librerie di base
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

// Import helper/utilità
import { t } from '@/core/i18n';
import { Text as AppText, useAppTheme } from '@/core/theme';

export function LoadingState() {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      caption: TextStyle;
      card: ViewStyle;
      container: ViewStyle;
      leagueBar: ViewStyle;
      line: ViewStyle;
      lineShort: ViewStyle;
      logo: ViewStyle;
      section: ViewStyle;
      skeletonContainer: ViewStyle;
      textCol: ViewStyle;
    } = {
      caption: { color: theme.colors.textSecondary, marginTop: theme.spacing.md, textAlign: 'center' },
      card: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceElevated,
        borderRadius: theme.radius.sm,
        flexDirection: 'row',
        marginBottom: theme.spacing.sm,
        padding: theme.spacing.sm,
      },
      container: { flex: 1, justifyContent: 'center', paddingVertical: theme.spacing['3xl'] },
      leagueBar: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        height: 18,
        marginBottom: theme.spacing.sm,
      },
      line: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        height: 10,
        marginBottom: theme.spacing.xs,
      },
      lineShort: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        height: 10,
        marginBottom: theme.spacing.xs,
        width: '60%',
      },
      logo: {
        backgroundColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        height: theme.spacing['4xl'],
        marginRight: theme.spacing.md,
        width: theme.spacing['4xl'],
      },
      section: { marginBottom: theme.spacing.lg },
      skeletonContainer: { padding: theme.spacing.md },
      textCol: { flex: 1 },
    };

    return next;
  }, [theme]);

  const SkeletonList = ({ testID = 'matches-skeleton' }: { testID?: string }) => (
    <View
      style={styles.skeletonContainer}
      accessibilityLabel="Lista partite in caricamento"
      testID={testID}
    >
      {[0, 1, 2].map((section) => (
        <View key={`s-${section}`} style={styles.section}>
          <View style={styles.leagueBar} />
          {[0, 1, 2].map((row) => (
            <View key={`r-${section}-${row}`} style={styles.card}>
              <View style={styles.logo} />
              <View style={styles.textCol}>
                <View style={styles.line} />
                <View style={styles.lineShort} />
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <SkeletonList />
      <AppText variant="caption" style={styles.caption}>
        {t('common.loading')}
      </AppText>
    </View>
  );
}
