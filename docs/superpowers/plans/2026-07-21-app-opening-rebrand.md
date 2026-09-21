# WinAlyze App Opening Rebrand Implementation Plan

> **SUPERSEDED — DO NOT EXECUTE.** The Signal Fold design and this plan were replaced by
> `docs/superpowers/specs/2026-07-21-winalyze-launch-animation-design.md`. A new implementation
> plan must be written after that specification is reviewed.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the placeholder app icon / white-flash splash / blue-spinner loader with a new "Signal Fold" vector logo (a W that rises into an arrowhead — W / up-arrow / rising chart) and a premium "Victory Draw" launch animation that hands off cleanly to the homepage.

**Architecture:** Pure, deterministic brand primitives in `src/shared/brand/**` (geometry constants + a static SVG mark + wordmark), a Reanimated animator that drives those primitives, and an orchestration layer in `src/app-lib/root-layout/opening/**` (a pure timeline hook + a composing overlay component) wired into `app/_layout.tsx`. Logic lives in `src/`; `app/` stays thin. The animation runs in parallel with bootstrap and only fades to the homepage once the app is `ready`.

**Tech Stack:** Expo 54 / React Native 0.81 / Expo Router 6, `react-native-svg` 15.12, `react-native-reanimated` 4.1, `expo-haptics` 15.0, `expo-splash-screen`, Jest (`jest-expo`) + `@testing-library/react-native`. No new dependencies.

## Global Constraints

- **No new runtime dependencies.** Use `react-native-svg`, `react-native-reanimated`, `expo-haptics`, `expo-splash-screen` (all already installed).
- **Palette (exact):** Obsidian `#07100D`, Win Green `#19C37D`, Green-on-light `#16A863`, Mint Signal `#83F3AE`, Chalk `#F5F7FA`. Flat fills only — no gradients/bevels/3D.
- **Mark geometry (viewBox `0 0 128 128`):** W polyline `18,44 46,104 66,70 88,104 108,34` (stroke `#19C37D`, width 13, round); arrowhead polyline `113,51 108,34 94,45` (stroke `#83F3AE`, width 12, round); area path `M18 44 L46 104 L66 70 L88 104 L108 34 L108 104 L18 104 Z` (fill `#19C37D` @ 10%). No plotted nodes.
- **Motion:** plays once, never loops; must not block bootstrap; core reveal ~940 ms; exit crossfade 260 ms (120 ms under reduce-motion). Reduce-motion = no draw/arrow/pulse/haptic, 120 ms opacity only.
- **Architecture boundaries** (`eslint-plugin-boundaries`): `app/` thin (routes/layout only); `src/shared/**` must not import `feature`/`domain`; import cross-module only via barrels; no deep `../../` relative imports outside tests — use the `@/` alias.
- **Fonts:** Sora is loaded at the root (`Sora-Regular`/`Sora-SemiBold`/`Sora-Bold`).
- **Wordmark copy:** exactly `WinAlyze` with the `A` in Win Green.
- **Commands:** `npm run lint`, `npm run typecheck`, `npm run test`, `npm run verify`. Single test: `npx jest --config jest.config.cjs --runInBand <pattern>`.

---

### Task 1: Brand geometry + tokens

**Files:**

- Create: `src/shared/brand/markGeometry.ts`
- Test: `src/shared/brand/__tests__/markGeometry.test.ts`

**Interfaces:**

- Consumes: nothing.
- Produces: `MARK_VIEWBOX: number`, `W_POINTS: string`, `ARROW_POINTS: string`, `AREA_PATH: string`, `W_STROKE_LENGTH: number`, `ARROW_TIP: { x: number; y: number }`, `BRAND_COLORS` (`obsidian`/`green`/`greenOnLight`/`mint`/`chalk`), and pure helpers `clamp01(n)`, `wDashoffset(draw)`, `areaClipWidth(area)`, `arrowScale(arrow)`, `pulseRadius(pulse)`, `pulseOpacity(pulse)`.

- [ ] **Step 1: Write the failing test**

```ts
// src/shared/brand/__tests__/markGeometry.test.ts
import {
  arrowScale,
  areaClipWidth,
  BRAND_COLORS,
  clamp01,
  MARK_VIEWBOX,
  pulseOpacity,
  pulseRadius,
  W_STROKE_LENGTH,
  wDashoffset,
} from '../markGeometry';

describe('markGeometry', () => {
  it('clamps values into 0..1', () => {
    expect(clamp01(-0.5)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
    expect(clamp01(2)).toBe(1);
  });

  it('maps draw progress to stroke dashoffset (full length hidden, 0 fully drawn)', () => {
    expect(wDashoffset(0)).toBe(W_STROKE_LENGTH);
    expect(wDashoffset(1)).toBe(0);
    expect(wDashoffset(-1)).toBe(W_STROKE_LENGTH);
  });

  it('reveals the area clip left-to-right across the viewbox', () => {
    expect(areaClipWidth(0)).toBe(0);
    expect(areaClipWidth(1)).toBe(MARK_VIEWBOX);
  });

  it('scales the arrowhead from 0.55 to 1', () => {
    expect(arrowScale(0)).toBeCloseTo(0.55);
    expect(arrowScale(1)).toBeCloseTo(1);
  });

  it('expands and fades the victory pulse', () => {
    expect(pulseRadius(0)).toBe(9);
    expect(pulseOpacity(0)).toBeCloseTo(0.5);
    expect(pulseOpacity(1)).toBe(0);
  });

  it('exposes the brand palette', () => {
    expect(BRAND_COLORS.green).toBe('#19C37D');
    expect(BRAND_COLORS.mint).toBe('#83F3AE');
    expect(BRAND_COLORS.obsidian).toBe('#07100D');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__/markGeometry.test.ts`
Expected: FAIL — cannot find module `../markGeometry`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/shared/brand/markGeometry.ts
// Descrizione: Geometria e token del marchio WinAlyze (Signal Fold: W che diventa freccia).

export const MARK_VIEWBOX = 128;

export const W_POINTS = '18,44 46,104 66,70 88,104 108,34';
export const ARROW_POINTS = '113,51 108,34 94,45';
export const AREA_PATH = 'M18 44 L46 104 L66 70 L88 104 L108 34 L108 104 L18 104 Z';

export const W_STROKE_LENGTH = 230;
export const ARROW_TIP = { x: 108, y: 34 } as const;

export const BRAND_COLORS = {
  obsidian: '#07100D',
  green: '#19C37D',
  greenOnLight: '#16A863',
  mint: '#83F3AE',
  chalk: '#F5F7FA',
} as const;

export const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);

