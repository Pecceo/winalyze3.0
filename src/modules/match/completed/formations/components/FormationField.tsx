// File: src/modules/match/completed/formations/components/FormationField.tsx
// Descrizione: Campo intero con linee, due metà, e loghi semi-trasparenti
// Responsabilità: Renderizzare lo sfondo del campo e ospitare i due PlayersGrid come overlay.
// Utilizzo: Usato da `MatchFormationsTabScreen`.

// Import librerie esterne
import { Image } from 'expo-image';
import React, { useMemo, useState } from 'react';
import * as RN from 'react-native';

// Import stili o tema
import { tokens } from '../constants/ui';

type LayoutEvent = { nativeEvent: { layout: { width: number } } };

export function FormationField({
  homeLogo,
  awayLogo,
  children,
}: {
  homeLogo?: string;
  awayLogo?: string;
  children?: React.ReactNode;
}) {
  // Responsive layout: misuriamo lo spazio disponibile e scaliamo di conseguenza.
  const BASE_WIDTH = 350;
  const BASE_HEIGHT = 880;

  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const availableWidth = Math.max(240, (containerWidth ?? BASE_WIDTH) - tokens.spacing.lg * 2);
  const scaledWidth = Math.min(BASE_WIDTH, availableWidth);
  const scale = scaledWidth / BASE_WIDTH;
  // In assenza di containerHeight, mettiamo solo un cap ragionevole.
  const scaledHeight = Math.min(BASE_HEIGHT * scale, 900 * scale);

  const borderWidth = 2 * scale;
  const lineTopHeight = 3 * scale;
  const lineStdHeight = 2 * scale;
  const logoSize = 32 * scale;
  const logoOffset = 16 * scale;
  const overlayPaddingH = 20 * scale;
  const overlayPaddingV = 10 * scale;

  const fieldStyle = useMemo(
    () => [
      styles.field,
      {
        width: scaledWidth,
        height: scaledHeight,
        borderRadius: tokens.radius.md * scale,
        borderWidth,
      },
    ],
    [scaledWidth, scaledHeight, scale, borderWidth],
  );

  return (
    <RN.View
      onLayout={(e: LayoutEvent) => {
        const w = e.nativeEvent.layout.width;
        if (Number.isFinite(w) && w > 0) setContainerWidth(w);
      }}
      style={fieldStyle}
    >
      {/* Lines */}
      <RN.View style={[styles.topLine, { height: lineTopHeight }]} />
      <RN.View
        style={[styles.midLine, { height: lineStdHeight, marginTop: -lineStdHeight / 2 }]}
      />
      <RN.View style={[styles.bottomLine, { height: lineTopHeight }]} />
      <RN.View
        style={[
          styles.centerCircle,
          {
            borderWidth,
            borderRadius: 40 * scale,
            height: 80 * scale,
            width: 80 * scale,
            marginLeft: -(80 * scale) / 2,
            marginTop: -(80 * scale) / 2,
          },
        ]}
      />
      {/* Boxes */}
      <RN.View
        style={[
          styles.topLargeBox,
          { borderBottomWidth: borderWidth, borderLeftWidth: borderWidth, borderRightWidth: borderWidth, height: 80 * scale },
        ]}
      />
      <RN.View
        style={[
          styles.topSmallBox,
          { borderBottomWidth: borderWidth, borderLeftWidth: borderWidth, borderRightWidth: borderWidth, height: 40 * scale },
        ]}
      />
      <RN.View style={[styles.topGoal, { height: borderWidth * 2, top: -borderWidth }]} />
      <RN.View
        style={[
          styles.bottomLargeBox,
          { borderTopWidth: borderWidth, borderLeftWidth: borderWidth, borderRightWidth: borderWidth, height: 80 * scale },
        ]}
      />
      <RN.View
        style={[
          styles.bottomSmallBox,
          { borderTopWidth: borderWidth, borderLeftWidth: borderWidth, borderRightWidth: borderWidth, height: 40 * scale },
        ]}
  />
  <RN.View style={[styles.bottomGoal, { height: borderWidth * 2, bottom: -borderWidth }]} />
      {/* Logos */}
      {homeLogo ? (
        <Image
          source={{ uri: homeLogo }}
          style={[styles.homeLogo, { height: logoSize, width: logoSize, right: logoOffset, top: logoOffset }]}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
      ) : null}
      {awayLogo ? (
        <Image
          source={{ uri: awayLogo }}
          style={[styles.awayLogo, { height: logoSize, width: logoSize, left: logoOffset, bottom: logoOffset }]}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
      ) : null}
      {/* Content overlay */}
      <RN.View
        style={[
          styles.overlay,
          { paddingHorizontal: overlayPaddingH, paddingVertical: overlayPaddingV },
        ]}
      >
        {children}
      </RN.View>
    </RN.View>
  );
}

const styles = RN.StyleSheet.create({
  awayLogo: { bottom: 16, height: 32, left: 16, opacity: 0.3, position: 'absolute', width: 32 },
  bottomGoal: {
    backgroundColor: tokens.colors.fieldLine,
    bottom: -2,
    height: 4,
    left: '42%',
    position: 'absolute',
    width: '16%',
  },
  bottomLargeBox: {
    borderColor: tokens.colors.fieldLine,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderTopWidth: 2,
    bottom: 0,
    height: 80,
    left: '15%',
    position: 'absolute',
    width: '70%',
  },
  bottomLine: {
    backgroundColor: tokens.colors.fieldLine,
    bottom: 0,
    height: 3,
    left: 0,
    position: 'absolute',
    width: '100%',
  },
  bottomSmallBox: {
    borderColor: tokens.colors.fieldLine,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderTopWidth: 2,
    bottom: 0,
    height: 40,
    left: '30%',
    position: 'absolute',
    width: '40%',
  },
  centerCircle: {
    borderColor: tokens.colors.fieldLine,
    borderRadius: 40,
    borderWidth: 2,
    height: 80,
    left: '50%',
    marginLeft: -40,
    marginTop: -40,
    position: 'absolute',
    top: '50%',
    width: 80,
  },
  field: {
    alignSelf: 'center',
    backgroundColor: tokens.colors.field,
    borderColor: tokens.colors.fieldLine,
    borderRadius: tokens.radius.md,
    borderWidth: 2,
    marginBottom: tokens.spacing.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  homeLogo: { height: 32, opacity: 0.3, position: 'absolute', right: 16, top: 16, width: 32 },
  midLine: {
    backgroundColor: tokens.colors.fieldLine,
    height: 2,
    left: 0,
    marginTop: -1,
    position: 'absolute',
    top: '50%',
    width: '100%',
  },
  overlay: {
    bottom: 0,
    left: 0,
    paddingHorizontal: 20,
    paddingVertical: 10,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  topGoal: {
    backgroundColor: tokens.colors.fieldLine,
    height: 4,
    left: '42%',
    position: 'absolute',
    top: -2,
    width: '16%',
  },
  topLargeBox: {
    borderBottomWidth: 2,
    borderColor: tokens.colors.fieldLine,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    height: 80,
    left: '15%',
    position: 'absolute',
    top: 0,
    width: '70%',
  },
  topLine: {
    backgroundColor: tokens.colors.fieldLine,
    height: 3,
    left: 0,
    position: 'absolute',
    top: 0,
    width: '100%',
  },
  topSmallBox: {
    borderBottomWidth: 2,
    borderColor: tokens.colors.fieldLine,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    height: 40,
    left: '30%',
    position: 'absolute',
    top: 0,
    width: '40%',
  },
});
