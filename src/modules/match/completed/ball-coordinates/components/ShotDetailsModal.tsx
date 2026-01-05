// File: src/modules/match/completed/ball-coordinates/components/ShotDetailsModal.tsx
// Descrizione: Overlay stile modal con dettagli del tiro selezionato (esito, minuto, giocatore, squadra, ecc.).
// Responsabilità: Visualizzare informazioni arricchite del tiro e fornire azione di chiusura.
// Utilizzo: Componente presentazionale usato da MatchBallCoordinatesTabScreen.

// Import librerie di base
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
// Import stili o tema
import { colors, layout, radius, spacing, typography } from '../constants/ui';
// Import componenti/moduli interni
import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import { mapShotDetails } from '../utils/shots';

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
  if (!visible) return null;
  const enriched = mapShotDetails(shot ?? null);
  if (!enriched) return null;
  const { color, icon, labels } = enriched;

  // A11y: porta il focus sul titolo della modal all'apertura
  const titleRef = useRef<Text | null>(null);
  type RNLike = {
    findNodeHandle?: (node: unknown) => number | null;
    AccessibilityInfo?: { setAccessibilityFocus?: (reactTag: number) => void };
  };
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const RN: RNLike = (() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('react-native');
    } catch {
      return {};
    }
  })();

  useEffect(() => {
    const handle = RN.findNodeHandle?.(titleRef.current as unknown);
    if (handle !== null && handle !== undefined) {
      setTimeout(() => RN.AccessibilityInfo?.setAccessibilityFocus?.(handle), 0);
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

  return (
    <View
      testID="backdrop"
      style={styles.backdrop}
      // tap fuori dalla card: chiude la modal
      // Nota: usiamo any per l'evento per evitare dipendenze extra dai tipi RN.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onTouchEnd={(event: any) => {
        if (event?.target === event?.currentTarget) {
          handleClose();
        }
      }}
    >
  <View style={styles.card}>
        <Text
          ref={titleRef}
          allowFontScaling
          maxFontSizeMultiplier={2}
          style={[styles.outcome, { color }]}
        >
          {icon} {labels.outcome}
        </Text>
        <View style={styles.metaRow}>
          <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaLabel}>
            {bc('modal.player')}
          </Text>
          <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaValue}>
            {enriched.player?.display_name ?? bc('unknown', 'Sconosciuto')}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaLabel}>
            {bc('modal.team')}
          </Text>
          <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaValue}>
            {enriched.team?.name ?? bc('unknown', 'Sconosciuto')}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaLabel}>
            {bc('modal.minute')}
          </Text>
          <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaValue}>
            {String(enriched.time ?? '—')}′
          </Text>
        </View>
        {labels.situation ? (
          <View style={styles.metaRow}>
            <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaLabel}>
              {bc('modal.situation')}
            </Text>
            <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaValue}>
              {labels.situation}
            </Text>
          </View>
        ) : null}
        {labels.bodyPart ? (
          <View style={styles.metaRow}>
            <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaLabel}>
              {bc('modal.bodyPart')}
            </Text>
            <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.metaValue}>
              {labels.bodyPart}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: 'center',
    backgroundColor: colors.overlay,
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    padding: spacing.md,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    maxWidth: 420,
    minWidth: 260,
    padding: spacing.lg,
    width: layout.modalWidth,
  },
  metaLabel: {
    color: colors.subText,
    flexShrink: 0,
    fontSize: typography.caption,
    marginRight: spacing.xs,
    minWidth: 96,
  },
  metaRow: {
    alignItems: 'flex-start',
    columnGap: spacing.xs,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    rowGap: spacing.xs,
  },
  metaValue: {
    color: colors.text,
    flexBasis: '60%',
    flexShrink: 1,
    fontSize: typography.body,
    fontWeight: '600',
  },
  outcome: {
    color: colors.text,
    fontSize: typography.title,
    fontWeight: '800',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
