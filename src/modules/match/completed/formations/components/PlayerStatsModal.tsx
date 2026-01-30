// File: src/modules/match/completed/formations/components/PlayerStatsModal.tsx
// Descrizione: Modal semplice per mostrare statistiche giocatore nella partita
// Responsabilità: Presentazione; nessuna logica di fetch

// Import librerie di base
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';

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
  playerImage,
}: {
  visible: boolean;
  onClose: () => void;
  onOpenProfile: () => void;
  playerName?: string;
  stats?: StatRecord | null;
  playerImage?: string | null;
}) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        actions: {
          flexDirection: 'row',
          justifyContent: 'center',
          marginTop: theme.spacing.sm,
        },
        backdrop: {
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.3)',
          bottom: 0,
          justifyContent: 'center',
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        },
        blur: {
          bottom: 0,
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        },
        btnPrimary: {
          borderRadius: theme.radius.md,
          borderWidth: 1,
          borderColor: theme.colors.success,
        },
        btnContent: {
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: theme.spacing.xs,
        },
        btnText: {
          color: theme.colors.success,
          fontFamily: theme.textVariants.label.fontFamily,
        },
        card: {
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          borderRadius: theme.radius.lg,
          margin: theme.spacing.sm,
          padding: theme.spacing.sm,
          width: '70%',
          height: '46%',
          maxWidth: 320,
        },
        closeButton: {
          alignItems: 'center',
          height: theme.spacing['4xl'],
          justifyContent: 'center',
          position: 'absolute',
          right: -theme.spacing['2xl'],
          top: -theme.spacing['2xl'],
          width: theme.spacing['4xl'],
        },
        closeText: {
          color: theme.colors.white,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: Math.max(theme.fontSizes.xl ?? theme.fontSizes.md * 2, theme.fontSizes.md * 2),
        },
        header: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'center',
          marginBottom: theme.spacing.xl,
          paddingRight: theme.spacing.lg,
        },
        headerImageWrap: {
          alignItems: 'center',
          backgroundColor: theme.colors.white,
          borderRadius: theme.radius.pill,
          height: theme.spacing['3xl'],
          justifyContent: 'center',
          marginRight: theme.spacing.sm,
          overflow: 'hidden',
          width: theme.spacing['3xl'],
        },
        headerImage: {
          borderRadius: theme.radius.pill,
          height: theme.spacing['3xl'],
          width: theme.spacing['3xl'],
        },
        statKey: { color: theme.colors.textMuted },
        statRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
        statVal: { color: theme.colors.textPrimary },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.md,
          marginBottom: theme.spacing.xs,
        },
      }) as const,
    [theme],
  );
  if (!visible) return null;

  const formatStatValue = (key: string, value: StatRecord[string]) => {
    if (key === 'accurate_passes_percentage') {
      const num = Number(value);
      if (Number.isFinite(num)) return `${num}%`;
    }
    return String(value ?? '-');
  };
  return (
    <Modal animationType="fade" transparent visible>
      <Pressable
        onPress={onClose}
        style={styles.backdrop}
        accessibilityRole="button"
        testID="player-stats-modal-backdrop"
      >
        <BlurView intensity={25} tint="dark" style={styles.blur} />
        {/* Stop propagation: tap sulla card NON chiude */}
        <Pressable style={styles.card} testID="player-stats-modal-card" onPress={() => undefined}>
          <View>
            <View style={styles.header}>
              {playerImage ? (
                <View style={styles.headerImageWrap}>
                  <Image source={{ uri: playerImage }} style={styles.headerImage} />
                </View>
              ) : null}
              <Text style={styles.title}>{playerName ?? ''}</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
            <View>
              {stats
                ? Object.entries(stats).map(([k, v]) => (
                    <View key={k} style={styles.statRow}>
                      <Text style={styles.statKey}>{statLabels[k] ?? k}</Text>
                      <Text style={styles.statVal}>{formatStatValue(k, v)}</Text>
                    </View>
                  ))
                : null}
            </View>
            <View style={styles.actions}>
              <Button
                mode="outlined"
                onPress={() => {
                  onClose();
                  onOpenProfile();
                }}
                style={styles.btnPrimary}
                contentStyle={styles.btnContent}
                labelStyle={styles.btnText}
                textColor={theme.colors.success}
              >
                {mf('modal.openProfile', 'Apri profilo')}
              </Button>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
