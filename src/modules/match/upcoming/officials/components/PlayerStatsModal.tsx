// File: src/modules/match/upcoming/officials/components/PlayerStatsModal.tsx
// Descrizione: Modal con statistiche giocatore (rating/gol/assist/minuti).
// Responsabilità: UI presentazionale collegata a hook usePlayerStatsModal.
// Utilizzo: Invocata da OfficialsTabScreen alla pressione di un giocatore (solo FT).

// Import librerie di base
import React from 'react';
import { Modal, View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';

// Import helper/utilità
// Import stili o tema
import { OFFICIALS_COLORS, OFFICIALS_DIMENSIONS, OFFICIALS_SPACING, OFFICIALS_TYPO } from '../constants/ui';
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

// Nome e ruolo: PlayerStatsModal — modal statistiche del singolo giocatore.
// Quando viene usata: dal tab Officials quando la gara è FT.
// Note tecniche: usa hook usePlayerStatsModal per stato e TanStack Query.
export function PlayerStatsModal({ open, loading, data, error, onClose }: Props) {
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdropBase}>
        <View style={styles.overlay} />
        <View style={styles.card}>
          <Text style={styles.title}>
            {of('playerStats.title', 'Statistiche giocatore')}
          </Text>
          {loading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={OFFICIALS_COLORS.accent} />
              <Text style={styles.subtitle}>
                {of('playerStats.loading', 'Caricamento statistiche...')}
              </Text>
            </View>
          ) : error ? (
            <Text style={styles.error}>
              {of('playerStats.error', 'Si è verificato un errore')}
            </Text>
          ) : data ? (
            <View>
              <Row
                label={of('playerStats.rating', 'Valutazione media')}
                value={data.rating ?? '-'}
              />
              <Row
                label={of('playerStats.goals', 'Gol totali')}
                value={data.goals ?? '-'}
              />
              <Row
                label={of('playerStats.assists', 'Assist totali')}
                value={data.assist ?? '-'}
              />
              <Row
                label={of('playerStats.minutes', 'Minuti medi')}
                value={data.minutes_played ?? '-'}
              />
            </View>
          ) : (
            <Text style={styles.subtitle}>{of('playerStats.empty', 'Nessun dato disponibile')}</Text>
          )}
          <Button
            mode="contained"
            onPress={onClose}
            style={styles.closeBtn}
            contentStyle={styles.closeContent}
            labelStyle={styles.closeText}
            buttonColor={OFFICIALS_COLORS.accent}
            textColor={OFFICIALS_COLORS.shadow}
          >
            {of('playerStats.close', 'Chiudi')}
          </Button>
        </View>
      </View>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{String(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdropBase: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  card: {
    backgroundColor: OFFICIALS_COLORS.background,
    borderRadius: OFFICIALS_DIMENSIONS.cardRadius,
    padding: OFFICIALS_SPACING.lg,
    width: OFFICIALS_DIMENSIONS.modalWidth,
  },
  centered: { alignItems: 'center', gap: OFFICIALS_SPACING.sm, paddingVertical: OFFICIALS_SPACING.lg },
  closeBtn: {
    alignSelf: 'flex-end',
    borderRadius: OFFICIALS_DIMENSIONS.buttonRadius,
    marginTop: OFFICIALS_SPACING.lg,
  },
  closeContent: {
    paddingHorizontal: OFFICIALS_SPACING.md,
    paddingVertical: OFFICIALS_SPACING.sm,
  },
  closeText: { color: OFFICIALS_COLORS.shadow, fontWeight: '700' },
  error: { color: OFFICIALS_COLORS.negative },
  label: { color: OFFICIALS_COLORS.neutral, flex: 1, fontSize: OFFICIALS_TYPO.label },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: OFFICIALS_COLORS.shadow,
    opacity: 0.5,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: OFFICIALS_SPACING.xs,
  },
  subtitle: { color: OFFICIALS_COLORS.neutral, marginTop: OFFICIALS_SPACING.sm },
  title: {
    color: OFFICIALS_COLORS.textPrimary,
    fontSize: OFFICIALS_TYPO.heading,
    fontWeight: '700',
    marginBottom: OFFICIALS_SPACING.sm,
  },
  value: { color: OFFICIALS_COLORS.textPrimary, fontSize: OFFICIALS_TYPO.value, fontWeight: '600' },
});
