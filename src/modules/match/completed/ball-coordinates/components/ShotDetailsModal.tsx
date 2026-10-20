// File: src/modules/match/completed/ball-coordinates/components/ShotDetailsModal.tsx
// Descrizione: Modale dettaglio del tiro selezionato (esito, minuto, xG/xGOT, situazione, corpo, placement).
// Utilizzo: Aperta al tap su un pallino nella mappa/porta.

import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import { GOAL_BACKGROUND_ASPECT_RATIO } from '../utils/field';
import { formatXg, mapShotDetails } from '../utils/shots';

import { GoalView } from './GoalView';

type Props = {
  visible: boolean;
  shot: BallCoordinateShot | null | undefined;
  onClose: () => void;
  onAfterCloseFocus?: () => void;
};

export function ShotDetailsModal({ visible, shot, onClose, onAfterCloseFocus }: Props) {
  const theme = useAppTheme();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const enriched = useMemo(() => mapShotDetails(shot ?? null, theme), [shot, theme]);
  const cardWidth = Math.min(windowWidth - theme.spacing.xxl * 2, 420);
  const cardMaxHeight = Math.min(windowHeight * 0.86, 660);
  const goalPreviewWidth = Math.max(220, cardWidth - theme.spacing.lg * 2 - 2);
  const goalPreviewHeight = Math.round(goalPreviewWidth / GOAL_BACKGROUND_ASPECT_RATIO);
  const styles = useMemo(
    () =>
      ({
        backdrop: {
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,12,0.65)',
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.xl,
        },
        card: {
          borderRadius: 20,
          elevation: 10,
          maxHeight: cardMaxHeight,
          maxWidth: 420,
          shadowColor: '#020815',
          shadowOffset: { height: 14, width: 0 },
          shadowOpacity: 0.45,
          shadowRadius: 28,
          width: cardWidth,
        },
        cardBorder: {
          borderRadius: 20,
          maxHeight: cardMaxHeight,
          padding: 1,
          width: '100%',
        },
        cardSurface: {
          borderColor: 'rgba(222,234,250,0.08)',
          borderWidth: StyleSheet.hairlineWidth,
          borderRadius: 19,
          maxHeight: cardMaxHeight - 2,
          overflow: 'hidden',
        },
        close: { padding: theme.spacing.xs },
        closeText: {
          color: '#A6AFBF',
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.lg,
        },
        content: {
          flexGrow: 1,
          padding: theme.spacing.lg,
        },
        dot: { borderRadius: 4, height: 8, width: 8 },
        header: {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.sm,
        },
        identity: {
          flex: 1,
          gap: theme.spacing.xs,
        },
        goalPreview: { marginTop: theme.spacing.lg },
        metaRow: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
        },
        outcomeBadge: {
          alignItems: 'center',
          backgroundColor: 'rgba(5,11,21,0.48)',
          borderColor: 'rgba(169,190,220,0.16)',
          borderRadius: 12,
          borderWidth: 1,
          flexDirection: 'row',
          flexShrink: 0,
          gap: theme.spacing.xs,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 4,
        },
        outcomeText: {
          color: '#F5F7FC',
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xs,
        },
        player: {
          color: '#F5F7FC',
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.lg,
        },
        row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
        rowKey: { color: '#A6AFBF', flex: 1, fontSize: theme.fontSizes.sm },
        rowValue: {
          color: '#F5F7FC',
          flex: 1,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.sm,
          textAlign: 'right',
        },
        scroll: { flexShrink: 1 },
        statCell: {
          alignItems: 'center',
          backgroundColor: '#0B1220',
          borderColor: 'rgba(135,165,205,0.14)',
          borderRadius: 14,
          borderWidth: 1,
          flex: 1,
          gap: theme.spacing.xs,
          paddingVertical: theme.spacing.md,
        },
        statLabel: {
          color: '#A6AFBF',
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.xs,
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        },
        statRow: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.md,
          marginTop: theme.spacing.sm,
        },
        statValue: {
          color: '#F5F7FC',
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.lg,
        },
        team: {
          color: '#A6AFBF',
          flex: 1,
          fontSize: theme.fontSizes.sm,
        },
      }) as const,
    [cardMaxHeight, cardWidth, theme],
  );

  const handleClose = () => {
    onClose();
    if (onAfterCloseFocus) setTimeout(onAfterCloseFocus, 30);
  };

  if (!visible || !enriched) return null;

  const unavailable = bc('unknown', 'Dato non disponibile');
  const rows: Array<{ key: string; value: string }> = [
    { key: bc('modal.situation', 'Situazione'), value: enriched.labels.situation },
    { key: bc('modal.bodyPart', 'Parte del corpo'), value: enriched.labels.bodyPart },
    { key: bc('modal.placement', 'Placement'), value: enriched.labels.placement },
  ].map((row) => ({ ...row, value: row.value ?? unavailable }));

  return (
    <Modal
      animationType="fade"
      statusBarTranslucent
      transparent
      visible
      onRequestClose={handleClose}
    >
      <Pressable
        accessibilityRole="button"
        onPress={handleClose}
        style={styles.backdrop}
        testID="backdrop"
      >
        <Pressable
          accessibilityViewIsModal
          onPress={() => undefined}
          style={styles.card}
          testID="shot-details-card"
        >
          <LinearGradient
            colors={[
              'rgba(184,204,232,0.62)',
              'rgba(125,158,203,0.34)',
              'rgba(74,119,184,0.55)',
              'rgba(122,151,190,0.16)',
            ]}
            end={{ x: 0.92, y: 1 }}
            locations={[0, 0.3, 0.67, 1]}
            start={{ x: 0.08, y: 0 }}
            style={styles.cardBorder}
            testID="shot-details-border"
          >
            <LinearGradient
              colors={[
                'rgba(18,26,42,0.985)',
                'rgba(16,24,39,0.990)',
                'rgba(13,21,35,0.992)',
                'rgba(9,17,30,0.994)',
              ]}
              end={{ x: 0.85, y: 1 }}
              locations={[0, 0.32, 0.7, 1]}
              start={{ x: 0, y: 0 }}
              style={styles.cardSurface}
              testID="shot-details-surface"
            >
              <LinearGradient
                colors={['rgba(96,128,176,0.09)', 'rgba(41,54,75,0.025)', 'rgba(8,15,27,0)']}
                end={{ x: 0.55, y: 0.75 }}
                pointerEvents="none"
                start={{ x: 1, y: 0.18 }}
                style={StyleSheet.absoluteFill}
                testID="shot-details-sheen"
              />
              <LinearGradient
                colors={[
                  'rgba(12,20,33,0)',
                  'rgba(154,179,214,0.025)',
                  'rgba(12,20,33,0)',
                  'rgba(122,153,194,0.018)',
                  'rgba(12,20,33,0)',
                  'rgba(164,188,220,0.028)',
                  'rgba(12,20,33,0)',
                ]}
                end={{ x: 1, y: 0.34 }}
                locations={[0, 0.1, 0.25, 0.43, 0.6, 0.8, 1]}
                pointerEvents="none"
                start={{ x: 0, y: 0.58 }}
                style={StyleSheet.absoluteFill}
                testID="shot-details-satin"
              />
              <LinearGradient
                colors={['rgba(238,245,255,0.045)', 'rgba(155,184,222,0.012)', 'rgba(13,21,35,0)']}
                end={{ x: 0.32, y: 0.28 }}
                pointerEvents="none"
                start={{ x: 0.04, y: 0 }}
                style={StyleSheet.absoluteFill}
                testID="shot-details-glint"
              />

              <ScrollView
                bounces={false}
                contentContainerStyle={styles.content}
                style={styles.scroll}
              >
                <View style={styles.header} testID="shot-details-header">
                  <View style={styles.identity}>
                    <Text numberOfLines={1} style={styles.player} testID="shot-details-player">
                      {enriched.player?.display_name ?? bc('unknown', 'Sconosciuto')}
                    </Text>
                    <View style={styles.metaRow}>
                      <Text numberOfLines={2} style={styles.team}>
                        {enriched.team?.name ?? bc('unknown', 'Sconosciuto')} ·{' '}
                        {String(enriched.time ?? '—')}′
                      </Text>
                      <View style={styles.outcomeBadge} testID="shot-details-outcome-badge">
                        <View style={[styles.dot, { backgroundColor: enriched.color }]} />
                        <Text style={styles.outcomeText}>{enriched.labels.outcome}</Text>
                      </View>
                    </View>
                  </View>
                  <Pressable
                    accessibilityLabel={bc('modal.close', 'Chiudi')}
                    accessibilityRole="button"
                    onPress={handleClose}
                    style={styles.close}
                  >
                    <Text style={styles.closeText}>×</Text>
                  </Pressable>
                </View>

                <View style={styles.statRow}>
                  <View style={styles.statCell} testID="shot-details-stat-cell">
                    <Text style={styles.statLabel}>xG</Text>
                    <Text style={styles.statValue}>{formatXg(enriched.xg)}</Text>
                  </View>
                  <View style={styles.statCell} testID="shot-details-stat-cell">
                    <Text style={styles.statLabel}>xGOT</Text>
                    <Text style={styles.statValue}>{formatXg(enriched.xgot)}</Text>
                  </View>
                </View>

                {rows.map((row) => (
                  <View key={row.key} style={styles.row}>
                    <Text style={styles.rowKey}>{row.key}</Text>
                    <Text style={styles.rowValue}>{row.value}</Text>
                  </View>
                ))}

                <View style={styles.goalPreview} testID="shot-details-goal-preview">
                  <GoalView
                    width={goalPreviewWidth}
                    height={goalPreviewHeight}
                    shots={[enriched]}
                    onSelect={() => undefined}
                    resetKey={`modal:${String(enriched.id)}`}
                    detailsVisible={visible}
                    testID="shot-details-goal"
                  />
                </View>
              </ScrollView>
            </LinearGradient>
          </LinearGradient>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
