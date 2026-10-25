/**
 * APP-02 — A2 Round 5 renderer, integrated with the approved 30 palettes.
 * Visual source of truth: ../lib/a2VisualTokens.json (shared with HTML preview).
 * Existing palette values remain in ../lib/leagueCardPremiumPalette.ts; no DB writes.
 * Units: all ratios relative to square size; border and hairline are dp at device scale.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { memo, useMemo, useState } from 'react';
import { PixelRatio, Pressable, StyleSheet, Text, View } from 'react-native';
import A2Svg, { Rect, Polygon, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';

import { Image } from '@/shared/components/SafeImage';
import { leagueEntryHref } from '@/shared/navigation/detailRoutes';
import { isHttpUrl } from '@/src/shared/utils/url';

import tokens from '../lib/a2VisualTokens.json';
import {
  resolvePremiumLeaguePalette,
  type LeagueCardPalette,
} from '../lib/leagueCardPremiumPalette';
import { LEAGUE_LOGO_CACHE_POLICY } from '../lib/leagueLogo';

const INK = {
  white: '#FFFFFF',
  titleShadow: 'rgba(0,0,12,.67)',
};

export type LeagueCardA2Props = {
  id: string;
  name?: string;
  country?: string;
  logoUrl?: string;
  color?: string;
  size: number;
  testID?: string;
  gradientStartColor?: string | null;
  gradientEndColor?: string | null;
  logoBackplateColor?: string | null;
};

type LeagueGeometry = {
  glowColor: string;
  rimColorMeasured: string;
  scrimY: number;
  logoScale: number;
  logoTopNudge: number;
  logoXOffsetRatio: number;
  gradientEndRatio: number;
  gradientMidBlend: number;
  borderWhiteBlend: number;
  gradientEndX: number;
  gradientEndY: number;
  scrimStops: number[];
  scrimRightBias: number;
  facetLight: number;
  facetDark: number;
  topRidge: number[];
  rightKnee: number[];
  leftKnee: number[];
  leftBandTop: number;
  leftBandBottom: number;
  titleScaleX: number;
  titleScaleY: number;
  titleXOffsetAt300: number;
  titleYOffsetAt300: number;
  countryScaleX: number;
  countryScaleY: number;
  countryXOffsetAt300: number;
  countryYOffsetAt300: number;
};
const GEOMETRIES: Readonly<Record<string, LeagueGeometry>> = tokens.leagues;

const hexColor = (value: string): [number, number, number] =>
  [1, 3, 5].map((offset) => parseInt(value.slice(offset, offset + 2), 16)) as [
    number,
    number,
    number,
  ];
const toHex = (rgb: number[]) =>
  `#${rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`.toUpperCase();
const blend = (a: string, b: string, t: number): string => {
  const aa = hexColor(a);
  const bb = hexColor(b);
  return toHex(aa.map((v, i) => v * (1 - t) + bb[i] * t));
};
const fallbackGlow = (palette: LeagueCardPalette) => {
  // Strongly saturated RGB from existing palette, not the previous greyish start/end blend.
  const source = hexColor(palette.gradientStartColor);
  const hi = Math.max(...source),
    lo = Math.min(...source);
  if (hi - lo < 8) return '#298DDE';
  return toHex(source.map((c) => 45 + (210 * (c - lo)) / (hi - lo)));
};
export function getA2BorderWidth(size: number) {
  return Math.max(
    tokens.border.minWidthDp,
    (size * tokens.border.widthPxAt300) / tokens.border.referenceSizePx,
  );
}

/**
 * A bounded glow made of rounded contour rings. Unlike a large radial-ellipse fill,
 * the halo cannot make an unbounded rectangular or grey background.
 * IMPORTANT: FlatList ancestors must not clip it (removeClippedSubviews=false).
 * The 0.42 multiplier is a HEURISTIC overlap compensation, not an alpha
 * measured in the generated raster. 22 rounded strokes have width 1.45x their
 * centerline spacing, so near the rim roughly two or more translucent rings
 * composite together. Compensating each stroke prevents excessive darkness.
 * Tested in the Chromium proxy only; iOS/Android compositor must be verified.
 */
