// File: src/modules/match/upcoming/officials/components/PlayerStatsModal.tsx
// Descrizione: Modal con statistiche giocatore (rating/gol/assist/minuti).

import React, { useMemo } from 'react';
import { ActivityIndicator, Modal, Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

import { of } from '../i18n/register';

type Props = {
  open: boolean;
  loading: boolean;
  data: {
    rating?: number | null;
    goals?: number | null;
    assist?: number | null;
    minutes_played?: number | null;
  } | null;
  error: string | null;
  onClose: () => void;
};

export function PlayerStatsModal({ open, loading, data, error, onClose }: Props) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdropBase}>
        <View style={styles.card}>
          <Text style={styles.title}>{of('playerStats.title', 'Statistiche giocatore')}</Text>
          {loading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={theme.colors.accent} />
              <Text style={styles.subtitle}>
                {of('playerStats.loading', 'Caricamento statistiche...')}
              </Text>
            </View>
          ) : error ? (
            <Text style={styles.error}>{of('playerStats.error', 'Si è verificato un errore')}</Text>
          ) : data ? (
            <View>
              <Row
                label={of('playerStats.rating', 'Valutazione media')}
                value={data.rating ?? '-'}
              />
              <Row label={of('playerStats.goals', 'Gol totali')} value={data.goals ?? '-'} />
              <Row label={of('playerStats.assists', 'Assist totali')} value={data.assist ?? '-'} />
              <Row
                label={of('playerStats.minutes', 'Minuti medi')}
                value={data.minutes_played ?? '-'}
              />
            </View>
          ) : (
            <Text style={styles.subtitle}>
              {of('playerStats.empty', 'Nessun dato disponibile')}
            </Text>
          )}
          <Button
            mode="contained"
            onPress={onClose}
            style={styles.closeBtn}
            contentStyle={styles.closeContent}
            labelStyle={styles.closeText}
            buttonColor={theme.colors.accent}
            textColor={theme.colors.black}
          >
            {of('playerStats.close', 'Chiudi')}
          </Button>
        </View>
      </View>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{String(value)}</Text>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) => {
  return {
    backdropBase: { alignItems: 'center', flex: 1, justifyContent: 'center' },
    card: {
      backgroundColor:
        theme.colors.surface ?? theme.colors.surfaceElevated ?? theme.colors.transparent,
      borderRadius: theme.borderRadii.lg,
      padding: theme.spacing.lg,
      width: '90%',
    },
    centered: { alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.lg },
    closeBtn: {
      alignSelf: 'flex-end',
      borderRadius: theme.borderRadii.md,
      marginTop: theme.spacing.lg,
    },
    closeContent: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    closeText: { color: theme.colors.black, fontFamily: theme.fonts.bold },
    error: { color: theme.colors.danger },
    label: {
      color: theme.colors.textSecondary,
      flex: 1,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.sm,
    },
    row: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: theme.spacing.xs,
    },
    subtitle: { color: theme.colors.textSecondary, marginTop: theme.spacing.sm },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      marginBottom: theme.spacing.sm,
    },
    value: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
  } as const;
};
