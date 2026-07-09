// File: src/modules/match/completed/ball-coordinates/components/ShotDetailsModal.tsx
// Descrizione: Modale dettaglio del tiro selezionato (esito, minuto, xG/xGOT, situazione, corpo, placement).
// Utilizzo: Aperta al tap su un pallino nella mappa/porta.

import React, { useMemo } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import { formatXg, mapShotDetails } from '../utils/shots';

type Props = {
  visible: boolean;
  shot: BallCoordinateShot | null | undefined;
  onClose: () => void;
  onAfterCloseFocus?: () => void;
};

export function ShotDetailsModal({ visible, shot, onClose, onAfterCloseFocus }: Props) {
  const theme = useAppTheme();
  const enriched = useMemo(() => mapShotDetails(shot ?? null, theme), [shot, theme]);
  const styles = useMemo(
    () =>
      ({
        backdrop: {
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.6)',
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.xl,
        },
        card: {
          backgroundColor: theme.colors.surfaceElevated,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          maxWidth: 360,
          padding: theme.spacing.lg,
          width: '100%',
        },
        close: { padding: theme.spacing.xs },
        closeText: {
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.lg,
        },
        dot: { borderRadius: 6, height: 12, width: 12 },
        header: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.md,
        },
        headerText: {
          color: theme.colors.textPrimary,
          flex: 1,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.lg,
        },
        player: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.md,
        },
        row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
        rowKey: { color: theme.colors.textMuted, fontSize: theme.fontSizes.sm },
        rowValue: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm },
        statCell: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: theme.borderRadii.sm,
          flex: 1,
          gap: 2,
          paddingVertical: theme.spacing.sm,
        },
        statLabel: {
          color: theme.colors.textMuted,
          fontSize: theme.fontSizes.xs,
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        },
        statRow: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.sm,
          marginTop: theme.spacing.xs,
        },
        statValue: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.lg,
        },
        team: {
          color: theme.colors.textSecondary,
          fontSize: theme.fontSizes.sm,
          marginBottom: theme.spacing.sm,
        },
      }) as const,
    [theme],
  );

  const handleClose = () => {
    onClose();
    if (onAfterCloseFocus) setTimeout(onAfterCloseFocus, 30);
  };

  if (!visible || !enriched) return null;

  const rows: Array<{ key: string; value: string | null }> = [
    { key: bc('modal.situation', 'Situazione'), value: enriched.labels.situation },
    { key: bc('modal.bodyPart', 'Parte del corpo'), value: enriched.labels.bodyPart },
    { key: bc('modal.placement', 'Placement'), value: enriched.labels.placement },
  ];

  return (
    <Modal animationType="fade" transparent visible onRequestClose={handleClose}>
      <Pressable
        accessibilityRole="button"
        onPress={handleClose}
        style={styles.backdrop}
        testID="backdrop"
      >
        <Pressable onPress={() => undefined} style={styles.card} testID="shot-details-card">
          <View style={styles.header}>
            <View style={[styles.dot, { backgroundColor: enriched.color }]} />
            <Text style={styles.headerText}>{enriched.labels.outcome}</Text>
            <Pressable
              accessibilityLabel={bc('modal.close', 'Chiudi')}
              onPress={handleClose}
              style={styles.close}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <Text numberOfLines={1} style={styles.player}>
            {enriched.player?.display_name ?? bc('unknown', 'Sconosciuto')}
          </Text>
          <Text numberOfLines={1} style={styles.team}>
            {enriched.team?.name ?? bc('unknown', 'Sconosciuto')} · {String(enriched.time ?? '—')}′
          </Text>

          <View style={styles.statRow}>
            <View style={styles.statCell}>
              <Text style={styles.statLabel}>xG</Text>
              <Text style={styles.statValue}>{formatXg(enriched.xg)}</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statLabel}>xGOT</Text>
              <Text style={styles.statValue}>{formatXg(enriched.xgot)}</Text>
            </View>
          </View>

          {rows
            .filter((row) => Boolean(row.value))
            .map((row) => (
              <View key={row.key} style={styles.row}>
                <Text style={styles.rowKey}>{row.key}</Text>
                <Text style={styles.rowValue}>{row.value}</Text>
              </View>
            ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
