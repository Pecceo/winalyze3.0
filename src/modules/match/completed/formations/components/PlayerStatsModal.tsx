// File: src/modules/match/completed/formations/components/PlayerStatsModal.tsx
// Descrizione: Modal semplice per mostrare statistiche giocatore nella partita
// Responsabilità: Presentazione; nessuna logica di fetch

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { t } from '@/core/i18n';

// Import stili o tema
import { tokens } from '../constants/ui';
import { mf } from '../i18n/register';

type StatRecord = Record<string, number | string | null | undefined>;

const statLabels: Record<string, string> = {
  minutes_played: t('player.statistics.fields.minutes_played', 'Minuti'),
  rating: t('player.statistics.fields.rating', 'Valutazione'),
  goals: t('player.statistics.fields.goals', 'Gol'),
  assist: t('player.statistics.fields.assist', 'Assist'),
  shots_total: t('player.statistics.fields.shots_total'),
  shots_on_target: t('player.statistics.fields.shots_on_target'),
  key_passes: t('player.statistics.fields.key_passes'),
  tackles: t('player.statistics.fields.tackles'),
  interceptions: t('player.statistics.fields.interceptions'),
  saves: t('player.statistics.fields.saves'),
  passes: t('player.statistics.fields.passes'),
  accurate_passes: t('player.statistics.fields.accurate_passes'),
  accurate_passes_percentage: t('player.statistics.fields.accurate_passes_percentage'),
};

export function PlayerStatsModal({
  visible,
  onClose,
  onOpenProfile,
  playerName,
  stats,
}: {
  visible: boolean;
  onClose: () => void;
  onOpenProfile: () => void;
  playerName?: string;
  stats?: StatRecord | null;
}) {
  if (!visible) return null;
  return (
    <TouchableRipple
      onPress={onClose}
      style={styles.backdrop}
      accessibilityRole="button"
      testID="player-stats-modal-backdrop"
    >
      {/* Stop propagation: tap sulla card NON chiude */}
      <TouchableRipple
        onPress={() => undefined}
        style={styles.card}
        accessible={false}
        testID="player-stats-modal-card"
      >
        <View>
          <Text style={styles.title}>{playerName ?? ''}</Text>
          <View>
            {stats
              ? Object.entries(stats).map(([k, v]) => (
                  <View key={k} style={styles.statRow}>
                    <Text style={styles.statKey}>{statLabels[k] ?? k}</Text>
                    <Text style={styles.statVal}>{String(v ?? '-')}</Text>
                  </View>
                ))
              : null}
          </View>
          <View style={styles.actions}>
            <Button
              mode="contained"
              onPress={onClose}
              style={styles.btnSecondary}
              contentStyle={styles.btnContent}
              labelStyle={styles.btnText}
              buttonColor={tokens.colors.muted}
            >
              {mf('modal.close', 'Chiudi')}
            </Button>
            <Button
              mode="contained"
              onPress={onOpenProfile}
              style={styles.btnPrimary}
              contentStyle={styles.btnContent}
              labelStyle={styles.btnText}
              buttonColor={tokens.colors.brand}
            >
              {mf('modal.openProfile', 'Apri profilo')}
            </Button>
          </View>
        </View>
      </TouchableRipple>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16 },
  backdrop: {
    alignItems: 'center',
    backgroundColor: tokens.colors.overlay,
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  btnPrimary: {
    borderRadius: tokens.radius.md,
  },
  btnSecondary: {
    borderRadius: tokens.radius.md,
    marginRight: tokens.spacing.sm,
  },
  btnContent: {
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  btnText: { color: tokens.colors.textPrimary, fontWeight: '700' },
  card: {
    backgroundColor: tokens.colors.bg,
    borderRadius: tokens.radius.lg,
    margin: 20,
    maxWidth: 350,
    padding: 20,
    width: '90%',
  },
  statKey: { color: tokens.colors.textSecondary },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  statVal: { color: tokens.colors.textPrimary },
  title: { color: tokens.colors.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: 12 },
});
