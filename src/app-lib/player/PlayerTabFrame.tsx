import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { usePlayerContext } from './PlayerContext';

const TINT_ALPHA = 1;
const TINT_HEIGHT = 200;

const normalizeHexColor = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) return undefined;
  if (normalized.length === 4) {
    const [, r, g, b] = normalized;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return normalized;
};

const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export function PlayerTabFrame({ children }: { children: React.ReactNode }) {
  const theme = useAppTheme();
  const player = usePlayerContext();
  const tintBase = useMemo(
    () => normalizeHexColor(player?.playerData?.team?.primaryColor),
    [player?.playerData?.team?.primaryColor],
  );
  const tintColor = tintBase ? withAlpha(tintBase, TINT_ALPHA) : null;
  const styles = useMemo(
    () => ({
      content: { flex: 1, zIndex: 1 },
      root: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        position: 'relative' as const,
      },
      tintOverlay: {
        height: TINT_HEIGHT,
        left: 0,
        position: 'absolute' as const,
        right: 0,
        top: 0,
      },
    }),
    [theme],
  );

  return (
    <View style={styles.root}>
      {tintColor ? (
        <LinearGradient
          colors={[tintColor, theme.colors.transparent]}
          end={{ x: 0.5, y: 1 }}
          pointerEvents="none"
          start={{ x: 0.5, y: 0 }}
          style={styles.tintOverlay}
        />
      ) : null}
      <View style={styles.content}>{children}</View>
    </View>
  );
}