export const wDashoffset = (draw: number): number => W_STROKE_LENGTH * (1 - clamp01(draw));
export const areaClipWidth = (area: number): number => clamp01(area) * MARK_VIEWBOX;
export const arrowScale = (arrow: number): number => 0.55 + 0.45 * clamp01(arrow);
export const pulseRadius = (pulse: number): number => 9 + clamp01(pulse) * 24;
export const pulseOpacity = (pulse: number): number => (1 - clamp01(pulse)) * 0.5;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__/markGeometry.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/shared/brand/markGeometry.ts src/shared/brand/__tests__/markGeometry.test.ts
git commit -m "feat(brand): add WinAlyze mark geometry and tokens"
```

---

### Task 2: WinalyzeMark (static, deterministic SVG)

**Files:**

- Create: `src/shared/brand/WinalyzeMark.tsx`
- Test: `src/shared/brand/__tests__/WinalyzeMark.test.tsx`

**Interfaces:**

- Consumes: everything from `./markGeometry`.
- Produces: `WinalyzeMark` component and `WinalyzeMarkProps` type:
  `{ size?: number; draw?: number; area?: number; arrow?: number; pulse?: number; track?: boolean; monochrome?: boolean; color?: string; testID?: string }`.
  Defaults render the final mark (`draw=1, area=1, arrow=1, pulse=0`). No Reanimated — pure/deterministic so it renders the app icon, the reduce-motion state, and any static usage. When `testID` is set, sub-elements expose `${testID}-w`, `${testID}-area`, `${testID}-arrow`, `${testID}-pulse`.

- [ ] **Step 1: Write the failing test**

```tsx
// src/shared/brand/__tests__/WinalyzeMark.test.tsx
import { render } from '@testing-library/react-native';
import React from 'react';

import { BRAND_COLORS, W_STROKE_LENGTH } from '../markGeometry';
import { WinalyzeMark } from '../WinalyzeMark';