const RoundedGlow = memo(function RoundedGlow({
  size,
  radius,
  color,
}: {
  size: number;
  radius: number;
  color: string;
}) {
  const count = tokens.glow.count;
  const extent = size * tokens.glow.outsetRatio;
  const pad = extent + 2;
  const spacing = extent / count;
  const stroke = Math.max(0.8, spacing * 1.45);
  const styles = StyleSheet.create({ contour: { left: -pad, position: 'absolute', top: -pad } });
  return (
    <A2Svg
      pointerEvents="none"
      accessible={false}
      width={size + 2 * pad}
      height={size + 2 * pad}
      style={styles.contour}
    >
      {Array.from({ length: count }, (_, k) => {
        const offset = (k + 0.45) * spacing;
        // Use alpha profile with strongest intensity at edge and decay to zero by 14%.
        const alpha =
          tokens.glow.opacityAtRim *
          Math.pow(1 - (k + 0.45) / count, tokens.glow.decayPower) *
          tokens.glow.overlapCompensation;
        return (
          <Rect
            key={k}
            x={pad - offset}
            y={pad - offset}
            width={size + 2 * offset}
            height={size + 2 * offset}
            rx={radius + offset * 0.83}
            ry={radius + offset * 0.83}
            stroke={color}
            strokeWidth={stroke}
            strokeOpacity={alpha}
            fill="none"
          />
        );
      })}
    </A2Svg>
  );
});

const AngularPlanes = memo(function AngularPlanes({
  id,
  size,
  geom,
}: {
  id: string;
  size: number;
  geom: LeagueGeometry;
}) {
  const [tx, , ux, uy] = geom.topRidge;
  const [kx, ky] = geom.rightKnee;
  const [lx, ly] = geom.leftKnee;
  const sheenId = `a2-measured-sheen-${id}`;
  return (
    <A2Svg
      pointerEvents="none"
      accessible={false}
      width={size}
      height={size}
      style={StyleSheet.absoluteFill}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <Defs>
        <SvgGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.05} />
          <Stop offset={0.5} stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="1" stopColor="#061026" stopOpacity={0.016} />
        </SvgGradient>
      </Defs>
      <Polygon
        points={`0,0 ${tx},0 ${ux},${uy} ${kx},${ky} ${lx},${ly} 0,${geom.leftBandTop}`}
        fill="#FFFFFF"
        fillOpacity={geom.facetLight}
      />
      <Polygon
        points={`${tx},0 100,0 100,${Math.min(100, uy + 10)} ${ux},${uy}`}
        fill="#04112E"
        fillOpacity={geom.facetDark}
      />
      <Polygon
        points={`${ux},${uy} 100,${Math.min(100, uy + 10)} 100,${Math.min(100, ky + 16)} ${kx},${ky}`}
        fill="#041126"
        fillOpacity={geom.facetDark}
      />
      <Polygon
        points={`0,${geom.leftBandTop} ${lx},${ly} 0,${geom.leftBandBottom}`}
        fill="#FFFFFF"
        fillOpacity={geom.facetLight * 0.66}
      />
      <Polygon
        points={`0,${geom.leftBandBottom} ${lx},${ly} ${kx},${ky} 100,85 100,100 0,100`}
        fill="#001230"
        fillOpacity={0.015}
      />
      <Rect x={0} y={0} width={100} height={100} fill={`url(#${sheenId})`} />
    </A2Svg>
  );
});

