// File: src/modules/match/completed/ball-coordinates/components/ShotField.tsx
// Descrizione: Campo stilizzato (metà campo) con marker dei tiri posizionati secondo le coordinate.
// Responsabilità: Renderizzare i marker dei tiri e gestire la selezione (tap) di un marker.
// Utilizzo: Componente presentazionale usato da MatchBallCoordinatesTabScreen.

// Import librerie di base
import React, { memo, useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import stili o tema
import { colors, field as fieldTokens, radius, spacing, typography } from '../constants/ui';
// Import componenti/moduli interni
import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import { convertCoordinates } from '../utils/field';
import { getShotColor, translateShotOutcome } from '../utils/shots';

type Props = {
  width: number;
  height: number;
  shots: BallCoordinateShot[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onMarkerRefChange?: (index: number, node: unknown | null) => void;
};

// Nome e ruolo: ShotField — visualizzazione del campo e dei tiri con stato di selezione.
// Quando viene usata: corpo principale del tab Ball Coordinates.
// Note tecniche: usa convertCoordinates per mappare coordinate logiche -> pixel, usa token per dimensioni.
function ShotFieldComponent({ width, height, shots, selectedIndex, onSelect, onMarkerRefChange }: Props) {
  // Supporto a11y runtime-safe per impostare il focus sul marker selezionato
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

  const markerRefs = useRef<Record<number, unknown>>({});

  // Informa il parent (screen) di quale nodo corrisponde al marker selezionato
  useEffect(() => {
    if (!onMarkerRefChange) return;
    const node = markerRefs.current[selectedIndex] ?? null;
    onMarkerRefChange(selectedIndex, node);
  }, [onMarkerRefChange, selectedIndex]);

  return (
    <View style={[styles.container, { width, height }]}>
      <View style={styles.halfField} />
      {shots.map((shot, idx) => {
        const { x, y } = convertCoordinates({
          x: shot.playercoordinates_x ?? null,
          y: shot.playercoordinates_y ?? null,
          width,
          height,
          padding: fieldTokens.padding,
        });
        const selected = idx === selectedIndex;
        const backgroundColor = getShotColor(shot.shottype);
        const outcomeLabel = translateShotOutcome(shot.shottype);
        const playerName = shot.player?.display_name;
        const minute = shot.time ?? '—';
        const baseLabel = bc('a11y.marker', 'Tiro al minuto {m}, esito {o}')
          .replace('{m}', String(minute))
          .replace('{o}', outcomeLabel);
        const a11yLabel = playerName
          ? `${baseLabel}, giocatore ${playerName}`
          : baseLabel;
        return (
          <TouchableRipple
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={a11yLabel}
            key={String(shot.id)}
            ref={(el: unknown) => {
              markerRefs.current[idx] = el as unknown;
              if (idx === selectedIndex && onMarkerRefChange) {
                onMarkerRefChange(idx, el ?? null);
              }
            }}
            onPress={() => {
              onSelect(idx);
              // Sposta il focus del lettore schermo sul marker selezionato
              setTimeout(() => {
                const node = markerRefs.current[idx];
                const handle = RN.findNodeHandle?.(node);
                if (handle !== null && handle !== undefined)
                  RN.AccessibilityInfo?.setAccessibilityFocus?.(handle);
              }, 0);
            }}
            style={[
              styles.marker,
              selected && styles.markerSelected,
              { left: x - 8, top: y - 8 },
            ]}
          >
            <View style={[styles.markerContent, { backgroundColor }]}>
              {selected ? (
                <Text allowFontScaling maxFontSizeMultiplier={1.2} style={styles.markerLabel}>
                  {`${String(shot.time ?? '')}′`}
                </Text>
              ) : null}
            </View>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

function propsEqual(prev: Props, next: Props) {
  if (prev.width !== next.width || prev.height !== next.height) return false;
  if (prev.selectedIndex !== next.selectedIndex) return false;
  if (prev.shots === next.shots) return true;
  if (prev.shots.length !== next.shots.length) return false;
  // Shallow compare ids and basic fields used for rendering
  for (let i = 0; i < prev.shots.length; i++) {
    const p = prev.shots[i]!;
    const n = next.shots[i]!;
    if (p.id !== n.id) return false;
    if (p.shottype !== n.shottype) return false;
    if (p.playercoordinates_x !== n.playercoordinates_x) return false;
    if (p.playercoordinates_y !== n.playercoordinates_y) return false;
    if (p.time !== n.time) return false;
  }
  return true;
}

export const ShotField = memo(ShotFieldComponent, propsEqual);

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  halfField: {
    borderColor: colors.border,
    borderTopWidth: fieldTokens.borderWidth,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  marker: {
    height: 16,
    position: 'absolute',
    width: 16,
  },
  markerContent: {
    alignItems: 'center',
    borderRadius: radius.pill,
    height: 16,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    width: 16,
  },
  markerLabel: {
    color: colors.indicator,
    fontSize: typography.micro,
    fontWeight: '700',
  },
  markerSelected: {
    borderColor: colors.indicator,
    borderWidth: 2,
    shadowColor: colors.border,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    transform: [{ scale: 1.1 }],
  },
});