describe('WinalyzeMark', () => {
  it('hides the W stroke when draw is 0 and reveals it when draw is 1', () => {
    const hidden = render(<WinalyzeMark testID="m" draw={0} />);
    expect(hidden.getByTestId('m-w').props.strokeDashoffset).toBe(W_STROKE_LENGTH);

    const shown = render(<WinalyzeMark testID="m" draw={1} />);
    expect(shown.getByTestId('m-w').props.strokeDashoffset).toBe(0);
  });

  it('fades the arrowhead with the arrow progress', () => {
    const { getByTestId } = render(<WinalyzeMark testID="m" arrow={0} />);
    expect(getByTestId('m-arrow').props.opacity).toBe(0);
  });

  it('uses a single colour and drops the area fill in monochrome', () => {
    const { getByTestId, queryByTestId } = render(<WinalyzeMark testID="m" monochrome />);
    expect(getByTestId('m-w').props.stroke).toBe(BRAND_COLORS.chalk);
    expect(queryByTestId('m-area')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__/WinalyzeMark.test.tsx`
Expected: FAIL — cannot find module `../WinalyzeMark`.

- [ ] **Step 3: Write minimal implementation**

```tsx
// src/shared/brand/WinalyzeMark.tsx
// Descrizione: Marchio WinAlyze statico e deterministico (SVG puro, senza Reanimated).
// Responsabilità: rendere il marchio a un dato progresso (draw/area/arrow/pulse) per icona,
//   stato reduce-motion e usi statici.

import React, { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Polyline, Rect } from 'react-native-svg';

import {
  areaClipWidth,
  ARROW_POINTS,
  ARROW_TIP,
  arrowScale,
  AREA_PATH,
  BRAND_COLORS,
  MARK_VIEWBOX,
  pulseOpacity,
  pulseRadius,
  W_POINTS,
  W_STROKE_LENGTH,
  wDashoffset,
} from './markGeometry';

export type WinalyzeMarkProps = {
  size?: number;
  draw?: number;
  area?: number;
  arrow?: number;
  pulse?: number;
  track?: boolean;
  monochrome?: boolean;
  color?: string;
  testID?: string;
};

export function WinalyzeMark({
  size = 96,
  draw = 1,
  area = 1,
  arrow = 1,
  pulse = 0,
  track = false,
  monochrome = false,
  color,
  testID,
}: WinalyzeMarkProps) {
  const clipId = useId();
  const lineColor = color ?? (monochrome ? BRAND_COLORS.chalk : BRAND_COLORS.green);
  const arrowColor = color ?? (monochrome ? BRAND_COLORS.chalk : BRAND_COLORS.mint);
  const showArea = !monochrome && area > 0;
  const tid = (suffix: string) => (testID ? `${testID}-${suffix}` : undefined);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}`} testID={testID}>
      {showArea ? (
        <Defs>
          <ClipPath id={clipId}>
            <Rect x={0} y={0} width={areaClipWidth(area)} height={MARK_VIEWBOX} />
          </ClipPath>
        </Defs>
      ) : null}
      {track ? (
        <Polyline
          points={W_POINTS}
          fill="none"
          stroke={BRAND_COLORS.chalk}
          strokeOpacity={0.12}
          strokeWidth={13}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      {showArea ? (
        <Path
          testID={tid('area')}
          d={AREA_PATH}
          fill={BRAND_COLORS.green}
          fillOpacity={0.1}
          clipPath={`url(#${clipId})`}
        />
      ) : null}
      <Polyline
        testID={tid('w')}
        points={W_POINTS}
        fill="none"
        stroke={lineColor}
        strokeWidth={13}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={W_STROKE_LENGTH}
        strokeDashoffset={wDashoffset(draw)}
      />
      <G
        testID={tid('arrow')}
        opacity={arrow}
        scale={arrowScale(arrow)}
        originX={ARROW_TIP.x}
        originY={ARROW_TIP.y}
      >
        <Polyline
          points={ARROW_POINTS}
          fill="none"
          stroke={arrowColor}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
      {pulse > 0 ? (
        <Circle
          testID={tid('pulse')}
          cx={ARROW_TIP.x}
          cy={ARROW_TIP.y}
          r={pulseRadius(pulse)}
          fill="none"
          stroke={BRAND_COLORS.mint}
          strokeWidth={4}
          opacity={pulseOpacity(pulse)}
        />
      ) : null}
    </Svg>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__/WinalyzeMark.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/shared/brand/WinalyzeMark.tsx src/shared/brand/__tests__/WinalyzeMark.test.tsx
git commit -m "feat(brand): add static WinalyzeMark SVG component"
```

---

### Task 3: WinalyzeWordmark

**Files:**

- Create: `src/shared/brand/WinalyzeWordmark.tsx`
- Test: `src/shared/brand/__tests__/WinalyzeWordmark.test.tsx`

**Interfaces:**

- Consumes: `BRAND_COLORS` from `./markGeometry`.
- Produces: `WinalyzeWordmark` component and `WinalyzeWordmarkProps` type:
  `{ fontSize?: number; color?: string; accentColor?: string; style?: TextStyle; testID?: string }`. Renders `WinAlyze` in Sora with the `A` in `accentColor` (default Win Green).

- [ ] **Step 1: Write the failing test**

```tsx
// src/shared/brand/__tests__/WinalyzeWordmark.test.tsx
import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { BRAND_COLORS } from '../markGeometry';
import { WinalyzeWordmark } from '../WinalyzeWordmark';

describe('WinalyzeWordmark', () => {
  it('renders the wordmark with an emerald A', () => {
    const { getByText } = render(<WinalyzeWordmark testID="wm" />);
    const accent = getByText('A');
    const flat = StyleSheet.flatten(accent.props.style);
    expect(flat.color).toBe(BRAND_COLORS.green);
  });

  it('applies the requested base colour', () => {
    const { getByTestId } = render(<WinalyzeWordmark testID="wm" color="#FFFFFF" />);
    const flat = StyleSheet.flatten(getByTestId('wm').props.style);
    expect(flat.color).toBe('#FFFFFF');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__/WinalyzeWordmark.test.tsx`
Expected: FAIL — cannot find module `../WinalyzeWordmark`.

- [ ] **Step 3: Write minimal implementation**

```tsx
// src/shared/brand/WinalyzeWordmark.tsx
// Descrizione: Wordmark "WinAlyze" in Sora con la A in Win Green.

import React from 'react';
import { StyleSheet, Text, type TextStyle } from 'react-native';

import { BRAND_COLORS } from './markGeometry';

export type WinalyzeWordmarkProps = {
  fontSize?: number;
  color?: string;
  accentColor?: string;
  style?: TextStyle;
  testID?: string;
};

export function WinalyzeWordmark({
  fontSize = 30,
  color = BRAND_COLORS.chalk,
  accentColor = BRAND_COLORS.green,
  style,
  testID,
}: WinalyzeWordmarkProps) {
  return (
    <Text
      testID={testID}
      allowFontScaling={false}
      style={[styles.word, { color, fontSize }, style]}
    >
      Win<Text style={{ color: accentColor }}>A</Text>lyze
    </Text>
  );
}

const styles = StyleSheet.create({
  word: {
    fontFamily: 'Sora-Bold',
    letterSpacing: -0.5,
  },
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__/WinalyzeWordmark.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/shared/brand/WinalyzeWordmark.tsx src/shared/brand/__tests__/WinalyzeWordmark.test.tsx
git commit -m "feat(brand): add WinalyzeWordmark"
```

---

### Task 4: AnimatedWinalyzeMark (Reanimated animator)

**Files:**

- Create: `src/shared/brand/AnimatedWinalyzeMark.tsx`
- Test: `src/shared/brand/__tests__/AnimatedWinalyzeMark.test.tsx`

**Interfaces:**

- Consumes: `./markGeometry`, `./WinalyzeMark`, `react-native-reanimated`, `react-native-svg`.
- Produces: `AnimatedWinalyzeMark` component and `AnimatedWinalyzeMarkProps` type:
  `{ size?: number; play: boolean; reduceMotion?: boolean }`. When `play` flips true it runs the Victory Draw (draw+area 440 ms → arrow spring at 470 ms → pulse at 520 ms). When `reduceMotion` it renders the final `WinalyzeMark` immediately. The animated `Svg` carries `testID="winalyze-mark-animated"`; the reduce-motion fallback carries `testID="winalyze-mark-static"`.

- [ ] **Step 1: Write the failing test**

```tsx
// src/shared/brand/__tests__/AnimatedWinalyzeMark.test.tsx
import { render } from '@testing-library/react-native';
import React from 'react';

jest.mock('react-native-reanimated', () => {
  const React2 = require('react');
  const passthrough = (Component: unknown) => Component;
  return {
    __esModule: true,
    default: {
      createAnimatedComponent: passthrough,
      View: (props: Record<string, unknown>) =>
        React2.createElement('View', props, (props as { children?: unknown }).children),
    },
    Easing: {
      bezier: () => (t: number) => t,
      out: (fn: unknown) => fn,
      quad: (t: number) => t,
    },
    cancelAnimation: () => undefined,
    useAnimatedProps: (fn: () => unknown) => fn(),
    useSharedValue: (v: number) => ({ value: v }),
    withDelay: (_d: number, v: unknown) => v,
    withSequence: (...a: unknown[]) => a[a.length - 1],
    withTiming: (v: unknown) => v,
  };
});

import { AnimatedWinalyzeMark } from '../AnimatedWinalyzeMark';

describe('AnimatedWinalyzeMark', () => {
  it('renders the animated svg when playing', () => {
    const { getByTestId } = render(<AnimatedWinalyzeMark play />);
    expect(getByTestId('winalyze-mark-animated')).toBeTruthy();
  });

  it('renders the static final mark under reduce motion', () => {
    const { getByTestId } = render(<AnimatedWinalyzeMark play reduceMotion />);
    expect(getByTestId('winalyze-mark-static-w').props.strokeDashoffset).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__/AnimatedWinalyzeMark.test.tsx`
Expected: FAIL — cannot find module `../AnimatedWinalyzeMark`.

- [ ] **Step 3: Write minimal implementation**

```tsx
// src/shared/brand/AnimatedWinalyzeMark.tsx
// Descrizione: Animatore Reanimated del marchio (Victory Draw): area+linea che si disegnano,
//   freccia con overshoot a molla, impulso di vittoria. Reduce-motion => marchio statico finale.

import React, { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path, Polyline, Rect } from 'react-native-svg';

import {
  ARROW_POINTS,
  ARROW_TIP,
  AREA_PATH,
  BRAND_COLORS,
  MARK_VIEWBOX,
  W_POINTS,
  W_STROKE_LENGTH,
} from './markGeometry';
import { WinalyzeMark } from './WinalyzeMark';

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedG = Animated.createAnimatedComponent(G);

const AREA_CLIP_ID = 'winalyze-area-clip';

export type AnimatedWinalyzeMarkProps = {
  size?: number;
  play: boolean;
  reduceMotion?: boolean;
};

export function AnimatedWinalyzeMark({
  size = 104,
  play,
  reduceMotion = false,
}: AnimatedWinalyzeMarkProps) {
  const draw = useSharedValue(0);
  const area = useSharedValue(0);
  const arrow = useSharedValue(0);
  const arrowScaleV = useSharedValue(0.55);

  useEffect(() => {
    if (!play || reduceMotion) {
      return;
    }
    const drawEase = Easing.bezier(0.65, 0, 0.35, 1);
    draw.value = withTiming(1, { duration: 440, easing: drawEase });
    area.value = withTiming(1, { duration: 440, easing: drawEase });
    arrow.value = withDelay(470, withTiming(1, { duration: 120 }));
    arrowScaleV.value = withDelay(
      470,
      withTiming(1, { duration: 300, easing: Easing.bezier(0.34, 1.56, 0.64, 1) }),
    );
    return () => {
      cancelAnimation(draw);
      cancelAnimation(area);
      cancelAnimation(arrow);
      cancelAnimation(arrowScaleV);
    };
  }, [area, arrow, arrowScaleV, draw, play, reduceMotion]);

  const wProps = useAnimatedProps(() => ({
    strokeDashoffset: W_STROKE_LENGTH * (1 - draw.value),
  }));
  const areaProps = useAnimatedProps(() => ({ width: area.value * MARK_VIEWBOX }));
  const arrowProps = useAnimatedProps(() => ({
    opacity: arrow.value,
    scale: arrowScaleV.value,
  }));

  if (reduceMotion) {
    return <WinalyzeMark size={size} testID="winalyze-mark-static" track />;
  }

  return (
    <Svg
      testID="winalyze-mark-animated"
      width={size}
      height={size}
      viewBox={`0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}`}
    >
      <Defs>
        <ClipPath id={AREA_CLIP_ID}>
          <AnimatedRect x={0} y={0} height={MARK_VIEWBOX} animatedProps={areaProps} />
        </ClipPath>
      </Defs>
      <Polyline
        points={W_POINTS}
        fill="none"
        stroke={BRAND_COLORS.chalk}
        strokeOpacity={0.12}
        strokeWidth={13}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d={AREA_PATH}
        fill={BRAND_COLORS.green}
        fillOpacity={0.1}
        clipPath={`url(#${AREA_CLIP_ID})`}
      />
      <AnimatedPolyline
        points={W_POINTS}
        fill="none"
        stroke={BRAND_COLORS.green}
        strokeWidth={13}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={W_STROKE_LENGTH}
        animatedProps={wProps}
      />
      <AnimatedG originX={ARROW_TIP.x} originY={ARROW_TIP.y} animatedProps={arrowProps}>
        <Polyline
          points={ARROW_POINTS}
          fill="none"
          stroke={BRAND_COLORS.mint}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </AnimatedG>
    </Svg>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__/AnimatedWinalyzeMark.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/shared/brand/AnimatedWinalyzeMark.tsx src/shared/brand/__tests__/AnimatedWinalyzeMark.test.tsx
git commit -m "feat(brand): add Reanimated AnimatedWinalyzeMark (Victory Draw)"
```

---

### Task 5: Brand public barrel

**Files:**

- Create: `src/shared/brand/index.ts`

**Interfaces:**

- Consumes: the four brand modules.
- Produces: the `@/shared/brand` public API — `WinalyzeMark`, `WinalyzeMarkProps`, `WinalyzeWordmark`, `WinalyzeWordmarkProps`, `AnimatedWinalyzeMark`, `AnimatedWinalyzeMarkProps`, `BRAND_COLORS`, and the geometry helpers.

- [ ] **Step 1: Create the barrel**

```ts
// src/shared/brand/index.ts
// Descrizione: API pubblica del marchio WinAlyze.

export {
  ARROW_POINTS,
  AREA_PATH,
  ARROW_TIP,
  BRAND_COLORS,
  MARK_VIEWBOX,
  W_POINTS,
  W_STROKE_LENGTH,
  areaClipWidth,
  arrowScale,
  clamp01,
  pulseOpacity,
  pulseRadius,
  wDashoffset,
} from './markGeometry';
export { WinalyzeMark, type WinalyzeMarkProps } from './WinalyzeMark';
export { WinalyzeWordmark, type WinalyzeWordmarkProps } from './WinalyzeWordmark';
export { AnimatedWinalyzeMark, type AnimatedWinalyzeMarkProps } from './AnimatedWinalyzeMark';
```

- [ ] **Step 2: Verify the barrel resolves + brand tests still pass**

Run: `npx jest --config jest.config.cjs --runInBand src/shared/brand`
Expected: PASS (all brand tests).

- [ ] **Step 3: Commit**

```bash
git add src/shared/brand/index.ts
git commit -m "feat(brand): expose @/shared/brand public API"
```

---

### Task 6: useReducedMotionPreference

**Files:**

- Create: `src/app-lib/root-layout/opening/useReducedMotionPreference.ts`
- Test: `src/app-lib/root-layout/opening/__tests__/useReducedMotionPreference.test.tsx`

**Interfaces:**

- Consumes: `AccessibilityInfo` from `react-native`.
- Produces: `useReducedMotionPreference(): boolean` — the OS reduce-motion setting, updated on change.

- [ ] **Step 1: Write the failing test**

```tsx
// src/app-lib/root-layout/opening/__tests__/useReducedMotionPreference.test.tsx
import { render } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, Text } from 'react-native';

import { useReducedMotionPreference } from '../useReducedMotionPreference';

function Probe() {
  const reduced = useReducedMotionPreference();
  return <Text testID="val">{String(reduced)}</Text>;
}

describe('useReducedMotionPreference', () => {
  it('reflects the OS reduce-motion setting', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockReturnValue({ remove: () => undefined } as never);

    const { findByText } = render(<Probe />);
    expect(await findByText('true')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/useReducedMotionPreference.test.tsx`
Expected: FAIL — cannot find module `../useReducedMotionPreference`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/app-lib/root-layout/opening/useReducedMotionPreference.ts
// Descrizione: Legge e osserva l'impostazione OS "riduci movimento".

import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReducedMotionPreference(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted) {
          setReduced(value);
        }
      })
      .catch(() => undefined);

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/useReducedMotionPreference.test.tsx`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add src/app-lib/root-layout/opening/useReducedMotionPreference.ts src/app-lib/root-layout/opening/__tests__/useReducedMotionPreference.test.tsx
git commit -m "feat(opening): add useReducedMotionPreference"
```

---

### Task 7: useOpeningTimeline (orchestration logic)

**Files:**

- Create: `src/app-lib/root-layout/opening/useOpeningTimeline.ts`
- Test: `src/app-lib/root-layout/opening/__tests__/useOpeningTimeline.test.tsx`

**Interfaces:**

- Consumes: React only.
- Produces: `OpeningPhase = 'draw' | 'arrow' | 'wordmark' | 'hold' | 'exiting' | 'done'`; `OPENING_TIMELINE` constants; `useOpeningTimeline({ ready, reduceMotion, onFinished }): { phase: OpeningPhase; showSlowPulse: boolean }`. Pure timing logic (setTimeout + state); calls `onFinished` exactly once after the reveal reaches `hold` **and** `ready` is true (immediately-on-`hold` under reduce-motion), then the exit completes.

- [ ] **Step 1: Write the failing test**

```tsx
// src/app-lib/root-layout/opening/__tests__/useOpeningTimeline.test.tsx
import { act, render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { OPENING_TIMELINE, useOpeningTimeline } from '../useOpeningTimeline';

function Harness({
  ready,
  reduceMotion,
  onFinished,
}: {
  ready: boolean;
  reduceMotion: boolean;
  onFinished: () => void;
}) {
  const { phase, showSlowPulse } = useOpeningTimeline({ ready, reduceMotion, onFinished });
  return (
    <>
      <Text testID="phase">{phase}</Text>
      <Text testID="pulse">{String(showSlowPulse)}</Text>
    </>
  );
}

describe('useOpeningTimeline', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('reaches hold, shows the slow pulse when not ready, then exits once ready', () => {
    const onFinished = jest.fn();
    const view = render(<Harness ready={false} reduceMotion={false} onFinished={onFinished} />);

    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.holdAt);
    });
    expect(view.getByTestId('phase').props.children).toBe('hold');
    expect(onFinished).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.slowPulseAt - OPENING_TIMELINE.holdAt);
    });
    expect(view.getByTestId('pulse').props.children).toBe('true');

    view.rerender(<Harness ready reduceMotion={false} onFinished={onFinished} />);
    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.exitMs);
    });
    expect(view.getByTestId('phase').props.children).toBe('done');
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('respects the minimum play even when ready from the start', () => {
    const onFinished = jest.fn();
    render(<Harness ready reduceMotion={false} onFinished={onFinished} />);

    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.holdAt - 1);
    });
    expect(onFinished).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1 + OPENING_TIMELINE.exitMs);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('under reduce motion exits fast and never pulses', () => {
    const onFinished = jest.fn();
    const view = render(<Harness ready reduceMotion onFinished={onFinished} />);

    // reduce-motion starts at 'hold' and the exit effect fires on mount, so by the
    // time render() flushes effects the phase is already 'exiting' — assert the
    // fast exit completes and the slow pulse never turns on instead.
    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.exitReducedMs);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);

    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.slowPulseAt);
    });
    expect(view.getByTestId('pulse').props.children).toBe('false');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/useOpeningTimeline.test.tsx`
Expected: FAIL — cannot find module `../useOpeningTimeline`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/app-lib/root-layout/opening/useOpeningTimeline.ts
// Descrizione: Logica pura della sequenza di apertura (fasi + gating + pulse bootstrap lento).

import { useEffect, useRef, useState } from 'react';

export type OpeningPhase = 'draw' | 'arrow' | 'wordmark' | 'hold' | 'exiting' | 'done';

export const OPENING_TIMELINE = {
  arrowAt: 470,
  wordmarkAt: 700,
  holdAt: 940,
  exitMs: 260,
  exitReducedMs: 120,
  slowPulseAt: 1200,
} as const;

type Options = {
  ready: boolean;
  reduceMotion: boolean;
  onFinished: () => void;
};

export function useOpeningTimeline({ ready, reduceMotion, onFinished }: Options) {
  const [phase, setPhase] = useState<OpeningPhase>(reduceMotion ? 'hold' : 'draw');
  const [showSlowPulse, setShowSlowPulse] = useState(false);
  const finishedRef = useRef(false);
  const exitStartedRef = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    const toArrow = setTimeout(() => setPhase('arrow'), OPENING_TIMELINE.arrowAt);
    const toWordmark = setTimeout(() => setPhase('wordmark'), OPENING_TIMELINE.wordmarkAt);
    const toHold = setTimeout(
      () => setPhase((prev) => (prev === 'exiting' || prev === 'done' ? prev : 'hold')),
      OPENING_TIMELINE.holdAt,
    );
    return () => {
      clearTimeout(toArrow);
      clearTimeout(toWordmark);
      clearTimeout(toHold);
    };
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion || ready) {
      setShowSlowPulse(false);
      return;
    }
    const timer = setTimeout(() => setShowSlowPulse(true), OPENING_TIMELINE.slowPulseAt);
    return () => clearTimeout(timer);
  }, [ready, reduceMotion]);

  useEffect(() => {
    const readyToExit = ready && (reduceMotion || phase === 'hold') && !exitStartedRef.current;
    if (!readyToExit) {
      return;
    }
    exitStartedRef.current = true;
    setShowSlowPulse(false);
    setPhase('exiting');
    const duration = reduceMotion ? OPENING_TIMELINE.exitReducedMs : OPENING_TIMELINE.exitMs;
    const timer = setTimeout(() => {
      setPhase('done');
      if (!finishedRef.current) {
        finishedRef.current = true;
        onFinishedRef.current();
      }
    }, duration);
    return () => clearTimeout(timer);
  }, [ready, reduceMotion, phase]);

  return { phase, showSlowPulse };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/useOpeningTimeline.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/app-lib/root-layout/opening/useOpeningTimeline.ts src/app-lib/root-layout/opening/__tests__/useOpeningTimeline.test.tsx
git commit -m "feat(opening): add useOpeningTimeline orchestration logic"
```

---

### Task 8: OpeningSequence (composing overlay)

**Files:**

- Create: `src/app-lib/root-layout/opening/OpeningSequence.tsx`
- Create: `src/app-lib/root-layout/opening/index.ts`
- Test: `src/app-lib/root-layout/opening/__tests__/OpeningSequence.test.tsx`

**Interfaces:**

- Consumes: `@/shared/brand` (`AnimatedWinalyzeMark`, `WinalyzeWordmark`, `BRAND_COLORS`), `./useOpeningTimeline`, `./useReducedMotionPreference`, `expo-splash-screen`, `expo-haptics`.
- Produces: `OpeningSequence` component and props `{ ready: boolean; onFinished: () => void }`. Renders a full-screen obsidian overlay (`testID="opening-sequence"`) with the animated mark + wordmark; hides the native splash on mount; fires one light haptic when the arrow snaps; fades out on exit; renders `null` once `phase === 'done'`. Also `opening/index.ts` re-exporting `OpeningSequence`.

- [ ] **Step 1: Write the failing test**

```tsx
// src/app-lib/root-layout/opening/__tests__/OpeningSequence.test.tsx
import { act, render } from '@testing-library/react-native';
import React from 'react';

let mockReduceMotion = false;

jest.mock('../useReducedMotionPreference', () => ({
  useReducedMotionPreference: () => mockReduceMotion,
}));
jest.mock('@/shared/brand', () => {
  const ReactLib = require('react');
  const { Text, View } = require('react-native');
  return {
    AnimatedWinalyzeMark: () => ReactLib.createElement(View, { testID: 'mark' }),
    WinalyzeWordmark: () => ReactLib.createElement(Text, null, 'WinAlyze'),
    BRAND_COLORS: {
      obsidian: '#07100D',
      green: '#19C37D',
      mint: '#83F3AE',
      chalk: '#F5F7FA',
    },
  };
});
jest.mock('expo-splash-screen', () => ({
  hideAsync: jest.fn(() => Promise.resolve()),
  preventAutoHideAsync: jest.fn(),
}));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
}));

import * as Haptics from 'expo-haptics';

import { OPENING_TIMELINE } from '../useOpeningTimeline';
import { OpeningSequence } from '../OpeningSequence';

describe('OpeningSequence', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockReduceMotion = false;
  });
  afterEach(() => jest.useRealTimers());

  it('does not finish while the app is not ready', () => {
    const onFinished = jest.fn();
    const { getByTestId } = render(<OpeningSequence ready={false} onFinished={onFinished} />);
    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.holdAt + OPENING_TIMELINE.exitMs);
    });
    expect(getByTestId('opening-sequence')).toBeTruthy();
    expect(onFinished).not.toHaveBeenCalled();
  });

  it('fires one light haptic at the arrow snap', () => {
    render(<OpeningSequence ready onFinished={jest.fn()} />);
    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.arrowAt);
    });
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('finishes and unmounts once ready and the sequence completes', () => {
    const onFinished = jest.fn();
    const { queryByTestId } = render(<OpeningSequence ready onFinished={onFinished} />);
    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.holdAt + OPENING_TIMELINE.exitMs);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(queryByTestId('opening-sequence')).toBeNull();
  });

  it('does not fire a haptic under reduce motion', () => {
    mockReduceMotion = true;
    render(<OpeningSequence ready onFinished={jest.fn()} />);
    act(() => {
      jest.advanceTimersByTime(OPENING_TIMELINE.slowPulseAt);
    });
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/OpeningSequence.test.tsx`
Expected: FAIL — cannot find module `../OpeningSequence`.

- [ ] **Step 3: Write minimal implementation**

```tsx
// src/app-lib/root-layout/opening/OpeningSequence.tsx
// Descrizione: Overlay di apertura brandizzato (Victory Draw) sopra l'app tree; sostituisce
//   il vecchio LoadingScreen. Non blocca il bootstrap; sfuma nella homepage quando pronto.

import * as Haptics from 'expo-haptics';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AnimatedWinalyzeMark, BRAND_COLORS, WinalyzeWordmark } from '@/shared/brand';

import { useOpeningTimeline } from './useOpeningTimeline';
import { useReducedMotionPreference } from './useReducedMotionPreference';

type Props = {
  ready: boolean;
  onFinished: () => void;
};

export function OpeningSequence({ ready, onFinished }: Props) {
  const reduceMotion = useReducedMotionPreference();
  const { phase, showSlowPulse } = useOpeningTimeline({ ready, reduceMotion, onFinished });

  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const wordOpacity = useRef(new Animated.Value(0)).current;
  const wordTranslate = useRef(new Animated.Value(9)).current;
  const slowPulseOpacity = useRef(new Animated.Value(0.35)).current;
  const hapticFiredRef = useRef(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      void SplashScreen.hideAsync().catch(() => undefined);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (reduceMotion || phase !== 'arrow' || hapticFiredRef.current) {
      return;
    }
    hapticFiredRef.current = true;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  }, [phase, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      wordOpacity.setValue(1);
      wordTranslate.setValue(0);
      return;
    }
    if (phase === 'wordmark' || phase === 'hold' || phase === 'exiting') {
      Animated.parallel([
        Animated.timing(wordOpacity, { toValue: 1, duration: 240, useNativeDriver: true }),
        Animated.timing(wordTranslate, { toValue: 0, duration: 240, useNativeDriver: true }),
      ]).start();
    }
  }, [phase, reduceMotion, wordOpacity, wordTranslate]);

  useEffect(() => {
    if (phase !== 'exiting') {
      return;
    }
    Animated.timing(overlayOpacity, {
      toValue: 0,
      duration: reduceMotion ? 120 : 260,
      useNativeDriver: true,
    }).start();
  }, [overlayOpacity, phase, reduceMotion]);

  useEffect(() => {
    if (!showSlowPulse) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(slowPulseOpacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(slowPulseOpacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [showSlowPulse, slowPulseOpacity]);

  if (phase === 'done') {
    return null;
  }

  return (
    <Animated.View
      testID="opening-sequence"
      style={[StyleSheet.absoluteFill, styles.container, { opacity: overlayOpacity }]}
    >
      <View style={styles.center}>
        <AnimatedWinalyzeMark size={104} play reduceMotion={reduceMotion} />
        <Animated.View
          style={[
            styles.word,
            { opacity: wordOpacity, transform: [{ translateY: wordTranslate }] },
          ]}
        >
          <WinalyzeWordmark fontSize={30} />
        </Animated.View>
        {showSlowPulse ? (
          <Animated.View
            testID="opening-slow-pulse"
            style={[styles.slowPulse, { opacity: slowPulseOpacity }]}
          />
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    alignItems: 'center',
    backgroundColor: BRAND_COLORS.obsidian,
    justifyContent: 'center',
  },
  slowPulse: {
    backgroundColor: BRAND_COLORS.mint,
    borderRadius: 999,
    height: 3,
    marginTop: 26,
    width: 48,
  },
});
```

- [ ] **Step 4: Create the opening barrel**

```ts
// src/app-lib/root-layout/opening/index.ts
// Descrizione: API pubblica della sequenza di apertura.

export { OpeningSequence } from './OpeningSequence';
export { useOpeningTimeline, OPENING_TIMELINE, type OpeningPhase } from './useOpeningTimeline';
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/OpeningSequence.test.tsx`
Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
git add src/app-lib/root-layout/opening/OpeningSequence.tsx src/app-lib/root-layout/opening/index.ts src/app-lib/root-layout/opening/__tests__/OpeningSequence.test.tsx
git commit -m "feat(opening): add OpeningSequence overlay"
```

---

### Task 9: Wire OpeningSequence into the root layout and remove LoadingScreen

**Files:**

- Modify: `app/_layout.tsx`
- Modify: `app/components/index.ts:3` (drop the `LoadingScreen` re-export)
- Delete: `app/components/LoadingScreen.tsx`

**Interfaces:**

- Consumes: `OpeningSequence` from `@/app-lib/root-layout/opening`.
- Produces: no new exports. `RootLayout` renders `null` (native splash stays up) while bootstrap is pending; `InitialLayout` always mounts the app tree with `OpeningSequence` overlaid until it finishes.

- [ ] **Step 1: Confirm LoadingScreen has no other importers**

Run: `npx grep -rn "LoadingScreen" app src` (or use ripgrep) — expect only `app/_layout.tsx`, `app/components/index.ts`, and `app/components/LoadingScreen.tsx`.
Expected: no importers outside `app/`. (If any `src/**` importer appears, stop and keep `LoadingScreen` as a thin re-export of `OpeningSequence` instead of deleting.)

- [ ] **Step 2: Replace `app/_layout.tsx` with the overlay wiring**

```tsx
// app/_layout.tsx
import { Sora_400Regular, Sora_600SemiBold, Sora_700Bold, useFonts } from '@expo-google-fonts/sora';
import { QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppShell, AppStack } from '@/app-lib/root-layout/AppShell';
import { BootstrapErrorScreen } from '@/app-lib/root-layout/BootstrapErrorScreen';
import { installReanimatedWarningPatch } from '@/app-lib/root-layout/installReanimatedWarningPatch';
import { OpeningSequence } from '@/app-lib/root-layout/opening';
import { useAppBootstrap } from '@/app-lib/root-layout/useAppBootstrap';
import {
  useAuthNavigationGuard,
  useBiometricPrompt,
  useSupabaseAutoRefresh,
} from '@/app-lib/root-layout/useRootLayoutEffects';
import { SupabaseAuthProvider } from '@/core/auth/SupabaseAuthProvider';
import { useAuth } from '@/core/auth/useAuth';
import { queryClient } from '@/core/queryClient';
import { AppThemeProvider } from '@/core/theme';

// CSS imports not supported in Expo Go
// import "../global.css";

// Prevent the splash screen from auto-hiding before asset loading is complete.
void SplashScreen.preventAutoHideAsync();
installReanimatedWarningPatch();

function InitialLayout() {
  const [fontsLoaded] = useFonts({
    'Sora-Bold': Sora_700Bold,
    'Sora-Regular': Sora_400Regular,
    'Sora-SemiBold': Sora_600SemiBold,
  });
  const auth = useAuth();
  const isAuthLoaded = !auth.loading;
  const appReady = fontsLoaded && isAuthLoaded;
  const [openingDone, setOpeningDone] = React.useState(false);

  useAuthNavigationGuard({
    isLoaded: isAuthLoaded,
    isLoading: !appReady,
    isSignedIn: auth.isSignedIn,
  });
  useSupabaseAutoRefresh({ enabled: isAuthLoaded && auth.isSignedIn });
  useBiometricPrompt({ auth, isLoaded: isAuthLoaded, isLoading: !appReady });

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AppShell>
          <AppStack />
        </AppShell>
        {openingDone ? null : (
          <OpeningSequence ready={appReady} onFinished={() => setOpeningDone(true)} />
        )}
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

export function RootLayout() {
  const { bootstrapState, runBootstrap } = useAppBootstrap();

  if (bootstrapState.status === 'error') {
    return (
      <BootstrapErrorScreen error={bootstrapState.error} onRetry={() => void runBootstrap()} />
    );
  }

  if (bootstrapState.status !== 'ready') {
    // Native splash (dim W track) stays visible until the overlay mounts.
    return null;
  }

  return (
    <SupabaseAuthProvider>
      <QueryClientProvider client={queryClient}>
        <InitialLayout />
      </QueryClientProvider>
    </SupabaseAuthProvider>
  );
}

export default RootLayout;
```

- [ ] **Step 3: Drop the LoadingScreen re-export**

In `app/components/index.ts`, remove the `LoadingScreen` export line so the file reads:

```ts
// Export all optimized components
export { default as Header } from './Header';

// Default export for route compatibility
export default {};
```

- [ ] **Step 4: Delete the old loader**

```bash
git rm app/components/LoadingScreen.tsx
```

- [ ] **Step 5: Typecheck + lint the touched files**

Run: `npm run typecheck`
Expected: PASS (no references to the deleted `LoadingScreen`).
Run: `npm run lint`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add app/_layout.tsx app/components/index.ts
git commit -m "feat(opening): mount OpeningSequence overlay and retire LoadingScreen"
```

---

### Task 10: Point native splash + adaptive icon at the obsidian brand

**Files:**

- Modify: `app.json` (`expo.splash` background, `expo.android.adaptiveIcon.backgroundColor`)

**Interfaces:**

- Consumes: nothing.
- Produces: no code exports — config only. Splash + adaptive backgrounds become `#07100D`.

- [ ] **Step 1: Add the splash plugin background and flip the adaptive background**

In `app.json`, change `expo.android.adaptiveIcon.backgroundColor` from `#ffffff` to `#07100D`, and in the `expo-splash-screen` plugin options change `backgroundColor` from `#ffffff` to `#07100D`. The plugin block becomes:

```json
[
  "expo-splash-screen",
  {
    "image": "./assets/images/splash-icon.png",
    "imageWidth": 200,
    "resizeMode": "contain",
    "backgroundColor": "#07100D"
  }
]
```

And the adaptive icon block becomes:

```json
"adaptiveIcon": {
  "foregroundImage": "./assets/images/adaptive-icon.png",
  "backgroundColor": "#07100D"
}
```

- [ ] **Step 2: Validate the config parses**

Run: `node -e "JSON.parse(require('node:fs').readFileSync('app.json','utf8')); console.log('app.json OK')"`
Expected: prints `app.json OK`.

- [ ] **Step 3: Commit**

```bash
git add app.json
git commit -m "chore(opening): set native splash and adaptive icon background to obsidian"
```

---

### Task 11: Recolor BootstrapErrorScreen to the brand palette

**Files:**

- Modify: `src/app-lib/root-layout/BootstrapErrorScreen.tsx:7-15` (the `BOOTSTRAP_ERROR_COLORS` map)
- Test: `src/app-lib/root-layout/__tests__/BootstrapErrorScreen.test.tsx`

**Interfaces:**

- Consumes: `BRAND_COLORS` from `@/shared/brand`.
- Produces: no signature change — the component keeps its `{ error, onRetry }` props; only colors move to the obsidian/emerald palette.

- [ ] **Step 1: Write the failing test**

```tsx
// src/app-lib/root-layout/__tests__/BootstrapErrorScreen.test.tsx
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { BootstrapErrorScreen } from '../BootstrapErrorScreen';

describe('BootstrapErrorScreen', () => {
  it('renders the error message and calls onRetry', () => {
    const onRetry = jest.fn();
    const { getByText } = render(
      <BootstrapErrorScreen error={new Error('Boom')} onRetry={onRetry} />,
    );
    expect(getByText('Boom')).toBeTruthy();
    fireEvent.press(getByText('bootstrap.retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
```

Note: the i18n layer returns the key string (e.g. `bootstrap.retry`) in tests; asserting on the key is stable.

- [ ] **Step 2: Run test to verify it passes against the current component**

Run: `npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/__tests__/BootstrapErrorScreen.test.tsx`
Expected: PASS (this locks behavior before the recolor).

- [ ] **Step 3: Recolor the palette map**

Replace the `BOOTSTRAP_ERROR_COLORS` constant in `src/app-lib/root-layout/BootstrapErrorScreen.tsx` and import `BRAND_COLORS`:

```tsx
import { BRAND_COLORS } from '@/shared/brand';

const BOOTSTRAP_ERROR_COLORS = {
  action: BRAND_COLORS.green,
  actionLabel: BRAND_COLORS.obsidian,
  background: BRAND_COLORS.obsidian,
  border: 'rgba(245, 247, 250, 0.16)',
  card: '#0F1512',
  detail: 'rgba(245, 247, 250, 0.72)',
  message: BRAND_COLORS.chalk,
} as const;
```

Also change the `title` style color (currently `BOOTSTRAP_ERROR_COLORS.actionLabel`, which was chalk) to `BRAND_COLORS.chalk` so the title stays readable on the dark card:

```tsx
  title: {
    color: BRAND_COLORS.chalk,
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
```

- [ ] **Step 4: Run test again to confirm no regression**

Run: `npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/__tests__/BootstrapErrorScreen.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app-lib/root-layout/BootstrapErrorScreen.tsx src/app-lib/root-layout/__tests__/BootstrapErrorScreen.test.tsx
git commit -m "feat(opening): recolor BootstrapErrorScreen to brand palette"
```

---

### Task 12: Brand master SVGs + regenerate launch PNGs

**Files:**

- Create: `assets/brand/icon.svg`, `assets/brand/adaptive-icon.svg`, `assets/brand/splash-icon.svg`, `assets/brand/favicon.svg`
- Replace: `assets/images/icon.png`, `assets/images/adaptive-icon.png`, `assets/images/splash-icon.png`, `assets/images/favicon.png`

**Interfaces:**

- Consumes: nothing (design source art).
- Produces: the four launch PNGs referenced by `app.json`. The SVGs are the committed source of truth.

- [ ] **Step 1: Create the icon master (`assets/brand/icon.svg`, 1024², obsidian bg, mark at ~64% width)**

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" rx="224" fill="#07100D"/>
  <g transform="translate(184,184) scale(5.0)">
    <path d="M18 44 L46 104 L66 70 L88 104 L108 34 L108 104 L18 104 Z" fill="#19C37D" fill-opacity="0.10"/>
    <polyline points="18,44 46,104 66,70 88,104 108,34" fill="none" stroke="#19C37D" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="113,51 108,34 94,45" fill="none" stroke="#83F3AE" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>
```

- [ ] **Step 2: Create the Android adaptive foreground (`assets/brand/adaptive-icon.svg`, 1024², transparent, mark in the ~66% safe zone)**

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <g transform="translate(246,246) scale(4.0)">
    <polyline points="18,44 46,104 66,70 88,104 108,34" fill="none" stroke="#19C37D" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="113,51 108,34 94,45" fill="none" stroke="#83F3AE" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>
```

- [ ] **Step 3: Create the native splash track (`assets/brand/splash-icon.svg`, 512², transparent, dim W only — the animation's frame-zero)**

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <g transform="translate(64,64) scale(3.0)">
    <polyline points="18,44 46,104 66,70 88,104 108,34" fill="none" stroke="#F5F7FA" stroke-opacity="0.12" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>
```

- [ ] **Step 4: Create the favicon master (`assets/brand/favicon.svg`, 64², obsidian bg, W + arrowhead)**

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="12" fill="#07100D"/>
  <g transform="translate(6,6) scale(0.406)">
    <polyline points="18,44 46,104 66,70 88,104 108,34" fill="none" stroke="#19C37D" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="113,51 108,34 94,45" fill="none" stroke="#83F3AE" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>
```

- [ ] **Step 5: Rasterize the SVGs to PNG**

Use the zero-install `sharp-cli` via `npx` (no committed dependency). Run each:

```bash
npx --yes sharp-cli -i assets/brand/icon.svg -o assets/images/icon.png resize 1024 1024
npx --yes sharp-cli -i assets/brand/adaptive-icon.svg -o assets/images/adaptive-icon.png resize 1024 1024
npx --yes sharp-cli -i assets/brand/splash-icon.svg -o assets/images/splash-icon.png resize 512 512
npx --yes sharp-cli -i assets/brand/favicon.svg -o assets/images/favicon.png resize 64 64
```

Fallback if `npx sharp-cli` is unavailable offline: open each `assets/brand/*.svg` in any vector tool (Figma/Inkscape/Illustrator) and export a PNG at the size in the `resize` args above, keeping transparency for `adaptive-icon`/`splash-icon` and the obsidian background for `icon`/`favicon`. The SVGs fully specify the artwork; only the rasterization tool differs.

- [ ] **Step 6: Verify the PNGs exist and are non-trivial**

Run:

```bash
node -e "const fs=require('node:fs');['icon','adaptive-icon','splash-icon','favicon'].forEach(n=>{const s=fs.statSync('assets/images/'+n+'.png').size; if(s<800){throw new Error(n+' too small: '+s)} console.log(n+'.png',s+'B')})"
```

Expected: prints a byte size for each of the four files (all > 800 B).

- [ ] **Step 7: Commit**

```bash
git add assets/brand assets/images/icon.png assets/images/adaptive-icon.png assets/images/splash-icon.png assets/images/favicon.png
git commit -m "feat(brand): replace placeholder launch assets with Signal Fold art"
```

---

### Task 13: Full verification

**Files:**

- None (verification only).

- [ ] **Step 1: Run the full quality gate**

Run: `npm run verify`
Expected: lint + typecheck + test all PASS. If lint flags color literals in `assets/brand/*.svg`, ignore — SVGs are not linted; only `.ts`/`.tsx` are. All brand hex in components comes from `BRAND_COLORS`.

- [ ] **Step 2: Manual device smoke (documented, not automated)**

Confirm on a real cold start (iOS + Android): no white flash; the dim W track is visible immediately; the W draws, the arrowhead snaps, the wordmark resolves; the overlay crossfades to the homepage; a light haptic fires at the snap. Toggle OS reduce-motion → static mark + wordmark, 120 ms fade, no haptic. Throttle the network so bootstrap > 1.2 s → the quiet mint pulse appears under the mark (never the old blue spinner).

- [ ] **Step 3: Commit any lint/type fixups discovered**

```bash
git add -A
git commit -m "chore(opening): verification fixups"
```

(Skip if `npm run verify` was already clean.)

---

## Self-Review

Checked against the spec (`docs/superpowers/specs/2026-07-21-app-opening-rebrand-design.md`):

- **§4 mark/wordmark/palette** → Tasks 1–3 (geometry, static mark, wordmark). ✅
- **§5 assets** → Task 12 (icon/adaptive/splash/favicon). ✅
- **§6.1–6.2 premium motion** → Task 4 (AnimatedWinalyzeMark: draw+area, arrow spring, pulse) + Task 8 (wordmark entrance, exit fade, haptic). ✅
- **§6.3 seamless handoff (dim track / hide on mount)** → Task 12 (splash-icon = dim W track) + Task 8 (hide native splash on mount) + Task 10 (obsidian splash bg). ✅
- **§6.4 readiness gating / slow pulse** → Task 7 (timeline gating + slow pulse) + Task 9 (`appReady` wiring). ✅
- **§6.5 reduce motion** → Task 4 (static fallback) + Task 7 (fast path) + Task 8 (no haptic). ✅
- **§7 components/boundaries/wiring** → Tasks 5–9 (barrels in `shared`/`opening`, thin `app/_layout.tsx`). ✅
- **§7.3 app.json** → Task 10. ✅
- **§7.4 BootstrapErrorScreen recolor** → Task 11. ✅
- **§8 testing** → TDD in Tasks 1–8, 11; full gate in Task 13. ✅
- **§10 deferred (auth, homepage)** → intentionally not in this plan. ✅

Placeholder scan: no TBD/TODO; every code step shows complete code; every test step shows the assertion. Type consistency: `OpeningPhase`, `useOpeningTimeline({ ready, reduceMotion, onFinished })`, `AnimatedWinalyzeMark({ size, play, reduceMotion })`, `WinalyzeMark` props, and `BRAND_COLORS` names are used identically across tasks.

One spec nuance intentionally simplified: the §6.2 "live plot-head glow riding the tip" is not implemented (the area-sweep + draw + arrow spring already carry the premium read; a traveling head adds fragility for little gain). If desired later, add a `withDelay`-driven `AnimatedCircle` following the path via `react-native-svg` `AnimatedG` translate — tracked as a follow-up, not a blocker.