const LogoLayer = memo(function LogoLayer({
  uri,
  name,
  size,
  geom,
  testID,
  leagueId,
}: {
  uri: string;
  name: string;
  size: number;
  geom: LeagueGeometry;
  testID: string;
  leagueId: string;
}) {
  const dim = tokens.logo.widthRatio * geom.logoScale;
  const h = tokens.logo.heightRatio * geom.logoScale;
  const top = tokens.logo.topRatio + geom.logoTopNudge + (tokens.logo.heightRatio - h) / 2;
  const left = (1 - dim) / 2 + geom.logoXOffsetRatio;
  const [failed, setFailed] = useState(false);
  const styles = StyleSheet.create({
    blurredShadow: {
      opacity: tokens.shadow.blurOpacity,
      position: 'absolute',
      transform: [{ translateY: size * tokens.shadow.blurYOffsetRatio }],
    },
    fallback: { alignItems: 'center', left: 0, position: 'absolute', right: 0, top: size * 0.3 },
    fallbackText: { color: INK.white, fontSize: size * 0.2, fontWeight: '700' },
    sharpShadow: {
      opacity: tokens.shadow.sharpOpacity,
      position: 'absolute',
      transform: [{ translateY: size * tokens.shadow.sharpYOffsetRatio }],
    },
    slot: {
      height: h * size,
      left: left * size,
      position: 'absolute',
      top: top * size,
      width: dim * size,
    },
  });
  if (failed)
    return (
      <View pointerEvents="none" style={styles.fallback}>
        <Text style={styles.fallbackText}>{name.slice(0, 2).toUpperCase()}</Text>
      </View>
    );
  const imgStyle = { width: '100%' as const, height: '100%' as const };
  return (
    <View pointerEvents="none" style={styles.slot}>
      <Image
        source={{ uri }}
        contentFit="contain"
        tintColor="#020716"
        blurRadius={Math.max(1, size * tokens.shadow.blurRatio)}
        cachePolicy={LEAGUE_LOGO_CACHE_POLICY}
        accessible={false}
        style={[imgStyle, styles.blurredShadow]}
      />
      <Image
        source={{ uri }}
        contentFit="contain"
        tintColor="#01040C"
        cachePolicy={LEAGUE_LOGO_CACHE_POLICY}
        accessible={false}
        style={[imgStyle, styles.sharpShadow]}
      />
      <Image
        source={{ uri }}
        contentFit="contain"
        cachePolicy={LEAGUE_LOGO_CACHE_POLICY}
        accessible={false}
        onError={() => setFailed(true)}
        onLoad={(event) => {
          // Native acceptance gate 7c: log decoded CDN dimensions, never infer them from embedded PDF previews.
          // Development-only; records a non-sensitive league id and dimensions, not the CDN URL.
          if (__DEV__) {
            const src = event.source;
            const displayedDp = dim * size;
            const targetPx = displayedDp * PixelRatio.get();
            // Required development-only CDN acceptance diagnostics. No URLs or tokens.
            // eslint-disable-next-line no-console
            console.info('[APP-02][A2] league logo source', {
              leagueId,
              pixelRatio: PixelRatio.get(),
              loadedWidthPx: src.width,
              loadedHeightPx: src.height,
              logoSlotDp: +displayedDp.toFixed(2),
              targetAtDeviceDensityPx: Math.round(targetPx),
              sourceToDeviceSlotRatio: +(src.width / Math.max(targetPx, 1)).toFixed(2),
            });
          }
        }}
        style={imgStyle}
        testID={testID}
      />
    </View>
  );
});

