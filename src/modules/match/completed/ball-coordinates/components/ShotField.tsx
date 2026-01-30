// File: src/modules/match/completed/ball-coordinates/components/ShotField.tsx
// Descrizione: Campo stilizzato (metà campo) con marker dei tiri posizionati secondo le coordinate.
// Responsabilità: Renderizzare i marker dei tiri e gestire la selezione (tap) di un marker.
// Utilizzo: Componente presentazionale usato da MatchBallCoordinatesTabScreen.

// Import librerie di base
import React, { memo, useEffect, useMemo, useRef, type Component } from 'react';
import { AccessibilityInfo, findNodeHandle, View, processColor } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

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
type MarkerHandle = Component<unknown, unknown> | number | null;

const clampAlpha = (value: number) => Math.min(Math.max(value, 0), 1);

function applyAlpha(color: string, alpha: number): string {
  const processed = processColor(color);
  if (processed === null || processed === undefined) return color;
  if (typeof processed !== 'number') return color;
  const argb = processed >>> 0;
  const a = (argb >> 24) & 255;
  const r = (argb >> 16) & 255;
  const g = (argb >> 8) & 255;
  const b = argb & 255;
  const baseAlpha = a ? a / 255 : 1;
  const finalAlpha = clampAlpha(baseAlpha * clampAlpha(alpha));
  return `rgba(${r}, ${g}, ${b}, ${Number(finalAlpha.toFixed(3))})`;
}

function ShotFieldComponent({
  width,
  height,
  shots,
  selectedIndex,
  onSelect,
  onMarkerRefChange,
}: Props) {
  const theme = useAppTheme();
  const markerRefs = useRef<Record<number, MarkerHandle>>({});

  // Informa il parent (screen) di quale nodo corrisponde al marker selezionato
  useEffect(() => {
    if (!onMarkerRefChange) return;
    const node = markerRefs.current[selectedIndex] ?? null;
    onMarkerRefChange(selectedIndex, node);
  }, [onMarkerRefChange, selectedIndex]);

  const markerSize = Math.max(14, Math.round(theme.spacing.md));
  const padding = theme.spacing.lg;
  const styles = useMemo(
    () =>
      ({
        container: {
          backgroundColor: theme.colors.transparent,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          overflow: 'hidden',
          position: 'relative',
        },
        content: { flex: 1, position: 'relative' },
        goalArea: {
          alignSelf: 'center',
          borderBottomWidth: 1,
          borderColor: theme.colors.borderStrong,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          height: '10%',
          position: 'absolute',
          top: 0,
          width: '40%',
        },
        markings: {
          alignItems: 'center',
          bottom: 0,
          justifyContent: 'center',
          left: 0,
          opacity: 0.7,
          position: 'absolute',
          right: 0,
          top: 0,
        },
        marker: {
          height: markerSize,
          position: 'absolute',
          width: markerSize,
          zIndex: 1,
        },
        markerContent: {
          alignItems: 'center',
          borderRadius: theme.radius.pill,
          height: markerSize,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.xs,
          width: markerSize,
        },
        markerHalo: {
          backgroundColor: applyAlpha(theme.colors.success, 0.2),
          borderRadius: theme.radius.pill,
          bottom: -10,
          left: -10,
          position: 'absolute',
          right: -10,
          top: -10,
        },
        markerRing: {
          borderColor: theme.colors.success,
          borderRadius: theme.radius.pill,
          borderWidth: 2,
          bottom: -4,
          left: -4,
          opacity: 0.9,
          position: 'absolute',
          right: -4,
          top: -4,
        },
        markerSelected: {
          shadowColor: theme.colors.borderStrong,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.45,
          shadowRadius: 6,
          transform: [{ scale: 1.15 }],
          zIndex: 2,
        },
        penalty: {
          alignSelf: 'center',
          borderBottomWidth: 1,
          borderColor: theme.colors.borderStrong,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          height: '22%',
          position: 'absolute',
          top: 0,
          width: '70%',
        },
      }) as const,
    [markerSize, theme],
  );

  return (
    <View style={[styles.container, { width, height }]}>
      <View pointerEvents="none" style={styles.markings}>
        <View style={styles.penalty} />
        <View style={styles.goalArea} />
      </View>
      <View style={styles.content}>
        {shots.map((shot, idx) => {
          const { x, y } = convertCoordinates({
            x: shot.playercoordinates_x ?? null,
            y: shot.playercoordinates_y ?? null,
            width,
            height,
            padding,
          });
          const selected = idx === selectedIndex;
          const backgroundColor = getShotColor(shot.shottype, theme);
          const outcomeLabel = translateShotOutcome(shot.shottype);
          const playerName = shot.player?.display_name;
          const minute = shot.time ?? '—';
          const baseLabel = bc('a11y.marker', 'Tiro al minuto {m}, esito {o}')
            .replace('{m}', String(minute))
            .replace('{o}', outcomeLabel);
          const a11yLabel = playerName ? `${baseLabel}, giocatore ${playerName}` : baseLabel;
          return (
            <TouchableRipple
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={a11yLabel}
              key={String(shot.id)}
              ref={(el: unknown) => {
                markerRefs.current[idx] = (el as MarkerHandle) ?? null;
                if (idx === selectedIndex && onMarkerRefChange) {
                  onMarkerRefChange(idx, el ?? null);
                }
              }}
              onPress={() => {
                onSelect(idx);
                // Sposta il focus del lettore schermo sul marker selezionato
                setTimeout(() => {
                  const node = markerRefs.current[idx] ?? null;
                  const handle = findNodeHandle?.(node);
                  if (handle !== null && handle !== undefined)
                    AccessibilityInfo?.setAccessibilityFocus?.(handle);
                }, 0);
              }}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={[
                styles.marker,
                selected && styles.markerSelected,
                { left: x - markerSize / 2, top: y - markerSize / 2 },
              ]}
            >
              <View style={[styles.markerContent, { backgroundColor }]}>
                {selected ? <View pointerEvents="none" style={styles.markerHalo} /> : null}
                {selected ? <View pointerEvents="none" style={styles.markerRing} /> : null}
              </View>
            </TouchableRipple>
          );
        })}
      </View>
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
