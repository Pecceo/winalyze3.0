// File: src/modules/match/completed/ball-coordinates/components/ShotDetailsModal.tsx
// Descrizione: Overlay stile modal con dettagli del tiro selezionato (esito, minuto, giocatore, squadra, ecc.).
// Responsabilità: Visualizzare informazioni arricchite del tiro e fornire azione di chiusura.
// Utilizzo: Componente presentazionale usato da MatchBallCoordinatesTabScreen.

// Import librerie di base
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import React, { useEffect, useMemo, useRef } from 'react';
import { AccessibilityInfo, findNodeHandle, Modal, Pressable, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Import componenti/moduli interni
import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import { mapShotDetails } from '../utils/shots';

/* eslint-disable @typescript-eslint/no-require-imports */
const GOAL_ICON = require('@/assets/images/goal.png');
/* eslint-enable @typescript-eslint/no-require-imports */

type Props = {
  visible: boolean;
  shot: BallCoordinateShot | null | undefined;
  onClose: () => void;
  onAfterCloseFocus?: () => void;
};

// Nome e ruolo: ShotDetailsModal — pannello overlay per i dettagli di un tiro.
// Quando viene usata: dopo selezione di un marker nel campo.
// Note tecniche: no RN Modal per evitare stubs in typecheck; overlay View full-screen.
export function ShotDetailsModal({ visible, shot, onClose, onAfterCloseFocus }: Props) {
  const theme = useAppTheme();
  const overlayColor = useMemo(() => `${theme.colors.black}4D`, [theme.colors.black]);

  // A11y: porta il focus sul titolo della modal all'apertura
  const titleRef = useRef<Text | null>(null);

  useEffect(() => {
    const handle = findNodeHandle?.(titleRef.current);
    if (handle !== null && handle !== undefined) {
      setTimeout(() => AccessibilityInfo?.setAccessibilityFocus?.(handle), 0);
    }
  }, []);

  const handleClose = () => {
    onClose();
    if (onAfterCloseFocus) {
      // Usiamo un piccolo delay per dare tempo allo screen di aggiornare lo stato
      setTimeout(() => {
        onAfterCloseFocus();
      }, 30);
    }
  };

  if (!visible) return null;

  const enriched = useMemo(() => mapShotDetails(shot ?? null, theme), [shot, theme]);
  if (!enriched) return null;
  const { color, icon, labels } = enriched;
  const safeNumber = (value: number | null | undefined) =>
    typeof value === 'number' && Number.isFinite(value) ? value : null;
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
  const goalX = safeNumber(enriched.goalmouthcoordinates_x);
  const goalY = safeNumber(enriched.goalmouthcoordinates_y);
  const goalZ = safeNumber(enriched.goalmouthcoordinates_z);
  const hasGoalCoords = goalX !== null && goalY !== null;
  const normalizedX = goalX !== null ? clamp(goalX, 0, 100) : null;
  const normalizedY = goalY !== null ? clamp(goalY, 0, 100) : null;
  const normalizedZ = goalZ !== null ? clamp(goalZ, 0, 100) : null;
  const dotSize = normalizedZ !== null ? Math.round(8 + (normalizedZ / 100) * 6) : 10;
  const styles = useMemo(
    () =>
      ({
        backdrop: {
          alignItems: 'center',
          backgroundColor: overlayColor,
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
        card: {
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          borderRadius: theme.radius.lg,
          height: '46%',
          margin: theme.spacing.sm,
          maxWidth: 320,
          padding: theme.spacing.sm,
          width: '70%',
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
        headerText: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.lg,
          fontWeight: '800',
        },
        goalBall: {
          height: dotSize,
          position: 'absolute',
          width: dotSize,
        },
        goalFrame: {
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.radius.xs,
          borderWidth: 2,
          bottom: '10%',
          left: '10%',
          position: 'absolute',
          right: '10%',
          top: '10%',
        },
        goalSection: {
          alignItems: 'center',
          marginBottom: theme.spacing.md,
        },
        goalTitle: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: Math.max(theme.fontSizes.xs, 11),
          marginBottom: theme.spacing.xs,
        },
        goalView: {
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.radius.sm,
          borderWidth: 1,
          overflow: 'hidden',
          position: 'relative',
          width: '100%',
          aspectRatio: 3 / 2,
        },
        row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
        rowKey: { color: theme.colors.textMuted },
        rowValue: { color: theme.colors.textPrimary },
      }) as const,
    [color, dotSize, overlayColor, theme],
  );

  return (
    <Modal animationType="fade" transparent visible>
      <Pressable
        accessibilityRole="button"
        onPress={handleClose}
        style={styles.backdrop}
        testID="backdrop"
      >
        <BlurView intensity={25} tint="dark" style={styles.blur} />
        <Pressable style={styles.card} onPress={() => undefined} testID="shot-details-card">
          <View>
            <View style={styles.header}>
              <Text
                ref={titleRef}
                allowFontScaling
                maxFontSizeMultiplier={2}
                style={[styles.headerText, { color }]}
              >
                {icon} {labels.outcome}
              </Text>
            </View>
            <View style={styles.goalSection}>
              <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.goalTitle}>
                {bc('modal.goalMouth', 'Porta')}
              </Text>
              <View style={styles.goalView}>
                <View style={styles.goalFrame}>
                  {hasGoalCoords && normalizedX !== null && normalizedY !== null ? (
                    <Image
                      source={GOAL_ICON}
                      style={[
                        styles.goalBall,
                        {
                          left: `${normalizedX}%`,
                          top: `${100 - normalizedY}%`,
                          transform: [{ translateX: -dotSize / 2 }, { translateY: -dotSize / 2 }],
                        },
                      ]}
                    />
                  ) : null}
                </View>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={bc('modal.close', 'Chiudi')}
              onPress={handleClose}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
            <View>
              <View style={styles.row}>
                <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowKey}>
                  {bc('modal.player')}
                </Text>
                <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowValue}>
                  {enriched.player?.display_name ?? bc('unknown', 'Sconosciuto')}
                </Text>
              </View>
              <View style={styles.row}>
                <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowKey}>
                  {bc('modal.team')}
                </Text>
                <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowValue}>
                  {enriched.team?.name ?? bc('unknown', 'Sconosciuto')}
                </Text>
              </View>
              <View style={styles.row}>
                <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowKey}>
                  {bc('modal.minute')}
                </Text>
                <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowValue}>
                  {String(enriched.time ?? '—')}′
                </Text>
              </View>
              {labels.situation ? (
                <View style={styles.row}>
                  <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowKey}>
                    {bc('modal.situation')}
                  </Text>
                  <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowValue}>
                    {labels.situation}
                  </Text>
                </View>
              ) : null}
              {labels.bodyPart ? (
                <View style={styles.row}>
                  <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowKey}>
                    {bc('modal.bodyPart')}
                  </Text>
                  <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.rowValue}>
                    {labels.bodyPart}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