export const LeagueCardA2 = memo(function LeagueCardA2({
  id,
  name,
  country,
  logoUrl,
  color,
  size,
  testID,
  gradientStartColor,
  gradientEndColor,
  logoBackplateColor,
}: LeagueCardA2Props) {
  const router = useRouter();
  const nameLabel = name?.trim() || 'Campionato';
  const palette = useMemo(
    () =>
      resolvePremiumLeaguePalette({
        id,
        legacyColor: color,
        gradientStartColor,
        gradientEndColor,
        logoBackplateColor,
      }),
    [id, color, gradientStartColor, gradientEndColor, logoBackplateColor],
  );
  const geom = Object.hasOwn(GEOMETRIES, id) ? GEOMETRIES[id] : undefined;
  const radius = Math.max(10, tokens.cardRadiusRatio * size);
  const rim =
    geom?.rimColorMeasured ??
    blend(palette.gradientStartColor, '#FFFFFF', tokens.border.whiteBlend);
  const glow = geom?.glowColor || fallbackGlow(palette);
  const seam = geom?.scrimY ?? 0.74;
  const defaultGeom = geom || {
    ...GEOMETRIES['8'],
    logoScale: 1,
    logoTopNudge: 0,
    logoXOffsetRatio: 0,
    titleScaleX: 1,
    titleScaleY: 1,
    titleXOffsetAt300: 0,
    titleYOffsetAt300: 0,
    countryScaleX: 1,
    countryScaleY: 1,
    countryXOffsetAt300: 0,
    countryYOffsetAt300: 0,
  };
  const hasLogo = isHttpUrl(logoUrl);
  const styles = StyleSheet.create({
    face: {
      backgroundColor: palette.gradientEndColor,
      borderRadius: radius,
      height: size,
      overflow: 'hidden',
      width: size,
    },
    fallback: {
      alignItems: 'center',
      left: 0,
      position: 'absolute',
      right: 0,
      top: size * 0.3,
    },
    fallbackText: { color: INK.white, fontSize: size * 0.2, fontWeight: '700' },
    hairline: {
      backgroundColor: `rgba(255,255,255,${tokens.scrim.hairlineOpacity})`,
      height: Math.max(0.45, (size * tokens.scrim.hairlineWidthPxAt300) / 300),
      left: 0,
      position: 'absolute',
      right: 0,
      top: seam * size,
    },
    labels: {
      alignItems: 'center',
      bottom: 0,
      justifyContent: 'center',
      left: 3,
      position: 'absolute',
      right: 3,
      top: seam * size,
    },
    pressable: { borderRadius: radius, height: size, overflow: 'visible', width: size },
    rim: {
      borderColor: rim,
      borderRadius: radius,
      borderWidth: getA2BorderWidth(size),
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    scrim: { bottom: 0, left: 0, position: 'absolute', right: 0, top: seam * size },
    scrimBias: { bottom: 0, left: 0, position: 'absolute', right: 0, top: seam * size },
    title: {
      color: INK.white,
      fontSize: Math.max(10.5, size * 0.068),
      fontWeight: '700',
      includeFontPadding: false,
      textAlign: 'center',
      textShadowColor: INK.titleShadow,
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: size * 0.007,
      transform: [
        { translateX: (size * defaultGeom.titleXOffsetAt300) / 300 },
        { scaleX: defaultGeom.titleScaleX },
        { scaleY: defaultGeom.titleScaleY },
      ],
    },
  });
  return (
    <Pressable
      onPress={() => router.push(leagueEntryHref(id))}
      testID={testID ?? `home.league.${id}`}
      accessibilityRole="button"
      accessibilityLabel={`Apri campionato ${nameLabel}${country ? `, ${country}` : ''}`}
      style={styles.pressable}
    >
      <RoundedGlow size={size} radius={radius} color={glow} />
      <View style={styles.face}>
        <LinearGradient
          colors={[
            palette.gradientStartColor,
            blend(
              palette.gradientStartColor,
              palette.gradientEndColor,
              geom?.gradientMidBlend ?? 0.54,
            ),
            palette.gradientEndColor,
          ]}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: geom?.gradientEndX ?? 1, y: geom?.gradientEndY ?? 1 }}
          style={StyleSheet.absoluteFill}
        />
        <AngularPlanes id={id} size={size} geom={defaultGeom} />
        {hasLogo ? (
          <LogoLayer
            key={logoUrl}
            uri={logoUrl as string}
            name={nameLabel}
            size={size}
            geom={defaultGeom}
            leagueId={id}
            testID={`home.league.${id}.logo`}
          />
        ) : (
          <View style={styles.fallback}>
            <Text style={styles.fallbackText}>{nameLabel.slice(0, 2).toUpperCase()}</Text>
          </View>
        )}
        <LinearGradient
          pointerEvents="none"
          colors={[
            `rgba(3,5,22,${defaultGeom.scrimStops[0] ?? tokens.scrim.start})`,
            `rgba(3,5,22,${defaultGeom.scrimStops[1] ?? tokens.scrim.middle})`,
            `rgba(3,5,22,${defaultGeom.scrimStops[2] ?? tokens.scrim.end})`,
          ]}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.scrim}
        />
        <LinearGradient
          pointerEvents="none"
          colors={[
            `rgba(3,5,22,${Math.max(0, -defaultGeom.scrimRightBias)})`,
            `rgba(3,5,22,${Math.max(0, defaultGeom.scrimRightBias)})`,
          ]}
          locations={[0, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.scrimBias}
        />
        <View pointerEvents="none" style={styles.hairline} />
        <View pointerEvents="none" style={styles.labels} testID={`home.league.${id}.titleBand`}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={styles.title}>
            {nameLabel}
          </Text>
        </View>
      </View>
      <View pointerEvents="none" style={styles.rim} />
    </Pressable>
  );
});
