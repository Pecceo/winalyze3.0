# WinAlyze Decision Channel Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current loader and Signal Fold assets with the approved Decision Channel Refined identity, a 3-mode launch sequence, and a route-safe native-to-React handoff.

**Architecture:** A persistent root overlay owns one Reanimated narrative playhead and one exit value while the application mounts below it. Pure timing, persistence, motion-preference, authentication-routing, and lifecycle modules determine when the overlay starts, holds, and exits; fixed SVG primitives render the story without interpolating path strings. Supabase session/biometric readiness is separated from profile loading so a slow profile cannot delay the handoff.

**Tech Stack:** Expo SDK `~54.0.35`, React Native `0.81.5`, React `19.1.0`, Expo Router `~6.0.24`, Reanimated `~4.1.1`, React Native SVG `15.12.1`, AsyncStorage `^2.2.0`, Jest 29 with `jest-expo`, Maestro, Android Gradle.

## Global Constraints

- Canonical mark viewBox is `0 0 160 100`; its two resolved paths must be byte-for-byte equal to `docs/superpowers/specs/assets/2026-07-21-decision-channel-refined.svg`.
- The decision mass must use the approved 11.7-unit terminal taper: `M84 45 L102 70 L129.2 29.2 L127 27.8 L145 14 L141.3 36.4 L139.1 35 L110 89 L96 89 L93 84 L77 57 Z`.
- Palette is fixed: Absolute Black `#030604`, Obsidian `#07100D`, Win Green `#19C37D`, Signal Lime `#B8F35A`, Chalk `#F5F7FA`, Chalk 62 `rgba(245,247,250,0.62)`, Chalk 12 `rgba(245,247,250,0.12)`.
- Wordmark is exactly `WinAlyze` in `Sora-SemiBold`, entirely Chalk. Payoff is exactly `L’analisi prima della giocata.` in `Sora-Regular`.
- Full active duration is at most `3780 ms`: story/hold ends at `3470 ms`, then exit lasts `310 ms`; intentional silence is `1820–2000 ms`.
- Compact duration is exactly `1350 ms`: story/hold ends at `1020 ms`, then exit lasts `330 ms`; it omits target, football seams, trajectories, value gap, payoff, and narrative silence.
- Reduced Motion active duration is `440 ms`: mark `120 ms`, wordmark `140 ms`, exit `180 ms`; it has no travel, scan, trail, luminance pulse, scale, translation, or haptic.
- A Full story is selected only when the stored value differs from `decision-channel-refined-v1`; storage read failure or timeout falls back to Compact.
- Motion and storage mode are tri-state and must both resolve before a timeline starts. Motion-query failure or timeout falls back to Reduced Motion.
- The resolved mark is always two filled paths of one color. No negative arrow channel, separate arrowhead, chevron, area chart, gradient, permanent glow, spring, bounce, overshoot, haptic, or frame-by-frame SVG `d` generation is permitted.
- The active scene budget is at most 24 SVG nodes and 10 simultaneously animated properties; the UI thread owns the playhead and exit progress.
- The route can exit only after bootstrap, font resolution (Sora success or a logged terminal fallback), opening mode, motion preference, navigation auth, observed route settlement, and one rendered destination frame are ready.
- `navigationAuthReady` excludes profile loading and is true only when the session and biometric preferences for the same session subject have resolved.
- The native splash and the first React frame are both `#030604`; `SplashScreen.hideAsync()` is idempotent and runs only after the black React frame has laid out, with an error-screen fallback through the same one-shot helper.
- The final lockup exposes one accessibility element labeled `WinAlyze`; narrative primitives and payoff do not create extra announcements.
- No new runtime dependency is required. Raster exports use pinned one-shot `sharp-cli@5.2.0`; do not add it to application dependencies.
- Preserve unrelated local changes and the existing auth/homepage layout and copy. Do not run `expo prebuild --clean`.

---

## File Structure

### Create

- `src/app-lib/root-layout/authNavigation.ts` — pure auth-route decision contract.
- `src/app-lib/root-layout/InitialLayout.tsx` — mounted application subtree and readiness bridge.
- `src/app-lib/root-layout/useDestinationFrameReady.ts` — observed-route frame gate.
- `src/app-lib/root-layout/__tests__/authNavigation.test.ts`
- `src/app-lib/root-layout/__tests__/useAuthNavigationGuard.test.tsx`
- `src/app-lib/root-layout/__tests__/useDestinationFrameReady.test.tsx`
- `src/app-lib/root-layout/__tests__/AppShell.statusBar.test.tsx`
- `src/app-lib/root-layout/__tests__/InitialLayout.test.tsx`
- `src/app-lib/root-layout/__tests__/useAppBootstrap.test.tsx`
- `src/core/auth/__tests__/SupabaseAuthProvider.navigationReady.spec.tsx`
- `app/__tests__/index.route.test.tsx`
- `src/app-lib/root-layout/opening/launchTypes.ts` — shared launch types only.
- `src/app-lib/root-layout/opening/launchTimings.ts` — exact windows, easing tuples, and pure phase lookup.
- `src/app-lib/root-layout/opening/launchMachine.ts` — pure lifecycle reducer.
- `src/app-lib/root-layout/opening/launchGeometry.ts` — fixed scene paths and precalculated lengths.
- `src/app-lib/root-layout/opening/useOpeningMode.ts` — versioned Full/Compact persistence.
- `src/app-lib/root-layout/opening/openingSplash.ts` — one-shot native splash hide.
- `src/app-lib/root-layout/opening/AnimatedDataSequence.tsx`
- `src/app-lib/root-layout/opening/AnimatedWinalyzeMark.tsx`
- `src/app-lib/root-layout/opening/AnimatedWordmark.tsx`
- `src/app-lib/root-layout/opening/LaunchAnimationScreen.tsx`
- `src/app-lib/root-layout/opening/LaunchCoordinator.tsx`
- `src/app-lib/root-layout/opening/index.ts`
- Focused tests for every opening module under `src/app-lib/root-layout/opening/__tests__/`.
- `src/modules/auth/__tests__/AuthShell.brand.test.tsx`
- `src/app-lib/root-layout/opening/__tests__/nativeLaunchConfig.test.ts`
- `assets/brand/decision-channel-icon.svg`
- `assets/brand/decision-channel-adaptive-foreground.svg`
- `assets/brand/decision-channel-favicon-optical.svg`
- `.maestro/p0-00-app-opening.yml`

### Modify

- `scripts/module-runner.js`
- `src/shared/brand/markGeometry.ts`
- `src/shared/brand/WinalyzeMark.tsx`
- `src/shared/brand/WinalyzeWordmark.tsx`
- `src/shared/brand/index.ts`
- `src/shared/brand/__tests__/markGeometry.test.ts`
- `src/shared/brand/__tests__/WinalyzeMark.test.tsx`
- `src/shared/brand/__tests__/WinalyzeWordmark.test.tsx`
- `src/app-lib/root-layout/opening/useReducedMotionPreference.ts`
- `src/app-lib/root-layout/opening/__tests__/useReducedMotionPreference.test.tsx`
- `src/app-lib/root-layout/useRootLayoutEffects.ts`
- `src/app-lib/root-layout/AppShell.tsx`
- `src/app-lib/root-layout/useAppBootstrap.ts`
- `src/app-lib/root-layout/BootstrapErrorScreen.tsx`
- `src/core/auth/SupabaseAuthProvider.tsx`
- `app/_layout.tsx`
- `app/index.tsx`
- `src/modules/auth/components/AuthShell.tsx`
- `src/modules/homepage/home/components/HomeHeader.tsx`
- `src/modules/homepage/home/__tests__/HomeHeader.test.tsx`
- `src/shared/assets/images.ts`
- `app/components/index.ts`
- `app.json`
- `android/app/src/main/res/values/colors.xml`
- `android/app/src/main/res/values/styles.xml`
- `android/app/src/main/res/drawable/ic_launcher_background.xml`
- Android launcher resources regenerated by Expo prebuild.

### Delete after their consumers are gone

- `src/shared/brand/AnimatedWinalyzeMark.tsx`
- `src/shared/brand/__tests__/AnimatedWinalyzeMark.test.tsx`
- `app/components/LoadingScreen.tsx`
- `assets/images/winalyze-logo.png`
- `assets/images/splash-icon.png`
- `android/app/src/main/res/drawable-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/splashscreen_logo.png`

## Dependency Order

`Task 2 → Task 6`; `Task 3 + Task 4 → Task 7`; `Task 5 → Task 7`; `Task 2 → Task 8`; all implementation tasks precede Tasks 9–10. Tasks 2–5 are independently reviewable, but execute and commit them in the order below so every checkpoint has a deterministic test command.

---

### Task 1: Register the App-Opening Verification Bundle

**Files:**

- Modify: `scripts/module-runner.js:90`

**Interfaces:**

- Consumes: existing `generatedTypecheck()` and `jestTask()` helpers.
- Produces: `npm run module:verify -- app-opening` as the focused gate used by all later tasks.

- [ ] **Step 1: Confirm the current focused baseline**

Run:

```powershell
npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__ src/app-lib/root-layout/opening/__tests__
```

Expected: `5` suites and `15` tests pass before the obsolete tests are rewritten. Record any pre-existing warning separately; do not modify unrelated worktrees.

- [ ] **Step 2: Add the module definition**

Insert this entry at the start of `MODULES`:

```js
'app-opening': {
  eslint: {
    args: [
      'app/_layout.tsx',
      'app/index.tsx',
      'src/app-lib/root-layout/**/*.{ts,tsx}',
      'src/core/auth/SupabaseAuthProvider.tsx',
      'src/shared/brand/**/*.{ts,tsx}',
      'src/modules/auth/components/AuthShell.tsx',
      'src/modules/homepage/home/components/HomeHeader.tsx',
    ],
  },
  typecheck: generatedTypecheck([
    'app/_layout.tsx',
    'app/index.tsx',
    'src/app-lib/root-layout/**/*',
    'src/core/auth/SupabaseAuthProvider.tsx',
    'src/shared/brand/**/*',
    'src/modules/auth/components/AuthShell.tsx',
    'src/modules/homepage/home/components/HomeHeader.tsx',
  ]),
  jest: jestTask({
    scope: 'src/app-lib/root-layout',
    testPathPattern:
      '(?:app/__tests__/index\\.route|src/shared/brand/__tests__|src/app-lib/root-layout/(?:__tests__|opening/__tests__)|src/core/auth/__tests__/SupabaseAuthProvider\\.navigationReady|src/modules/auth/__tests__/AuthShell\\.brand|src/modules/homepage/home/__tests__/HomeHeader)',
  }),
},
```

- [ ] **Step 3: Verify registration**

Run:

```powershell
npm run module:list
npm run module:test -- app-opening
```

Expected: `app-opening` appears in the list and the current focused baseline exits `0`.

- [ ] **Step 4: Commit the harness**

```powershell
git add scripts/module-runner.js
git commit -m "test(opening): register focused verification bundle"
```

---

### Task 2: Replace Signal Fold with the Canonical Static Identity

**Files:**

- Modify: `src/shared/brand/markGeometry.ts`
- Modify: `src/shared/brand/WinalyzeMark.tsx`
- Modify: `src/shared/brand/WinalyzeWordmark.tsx`
- Modify: `src/shared/brand/index.ts`
- Modify: `src/shared/brand/__tests__/markGeometry.test.ts`
- Modify: `src/shared/brand/__tests__/WinalyzeMark.test.tsx`
- Modify: `src/shared/brand/__tests__/WinalyzeWordmark.test.tsx`
- Delete: `src/shared/brand/AnimatedWinalyzeMark.tsx`
- Delete: `src/shared/brand/__tests__/AnimatedWinalyzeMark.test.tsx`

**Interfaces:**

- Consumes: approved SVG master.
- Produces: `MODEL_PATH`, `DECISION_PATH`, `MARK_VIEW_BOX`, `MARK_ASPECT_RATIO`, `BRAND_COLORS`, `WinalyzeMark`, and `WinalyzeWordmark` for Tasks 5 and 7.

- [ ] **Step 1: Replace the geometry tests with canonical assertions**

Use these exact expectations in `markGeometry.test.ts`:

```ts
import fs from 'node:fs';
import path from 'node:path';

import {
  BRAND_COLORS,
  DECISION_PATH,
  MARK_ASPECT_RATIO,
  MARK_VIEW_BOX,
  MODEL_PATH,
} from '../markGeometry';

describe('Decision Channel geometry', () => {
  it('locks the approved V3 master', () => {
    expect(MARK_VIEW_BOX).toBe('0 0 160 100');
    expect(MARK_ASPECT_RATIO).toBe(1.6);
    expect(MODEL_PATH).toBe('M17 38 L31 34 L48 68 L68 40 L80 43 L53 88 L39 89 L36 84 Z');
    expect(DECISION_PATH).toBe(
      'M84 45 L102 70 L129.2 29.2 L127 27.8 L145 14 L141.3 36.4 L139.1 35 L110 89 L96 89 L93 84 L77 57 Z',
    );
  });

  it('matches the versioned SVG source', () => {
    const svg = fs.readFileSync(
      path.resolve(
        process.cwd(),
        'docs/superpowers/specs/assets/2026-07-21-decision-channel-refined.svg',
      ),
      'utf8',
    );
    expect(svg).toContain(`d="${MODEL_PATH}"`);
    expect(svg).toContain(`d="${DECISION_PATH}"`);
  });

  it('exposes only the approved palette', () => {
    expect(BRAND_COLORS).toEqual({
      absoluteBlack: '#030604',
      obsidian: '#07100D',
      winGreen: '#19C37D',
      signalLime: '#B8F35A',
      chalk: '#F5F7FA',
      chalk62: 'rgba(245,247,250,0.62)',
      chalk12: 'rgba(245,247,250,0.12)',
    });
  });
});
```

- [ ] **Step 2: Write failing component tests**

In `WinalyzeMark.test.tsx`, assert exactly two authored `Path` nodes, identical fills, the 1.6 aspect ratio, and absence of `Polyline`, `Circle`, `ClipPath`, and `G`. In `WinalyzeWordmark.test.tsx`, assert one text node with children exactly `WinAlyze`, `Sora-SemiBold`, and uniform Chalk color.

```tsx
const rendered = render(<WinalyzeMark width={160} testID="mark" />);
const paths = rendered.UNSAFE_getAllByType(Path);
expect(paths.map((node) => node.props.d)).toEqual([MODEL_PATH, DECISION_PATH]);
expect(paths.every((node) => node.props.fill === BRAND_COLORS.winGreen)).toBe(true);
expect(rendered.UNSAFE_queryAllByType(Polyline)).toHaveLength(0);
expect(rendered.getByTestId('mark').props.width).toBe(160);
expect(rendered.getByTestId('mark').props.height).toBe(100);

const wordmark = render(<WinalyzeWordmark testID="wordmark" />).getByTestId('wordmark');
expect(wordmark.props.children).toBe('WinAlyze');
expect(StyleSheet.flatten(wordmark.props.style)).toEqual(
  expect.objectContaining({ color: BRAND_COLORS.chalk, fontFamily: 'Sora-SemiBold' }),
);
```

- [ ] **Step 3: Run the tests and observe the intended failure**

Run:

```powershell
npx jest --config jest.config.cjs --runInBand src/shared/brand/__tests__/markGeometry.test.ts src/shared/brand/__tests__/WinalyzeMark.test.tsx src/shared/brand/__tests__/WinalyzeWordmark.test.tsx
```

Expected: failures mention the old `128` viewBox, missing mass paths, separate arrow/area primitives, and the green nested `A`.

- [ ] **Step 4: Replace the static brand implementation**

`markGeometry.ts` must contain these exports and no Victory Draw helpers:

```ts
export const MARK_VIEW_BOX = '0 0 160 100';
export const MARK_ASPECT_RATIO = 1.6;

export const MODEL_PATH = 'M17 38 L31 34 L48 68 L68 40 L80 43 L53 88 L39 89 L36 84 Z';
export const DECISION_PATH =
  'M84 45 L102 70 L129.2 29.2 L127 27.8 L145 14 L141.3 36.4 L139.1 35 L110 89 L96 89 L93 84 L77 57 Z';

export const BRAND_COLORS = {
  absoluteBlack: '#030604',
  obsidian: '#07100D',
  winGreen: '#19C37D',
  signalLime: '#B8F35A',
  chalk: '#F5F7FA',
  chalk62: 'rgba(245,247,250,0.62)',
  chalk12: 'rgba(245,247,250,0.12)',
} as const;
```

`WinalyzeMark.tsx` must expose this exact static contract:

```tsx
export type WinalyzeMarkProps = {
  width?: number;
  color?: string;
  accessible?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

export function WinalyzeMark({
  width = 128,
  color = BRAND_COLORS.winGreen,
  accessible = false,
  accessibilityLabel = 'WinAlyze',
  testID,
}: WinalyzeMarkProps) {
  return (
    <Svg
      width={width}
      height={width / MARK_ASPECT_RATIO}
      viewBox={MARK_VIEW_BOX}
      accessible={accessible}
      accessibilityRole={accessible ? 'image' : undefined}
      accessibilityLabel={accessible ? accessibilityLabel : undefined}
      testID={testID}
    >
      <Path d={MODEL_PATH} fill={color} testID={testID ? `${testID}-model` : undefined} />
      <Path d={DECISION_PATH} fill={color} testID={testID ? `${testID}-decision` : undefined} />
    </Svg>
  );
}
```

`WinalyzeWordmark.tsx` must render one `Text`, remove `accentColor`, and use this style:

```tsx
export type WinalyzeWordmarkProps = {
  fontSize?: number;
  color?: string;
  accessible?: boolean;
  style?: StyleProp<TextStyle>;
  testID?: string;
};

export function WinalyzeWordmark({
  fontSize = 30,
  color = BRAND_COLORS.chalk,
  accessible = true,
  style,
  testID,
}: WinalyzeWordmarkProps) {
  return (
    <Text
      testID={testID}
      accessible={accessible}
      allowFontScaling={false}
      style={[styles.word, { color, fontSize }, style]}
    >
      WinAlyze
    </Text>
  );
}

const styles = StyleSheet.create({
  word: { fontFamily: 'Sora-SemiBold', letterSpacing: -0.4 },
});
```

Update `index.ts` to export only the new constants and static components. Delete the shared animated component and its obsolete test; the opening-specific replacement arrives in Task 6.

- [ ] **Step 5: Verify the static identity**

Run the focused Jest command from Step 3, then:

```powershell
npm run module:lint -- app-opening
npm run module:typecheck -- app-opening
```

Expected: all static identity tests pass; lint and typecheck exit `0`; `rg "AREA_PATH|ARROW_POINTS|Victory Draw|#83F3AE" src/shared/brand` returns no match.

- [ ] **Step 6: Commit the identity primitive**

```powershell
git add -- src/shared/brand/markGeometry.ts src/shared/brand/WinalyzeMark.tsx src/shared/brand/WinalyzeWordmark.tsx src/shared/brand/index.ts src/shared/brand/AnimatedWinalyzeMark.tsx src/shared/brand/__tests__/markGeometry.test.ts src/shared/brand/__tests__/WinalyzeMark.test.tsx src/shared/brand/__tests__/WinalyzeWordmark.test.tsx src/shared/brand/__tests__/AnimatedWinalyzeMark.test.tsx
git commit -m "feat(brand): install Decision Channel identity"
```

---

### Task 3: Resolve Full/Compact Persistence and Reduced Motion Safely

**Files:**

- Create: `src/app-lib/root-layout/opening/launchTypes.ts`
- Create: `src/app-lib/root-layout/opening/useOpeningMode.ts`
- Create: `src/app-lib/root-layout/opening/__tests__/useOpeningMode.test.tsx`
- Modify: `src/app-lib/root-layout/opening/useReducedMotionPreference.ts`
- Modify: `src/app-lib/root-layout/opening/__tests__/useReducedMotionPreference.test.tsx`

**Interfaces:**

- Consumes: global AsyncStorage Jest mock and `AccessibilityInfo`.
- Produces: `OpeningMode`, `PlaybackMode`, `useOpeningMode()`, and `useReducedMotionPreference()` for the coordinator.

- [ ] **Step 1: Define shared types**

Create `launchTypes.ts`:

```ts
export type OpeningMode = 'full' | 'compact';
export type PlaybackMode = OpeningMode | 'reduced';

export type Resolution<T> = { resolved: false; value: null } | { resolved: true; value: T };
```

- [ ] **Step 2: Write persistence tests first**

The hook probe must expose `resolved`, `mode`, and a button that calls `markFullStoryCompleted()`. Cover these exact cases:

```ts
expect(resolveStoredOpeningMode(null)).toBe('full');
expect(resolveStoredOpeningMode('older-story')).toBe('full');
expect(resolveStoredOpeningMode(OPENING_STORY_VERSION)).toBe('compact');
```

Mock `AsyncStorage.getItem` rejection and an unresolved promise; both must resolve to Compact after `OPENING_RESOLUTION_TIMEOUT_MS`. Verify `setItem` is never called on unmount or before the completion method, and is called exactly once with:

```ts
expect(AsyncStorage.setItem).toHaveBeenCalledWith(
  'winalyze.opening.story',
  'decision-channel-refined-v1',
);
```

- [ ] **Step 3: Expand the motion-preference tests**

Use fake timers and restore local spies after every test:

```ts
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});
```

Cover initial `{ resolved: false, reduceMotion: true }`, resolved `true`, resolved `false`, rejection, `250 ms` timeout, a live `reduceMotionChanged` event, listener removal, and no state update from a late promise after unmount.

- [ ] **Step 4: Run tests to verify they fail**

```powershell
npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/useOpeningMode.test.tsx src/app-lib/root-layout/opening/__tests__/useReducedMotionPreference.test.tsx
```

Expected: `useOpeningMode` is missing and the existing motion hook returns a boolean that starts at `false`.

- [ ] **Step 5: Implement versioned persistence**

Create `useOpeningMode.ts` with this complete implementation:

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

import { logger } from '@/core/logger/logger';

import type { OpeningMode } from './launchTypes';

export const OPENING_STORY_VERSION = 'decision-channel-refined-v1';
export const OPENING_STORAGE_KEY = 'winalyze.opening.story';
export const OPENING_RESOLUTION_TIMEOUT_MS = 250;

export type OpeningModeResult = {
  resolved: boolean;
  mode: OpeningMode | null;
  markFullStoryCompleted: () => Promise<void>;
};

export function resolveStoredOpeningMode(value: string | null): OpeningMode {
  return value === OPENING_STORY_VERSION ? 'compact' : 'full';
}

export function useOpeningMode(): OpeningModeResult {
  const [resolution, setResolution] = useState<{
    resolved: boolean;
    mode: OpeningMode | null;
  }>({ resolved: false, mode: null });
  const persistedRef = useRef(false);

  useEffect(() => {
    let active = true;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(
        () => reject(new Error('opening:storage_timeout')),
        OPENING_RESOLUTION_TIMEOUT_MS,
      );
    });

    void Promise.race([AsyncStorage.getItem(OPENING_STORAGE_KEY), timeout])
      .then((value) => {
        if (active) {
          setResolution({ resolved: true, mode: resolveStoredOpeningMode(value) });
        }
      })
      .catch((error) => {
        logger.warn('opening.persistence.read_failed', { error });
        if (active) {
          setResolution({ resolved: true, mode: 'compact' });
        }
      })
      .finally(() => {
        if (timeoutId) clearTimeout(timeoutId);
      });

    return () => {
      active = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  const markFullStoryCompleted = useCallback(async () => {
    if (persistedRef.current) return;
    persistedRef.current = true;
    try {
      await AsyncStorage.setItem(OPENING_STORAGE_KEY, OPENING_STORY_VERSION);
    } catch (error) {
      persistedRef.current = false;
      logger.warn('opening.persistence.write_failed', { error });
    }
  }, []);

  return { ...resolution, markFullStoryCompleted };
}
```

- [ ] **Step 6: Implement the tri-state motion hook**

Replace `useReducedMotionPreference.ts` with this complete implementation:

```ts
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export const REDUCE_MOTION_RESOLUTION_TIMEOUT_MS = 250;

export type ReducedMotionPreference = {
  resolved: boolean;
  reduceMotion: boolean;
};

const INITIAL_PREFERENCE: ReducedMotionPreference = {
  resolved: false,
  reduceMotion: true,
};

export function useReducedMotionPreference(): ReducedMotionPreference {
  const [preference, setPreference] = useState(INITIAL_PREFERENCE);

  useEffect(() => {
    let active = true;
    let liveVersion = 0;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      liveVersion += 1;
      if (timeoutId) clearTimeout(timeoutId);
      if (active) setPreference({ resolved: true, reduceMotion: value });
    });

    const initialVersion = liveVersion;
    const timeout = new Promise<boolean>((resolve) => {
      timeoutId = setTimeout(() => resolve(true), REDUCE_MOTION_RESOLUTION_TIMEOUT_MS);
    });

    void Promise.race([AccessibilityInfo.isReduceMotionEnabled().catch(() => true), timeout]).then(
      (value) => {
        if (timeoutId) clearTimeout(timeoutId);
        if (active && liveVersion === initialVersion) {
          setPreference({ resolved: true, reduceMotion: value });
        }
      },
    );

    return () => {
      active = false;
      if (timeoutId) clearTimeout(timeoutId);
      subscription.remove();
    };
  }, []);

  return preference;
}
```

- [ ] **Step 7: Verify and commit**

Run the command from Step 4 and `npm run module:typecheck -- app-opening`. Expected: all mode and motion tests pass with no open handles.

```powershell
git add -- src/app-lib/root-layout/opening/launchTypes.ts src/app-lib/root-layout/opening/useOpeningMode.ts src/app-lib/root-layout/opening/useReducedMotionPreference.ts src/app-lib/root-layout/opening/__tests__/useOpeningMode.test.tsx src/app-lib/root-layout/opening/__tests__/useReducedMotionPreference.test.tsx
git commit -m "feat(opening): resolve launch mode and motion preference"
```

---

### Task 4: Encode the Exact Timelines and Lifecycle Reducer

**Files:**

- Create: `src/app-lib/root-layout/opening/launchTimings.ts`
- Create: `src/app-lib/root-layout/opening/launchMachine.ts`
- Create: `src/app-lib/root-layout/opening/__tests__/launchTimings.test.ts`
- Create: `src/app-lib/root-layout/opening/__tests__/launchMachine.test.ts`

**Interfaces:**

- Consumes: `OpeningMode` and `PlaybackMode` from Task 3.
- Produces: fixed timing definitions and `launchMachineReducer()` for Tasks 5–6.

- [ ] **Step 1: Write timing contract tests**

Assert the exact values below, including the 180 ms silence and separated story/exit durations:

```ts
expect(LAUNCH_TIMINGS.full.storyEndMs).toBe(3470);
expect(LAUNCH_TIMINGS.full.brandGateMs).toBe(2780);
expect(LAUNCH_TIMINGS.full.exitMs).toBe(310);
expect(LAUNCH_TIMINGS.full.totalMs).toBe(3780);
expect(LAUNCH_TIMINGS.full.windows.silence).toEqual([1820, 2000]);
expect(LAUNCH_TIMINGS.compact.storyEndMs).toBe(1020);
expect(LAUNCH_TIMINGS.compact.brandGateMs).toBe(640);
expect(LAUNCH_TIMINGS.compact.exitMs).toBe(330);
expect(LAUNCH_TIMINGS.compact.totalMs).toBe(1350);
expect(LAUNCH_TIMINGS.reduced.storyEndMs).toBe(260);
expect(LAUNCH_TIMINGS.reduced.brandGateMs).toBe(120);
expect(LAUNCH_TIMINGS.reduced.exitMs).toBe(180);
expect(LAUNCH_TIMINGS.reduced.totalMs).toBe(440);
```

Also assert `phaseAt('full', 1819) === 'collapse'`, `phaseAt('full', 1820) === 'silence'`, `phaseAt('full', 2000) === 'monogram'`, negative values map to `idle`, and values at/after `totalMs` map to `completed`.

- [ ] **Step 2: Write reducer tests**

Cover mode/motion resolution in either order, no `START` before both resolve, early `APP_READY`, late `APP_READY`, story hold, exit, exactly one completed transition, mid-story and mid-exit `REDUCE_MOTION_ENABLED`, `ERROR`, and `CANCEL`.

```ts
let state = INITIAL_LAUNCH_MACHINE_STATE;
state = launchMachineReducer(state, { type: 'RESOLVE_MODE', mode: 'full' });
state = launchMachineReducer(state, { type: 'RESOLVE_MOTION', reduceMotion: false });
state = launchMachineReducer(state, { type: 'START' });
state = launchMachineReducer(state, { type: 'APP_READY', ready: true });
state = launchMachineReducer(state, { type: 'STORY_FINISHED' });
expect(state.lifecycle).toBe('exiting');
state = launchMachineReducer(state, { type: 'EXIT_FINISHED' });
expect(state.lifecycle).toBe('completed');

const stateBeforeStoryEnd: LaunchMachineState = {
  lifecycle: 'playing',
  openingMode: 'full',
  playbackMode: 'full',
  motionResolved: true,
  appReady: true,
  storyFinished: false,
  error: null,
};
const reduced = launchMachineReducer(stateBeforeStoryEnd, {
  type: 'REDUCE_MOTION_ENABLED',
});
expect(reduced).toMatchObject({
  lifecycle: 'playing',
  playbackMode: 'reduced',
  storyFinished: false,
});

const stateDuringExit: LaunchMachineState = {
  ...stateBeforeStoryEnd,
  lifecycle: 'exiting',
  storyFinished: true,
};
const reducedExit = launchMachineReducer(stateDuringExit, {
  type: 'REDUCE_MOTION_ENABLED',
});
expect(reducedExit).toMatchObject({
  lifecycle: 'exiting',
  playbackMode: 'reduced',
  storyFinished: true,
});
```

- [ ] **Step 3: Run the new tests and observe missing modules**

```powershell
npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/launchTimings.test.ts src/app-lib/root-layout/opening/__tests__/launchMachine.test.ts
```

Expected: both suites fail because the modules do not exist.

- [ ] **Step 4: Implement the timing table**

Create `launchTimings.ts` with this complete implementation:

```ts
import type { PlaybackMode } from './launchTypes';

export type LaunchNarrativePhase =
  | 'idle'
  | 'signal'
  | 'analysis'
  | 'collapse'
  | 'silence'
  | 'monogram'
  | 'brand'
  | 'hold'
  | 'exit'
  | 'completed';

export const LAUNCH_EASING = {
  detection: [0.2, 0.7, 0.2, 1],
  analysis: [0.55, 0, 0.2, 1],
  collapse: [0.7, 0, 0.3, 1],
  mark: [0.33, 0, 0.15, 1],
  fade: [0.4, 0, 0.2, 1],
} as const;

export const LAUNCH_TIMINGS = {
  full: {
    storyEndMs: 3470,
    brandGateMs: 2780,
    exitMs: 310,
    totalMs: 3780,
    windows: {
      idle: [0, 80],
      signal: [80, 450],
      analysis: [450, 1560],
      collapse: [1560, 1820],
      silence: [1820, 2000],
      monogram: [2000, 2780],
      brand: [2780, 3250],
      hold: [3250, 3470],
    },
  },
  compact: {
    storyEndMs: 1020,
    brandGateMs: 640,
    exitMs: 330,
    totalMs: 1350,
    windows: {
      signal: [0, 120],
      monogram: [100, 640],
      brand: [640, 880],
      hold: [880, 1020],
    },
  },
  reduced: {
    storyEndMs: 260,
    brandGateMs: 120,
    exitMs: 180,
    totalMs: 440,
    windows: { monogram: [0, 120], brand: [120, 260] },
  },
} as const;

export function phaseAt(mode: PlaybackMode, elapsedMs: number): LaunchNarrativePhase {
  if (elapsedMs < 0) return 'idle';

  const value = elapsedMs;
  const timing = LAUNCH_TIMINGS[mode];
  if (value >= timing.totalMs) return 'completed';
  if (value >= timing.storyEndMs) return 'exit';

  if (mode === 'reduced') {
    return value < 120 ? 'monogram' : 'brand';
  }

  if (mode === 'compact') {
    if (value < 100) return 'signal';
    if (value < 640) return 'monogram';
    if (value < 880) return 'brand';
    return 'hold';
  }

  if (value < 80) return 'idle';
  if (value < 450) return 'signal';
  if (value < 1560) return 'analysis';
  if (value < 1820) return 'collapse';
  if (value < 2000) return 'silence';
  if (value < 2780) return 'monogram';
  if (value < 3250) return 'brand';
  return 'hold';
}
```

- [ ] **Step 5: Implement the reducer**

Create `launchMachine.ts` with these exact public types and reducer body:

```ts
import type { OpeningMode, PlaybackMode } from './launchTypes';

export type LaunchLifecycle =
  | 'resolving'
  | 'playing'
  | 'holding'
  | 'exiting'
  | 'completed'
  | 'error'
  | 'cancelled';

export type LaunchMachineState = {
  lifecycle: LaunchLifecycle;
  openingMode: OpeningMode | null;
  playbackMode: PlaybackMode | null;
  motionResolved: boolean;
  appReady: boolean;
  storyFinished: boolean;
  error: unknown | null;
};

export type LaunchMachineEvent =
  | { type: 'RESOLVE_MODE'; mode: OpeningMode }
  | { type: 'RESOLVE_MOTION'; reduceMotion: boolean }
  | { type: 'START' }
  | { type: 'APP_READY'; ready: boolean }
  | { type: 'STORY_FINISHED' }
  | { type: 'REDUCE_MOTION_ENABLED' }
  | { type: 'EXIT_FINISHED' }
  | { type: 'ERROR'; error: unknown }
  | { type: 'CANCEL' };

export const INITIAL_LAUNCH_MACHINE_STATE: LaunchMachineState = {
  lifecycle: 'resolving',
  openingMode: null,
  playbackMode: null,
  motionResolved: false,
  appReady: false,
  storyFinished: false,
  error: null,
};

const isTerminal = (lifecycle: LaunchLifecycle): boolean =>
  lifecycle === 'completed' || lifecycle === 'error' || lifecycle === 'cancelled';

export function launchMachineReducer(
  state: LaunchMachineState,
  event: LaunchMachineEvent,
): LaunchMachineState {
  if (isTerminal(state.lifecycle)) return state;

  switch (event.type) {
    case 'RESOLVE_MODE': {
      if (state.lifecycle !== 'resolving') return state;
      const playbackMode = state.motionResolved
        ? state.playbackMode === 'reduced'
          ? 'reduced'
          : event.mode
        : null;
      return { ...state, openingMode: event.mode, playbackMode };
    }
    case 'RESOLVE_MOTION':
      if (state.lifecycle !== 'resolving') return state;
      return {
        ...state,
        motionResolved: true,
        playbackMode: event.reduceMotion ? 'reduced' : state.openingMode,
      };
    case 'START':
      if (
        state.lifecycle !== 'resolving' ||
        !state.openingMode ||
        !state.playbackMode ||
        !state.motionResolved
      ) {
        return state;
      }
      return { ...state, lifecycle: 'playing' };
    case 'APP_READY':
      if (state.lifecycle === 'exiting') return state;
      if (state.lifecycle === 'holding' && state.storyFinished && event.ready) {
        return { ...state, appReady: true, lifecycle: 'exiting' };
      }
      return { ...state, appReady: event.ready };
    case 'STORY_FINISHED':
      if ((state.lifecycle !== 'playing' && state.lifecycle !== 'holding') || state.storyFinished) {
        return state;
      }
      return {
        ...state,
        lifecycle: state.appReady ? 'exiting' : 'holding',
        storyFinished: true,
      };
    case 'REDUCE_MOTION_ENABLED':
      if (state.lifecycle === 'exiting') {
        return { ...state, playbackMode: 'reduced' };
      }
      if (state.lifecycle !== 'playing' && state.lifecycle !== 'holding') return state;
      return {
        ...state,
        lifecycle: 'playing',
        playbackMode: 'reduced',
        storyFinished: false,
      };
    case 'EXIT_FINISHED':
      return state.lifecycle === 'exiting' ? { ...state, lifecycle: 'completed' } : state;
    case 'ERROR':
      return { ...state, lifecycle: 'error', error: event.error };
    case 'CANCEL':
      return { ...state, lifecycle: 'cancelled' };
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}
```

`STORY_FINISHED` transitions to `exiting` only when `appReady` is already true, otherwise to `holding`. `APP_READY(true)` transitions a finished holding story to `exiting`. During `playing`/`holding`, `REDUCE_MOTION_ENABLED` latches `playbackMode: 'reduced'`, resets `storyFinished` to false, and returns to `playing`; the coordinator then snaps or completes the permitted opacity-only Reduced reveal and dispatches `STORY_FINISHED`. During `exiting`, the same event preserves both `lifecycle: 'exiting'` and `storyFinished: true` while switching the keyed screen to Reduced, so the remaining exit becomes opacity-only. Terminal states ignore later events except that the root remounts a fresh Compact coordinator after an explicit bootstrap retry.

- [ ] **Step 6: Verify and commit**

Run the command from Step 3 and `npm run module:typecheck -- app-opening`. Expected: both suites pass.

```powershell
git add src/app-lib/root-layout/opening/launchTimings.ts src/app-lib/root-layout/opening/launchMachine.ts src/app-lib/root-layout/opening/__tests__/launchTimings.test.ts src/app-lib/root-layout/opening/__tests__/launchMachine.test.ts
git commit -m "feat(opening): define launch timeline and lifecycle"
```

---

### Task 5: Separate Navigation Readiness from Profile Loading

**Files:**

- Create: `src/app-lib/root-layout/authNavigation.ts`
- Create: `src/app-lib/root-layout/useDestinationFrameReady.ts`
- Create: `src/app-lib/root-layout/__tests__/authNavigation.test.ts`
- Create: `src/app-lib/root-layout/__tests__/useAuthNavigationGuard.test.tsx`
- Create: `src/app-lib/root-layout/__tests__/useDestinationFrameReady.test.tsx`
- Create: `src/core/auth/__tests__/SupabaseAuthProvider.navigationReady.spec.tsx`
- Create: `app/__tests__/index.route.test.tsx`
- Modify: `src/app-lib/root-layout/useRootLayoutEffects.ts`
- Modify: `src/core/auth/SupabaseAuthProvider.tsx`
- Modify: `app/index.tsx`

**Interfaces:**

- Consumes: current Supabase session and biometric preference loaders.
- Produces: `navigationAuthReady`, `AuthNavigationGuardState`, a direct root destination, and `destinationFrameReady` for the root coordinator.

- [ ] **Step 1: Write pure routing tests**

Cover these decisions exactly:

```ts
expect(
  resolveAuthRouteDecision({
    navigationAuthReady: false,
    isSignedIn: false,
    segments: [],
  }),
).toEqual({ status: 'waiting' });
expect(
  resolveAuthRouteDecision({
    navigationAuthReady: true,
    isSignedIn: false,
    segments: [],
  }),
).toMatchObject({
  status: 'redirecting',
  target: '/auth/login',
  via: 'index',
});
expect(
  resolveAuthRouteDecision({
    navigationAuthReady: true,
    isSignedIn: true,
    segments: [],
  }),
).toMatchObject({
  status: 'redirecting',
  target: '/homepage/',
  via: 'index',
});
expect(
  resolveAuthRouteDecision({
    navigationAuthReady: true,
    isSignedIn: false,
    segments: ['team', '42'],
  }),
).toMatchObject({
  status: 'redirecting',
  target: '/auth/login',
  via: 'guard',
});
```

Also assert anonymous auth routes, `tempobook`, and the storyboard override settle; authenticated `auth/login` redirects home; `auth/confirm` and `auth/reset-password` settle for either auth state.

- [ ] **Step 2: Write hook and destination-frame tests**

Mock `useRouter`, `useSegments`, `usePathname`, and `useRootNavigationState` locally. Assert no replace before navigation/auth readiness, root decisions do not call `router.replace`, a protected route calls it once, state remains `redirecting` until observed segments/path change, then becomes `settled`. For the frame hook, assert false for waiting/redirecting, false while `renderReady=false`, false immediately after `renderReady` becomes true, true after one `requestAnimationFrame`, reset on route-key change, and cancellation on unmount.

- [ ] **Step 3: Write provider and index tests**

The provider probe must render both legacy `loading` and new `navigationAuthReady`. Cover session pending → false, session `u1` with only the earlier anonymous biometric result → false, biometric preferences resolved specifically for `u1` → true, and session timeout/failure → anonymous readiness after the matching null-subject biometric result. Add two epoch-order tests: a newer `SIGNED_IN(u1)` event must survive a delayed bootstrap timeout/failure, and a newer `SIGNED_OUT` event must survive a delayed successful `getSession(u1)` result. Resolve `getSession()` and biometric preferences for user `u1`, leave the profile `.maybeSingle()` promise unresolved, and assert:

```ts
expect(getByTestId('navigation-ready').props.children).toBe('true');
expect(getByTestId('legacy-loading').props.children).toBe('true');
```

`app/index.tsx` tests must assert `null` while pending, `/auth/login` for anonymous, and `/homepage/` for signed-in users, with no intermediate homepage for anonymous users.

- [ ] **Step 4: Run the focused red tests**

```powershell
npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/__tests__/authNavigation.test.ts src/app-lib/root-layout/__tests__/useAuthNavigationGuard.test.tsx src/app-lib/root-layout/__tests__/useDestinationFrameReady.test.tsx src/core/auth/__tests__/SupabaseAuthProvider.navigationReady.spec.tsx app/__tests__/index.route.test.tsx
```

Expected: the new modules and `navigationAuthReady` are missing; the current index redirects unconditionally.

- [ ] **Step 5: Implement the pure route contract**

Create `authNavigation.ts` with this complete pure contract:

```ts
export type AuthRedirectTarget = '/auth/login' | '/homepage/';
export type AuthRouteDecision =
  | { status: 'waiting' }
  | { status: 'redirecting'; target: AuthRedirectTarget; via: 'index' | 'guard' }
  | { status: 'settled' };

export type ResolveAuthRouteDecisionOptions = {
  navigationAuthReady: boolean;
  isSignedIn: boolean;
  segments: ReadonlyArray<string>;
  allowsAnonymousOverride?: boolean;
};

export function resolveAuthRouteDecision(
  options: ResolveAuthRouteDecisionOptions,
): AuthRouteDecision {
  const { navigationAuthReady, isSignedIn, segments, allowsAnonymousOverride = false } = options;
  if (!navigationAuthReady) return { status: 'waiting' };

  const [group, screen] = segments;
  const isRoot = segments.length === 0;
  const inAuthGroup = group === 'auth';
  const preservesAuthFlow = inAuthGroup && (screen === 'confirm' || screen === 'reset-password');
  const allowsAnonymous = allowsAnonymousOverride || group === 'tempobook';

  if (isRoot) {
    return {
      status: 'redirecting',
      target: isSignedIn ? '/homepage/' : '/auth/login',
      via: 'index',
    };
  }

  if (preservesAuthFlow || allowsAnonymous) return { status: 'settled' };

  if (!isSignedIn) {
    return inAuthGroup
      ? { status: 'settled' }
      : { status: 'redirecting', target: '/auth/login', via: 'guard' };
  }

  return inAuthGroup
    ? { status: 'redirecting', target: '/homepage/', via: 'guard' }
    : { status: 'settled' };
}
```

- [ ] **Step 6: Replace the route guard and biometric prompt gate**

Replace `useRootLayoutEffects.ts` with this complete implementation. It preserves the existing auto-refresh and alert behavior while removing splash/timer ownership:

```ts
import { usePathname, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { Alert, AppState } from 'react-native';

import { useAuth } from '@/core/auth/useAuth';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient } from '@/core/supabase';
import { COPY as AUTH_COPY } from '@/modules/auth/constants/copy';

import { resolveAuthRouteDecision, type AuthRedirectTarget } from './authNavigation';

type BiometricAuthState = Pick<
  ReturnType<typeof useAuth>,
  | 'biometricAvailable'
  | 'biometricEnabled'
  | 'biometricPrompted'
  | 'enableBiometric'
  | 'isSignedIn'
  | 'markBiometricPrompted'
>;

export type AuthNavigationGuardState =
  | { status: 'waiting'; routeKey: string }
  | {
      status: 'redirecting';
      routeKey: string;
      target: AuthRedirectTarget;
      via: 'index' | 'guard';
    }
  | { status: 'settled'; routeKey: string };

export function useAuthNavigationGuard(options: {
  navigationAuthReady: boolean;
  isSignedIn: boolean;
}): AuthNavigationGuardState {
  const router = useRouter();
  const segments = useSegments() as ReadonlyArray<string>;
  const pathname = usePathname();
  const rootNavigationState = useRootNavigationState();
  const attemptedRedirectRef = useRef<string | null>(null);
  const routeKey = `${rootNavigationState?.key ?? 'unready'}:${pathname}:${segments.join('/')}`;
  const allowsAnonymousOverride =
    pathname.includes('storyboard') ||
    (typeof window !== 'undefined' && window.location?.pathname?.includes('storyboard'));

  const decision = useMemo(
    () =>
      resolveAuthRouteDecision({
        navigationAuthReady: options.navigationAuthReady && Boolean(rootNavigationState?.key),
        isSignedIn: options.isSignedIn,
        segments,
        allowsAnonymousOverride,
      }),
    [
      allowsAnonymousOverride,
      options.isSignedIn,
      options.navigationAuthReady,
      rootNavigationState?.key,
      segments,
    ],
  );

  useEffect(() => {
    attemptedRedirectRef.current = null;
  }, [routeKey]);

  useEffect(() => {
    if (decision.status !== 'redirecting' || decision.via !== 'guard') return;
    const attemptKey = `${routeKey}->${decision.target}`;
    if (attemptedRedirectRef.current === attemptKey) return;
    attemptedRedirectRef.current = attemptKey;
    try {
      router.replace(decision.target);
    } catch (error) {
      logger.warn('auth.navigation.replace_failed', { error, target: decision.target });
    }
  }, [decision, routeKey, router]);

  if (decision.status === 'waiting') return { status: 'waiting', routeKey };
  if (decision.status === 'settled') return { status: 'settled', routeKey };
  return { ...decision, routeKey };
}

function describeAsyncError(error: unknown) {
  return error instanceof Error ? { message: error.message, name: error.name } : { error };
}

export function useSupabaseAutoRefresh({ enabled }: { enabled: boolean }): void {
  useEffect(() => {
    const client = getSupabaseClient();
    const runAutoRefreshCommand = (command: 'start' | 'stop', task: Promise<void>) => {
      task.catch((error) => {
        logger.warn(`auth.auto_refresh.${command}_failed`, describeAsyncError(error));
      });
    };
    const syncAutoRefresh = (nextState: string) => {
      if (enabled && nextState === 'active') {
        runAutoRefreshCommand('start', client.auth.startAutoRefresh());
      } else {
        runAutoRefreshCommand('stop', client.auth.stopAutoRefresh());
      }
    };

    syncAutoRefresh(AppState.currentState);
    const subscription = AppState.addEventListener('change', syncAutoRefresh);
    return () => {
      subscription.remove();
      runAutoRefreshCommand('stop', client.auth.stopAutoRefresh());
    };
  }, [enabled]);
}

export function useBiometricPrompt({
  auth,
  enabled,
}: {
  auth: BiometricAuthState;
  enabled: boolean;
}): void {
  const promptShownRef = useRef(false);

  useEffect(() => {
    if (!enabled || promptShownRef.current) return;
    if (
      auth.isSignedIn &&
      auth.biometricAvailable &&
      !auth.biometricEnabled &&
      !auth.biometricPrompted
    ) {
      promptShownRef.current = true;
      Alert.alert(AUTH_COPY.biometricPromptTitle, AUTH_COPY.biometricPromptMessage, [
        {
          text: AUTH_COPY.biometricPromptSkip,
          style: 'cancel',
          onPress: () => void auth.markBiometricPrompted(),
        },
        {
          text: AUTH_COPY.biometricPromptAllow,
          onPress: () => {
            void auth
              .enableBiometric({
                promptMessage: AUTH_COPY.biometricAuthPrompt,
                cancelLabel: AUTH_COPY.biometricAuthCancel,
                fallbackLabel: AUTH_COPY.biometricAuthFallback,
              })
              .catch(() => auth.markBiometricPrompted());
          },
        },
      ]);
    }
  }, [auth, enabled]);
}
```

- [ ] **Step 7: Add the destination-frame gate**

Create `useDestinationFrameReady.ts` with this complete implementation:

```ts
import { useEffect, useState } from 'react';

import type { AuthNavigationGuardState } from './useRootLayoutEffects';

type ReadyFrame = { routeKey: string; ready: boolean };

export function useDestinationFrameReady(
  state: AuthNavigationGuardState,
  renderReady: boolean,
): boolean {
  const [frame, setFrame] = useState<ReadyFrame>({ routeKey: '', ready: false });

  useEffect(() => {
    let active = true;
    setFrame({ routeKey: state.routeKey, ready: false });
    if (state.status !== 'settled' || !renderReady) {
      return () => {
        active = false;
      };
    }

    const frameId = requestAnimationFrame(() => {
      if (active) setFrame({ routeKey: state.routeKey, ready: true });
    });
    return () => {
      active = false;
      cancelAnimationFrame(frameId);
    };
  }, [renderReady, state.routeKey, state.status]);

  return (
    state.status === 'settled' && renderReady && frame.routeKey === state.routeKey && frame.ready
  );
}
```

`InitialLayout` passes `fontsLoaded` as `renderReady`, so the observed frame is necessarily post-Sora rather than a pre-swap route frame.

- [ ] **Step 8: Remove the session/profile coupling and close the biometric race**

Apply these exact edits to `SupabaseAuthProvider.tsx`. Add `navigationAuthReady: boolean` immediately after `loading` in `AuthContextValue`, and add `navigationAuthReady: false` immediately after `loading: true` in `defaultValue`. Then add these states after the existing loading states:

```ts
type BiometricSubject = string | null;
const [sessionResolved, setSessionResolved] = useState(false);
const [biometricResolvedFor, setBiometricResolvedFor] = useState<BiometricSubject | undefined>(
  undefined,
);
const authEpochRef = useRef(0);
```

Replace the existing biometric-preference effect with this body so stale anonymous results cannot authorize a signed-in route:

```ts
useEffect(() => {
  let active = true;
  const userId = session?.user?.id ?? null;
  setBiometricLoading(true);
  setBiometricResolvedFor(undefined);

  void (async () => {
    try {
      const [available, rawPrefs] = await Promise.all([
        isBiometricAvailable(),
        getBiometricPreferences(userId),
      ]);
      let prefs = rawPrefs;
      if (userId && prefs.source === 'legacy') {
        await migrateLegacyBiometricPreferences(userId, prefs);
        prefs = await getBiometricPreferences(userId);
      }
      if (!active) return;
      setBiometricAvailable(available);
      setBiometricEnabled(prefs.enabled);
      setBiometricPrompted(prefs.prompted);
      setBiometricUnlocked(!prefs.enabled);
    } catch (error) {
      logger.warn('auth.biometric.preferences_failed', describeAsyncError(error));
      if (!active) return;
      setBiometricAvailable(false);
      setBiometricEnabled(false);
      setBiometricPrompted(false);
      setBiometricUnlocked(true);
    } finally {
      if (active) {
        setBiometricResolvedFor(userId);
        setBiometricLoading(false);
      }
    }
  })();

  return () => {
    active = false;
  };
}, [session?.user?.id]);
```

Replace the initial session/bootstrap effect with this complete version:

```ts
useEffect(() => {
  if (!supabase) {
    setSession(null);
    setAuthUser(null);
    setSessionResolved(true);
    setAuthLoading(false);
    return;
  }
  mountedRef.current = true;
  const bootstrapEpoch = authEpochRef.current;

  void (async () => {
    try {
      const { data, error } = await withTimeout(
        supabase.auth.getSession(),
        AUTH_BOOTSTRAP_TIMEOUT_MS,
        AUTH_BOOTSTRAP_TIMEOUT_MESSAGE,
      );
      if (!mountedRef.current || authEpochRef.current !== bootstrapEpoch) return;
      if (error) {
        logger.warn('auth.session.bootstrap_failed', {
          code: error.code,
          message: error.message,
        });
        setSession(null);
        setAuthUser(null);
        setProfileRow(null);
        setSessionResolved(true);
        return;
      }

      const nextSession = data.session ?? null;
      setSession(nextSession);
      setAuthUser(nextSession?.user ?? null);
      setSessionResolved(true);
      if (nextSession?.user?.id) {
        void fetchProfile(nextSession.user.id);
      } else {
        setProfileRow(null);
      }
    } catch (error) {
      if (!mountedRef.current || authEpochRef.current !== bootstrapEpoch) return;
      const event =
        error instanceof Error && error.message === AUTH_BOOTSTRAP_TIMEOUT_MESSAGE
          ? 'auth.session.bootstrap_timeout'
          : 'auth.session.bootstrap_failed';
      logger.warn(event, describeAsyncError(error));
      setSession(null);
      setAuthUser(null);
      setProfileRow(null);
      setSessionResolved(true);
    } finally {
      if (mountedRef.current && authEpochRef.current === bootstrapEpoch) {
        setAuthLoading(false);
      }
    }
  })();

  const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
    authEpochRef.current += 1;
    setSession(nextSession ?? null);
    setAuthUser(nextSession?.user ?? null);
    setSessionResolved(true);
    setAuthLoading(false);
    if (nextSession?.user?.id) {
      void fetchProfile(nextSession.user.id);
    } else {
      setProfileRow(null);
      setProfileLoading(false);
    }
  });

  return () => {
    mountedRef.current = false;
    authEpochRef.current += 1;
    sub.subscription.unsubscribe();
  };
}, [fetchProfile, supabase]);
```

Derive:

```ts
const biometricSubject = session?.user?.id ?? null;
const navigationAuthReady =
  sessionResolved && !biometricLoading && biometricResolvedFor === biometricSubject;
```

Keep legacy `loading: authLoading || profileLoading || biometricLoading` unchanged. Add `navigationAuthReady` to the context value immediately after it, and add `navigationAuthReady` to the `useMemo` dependency list. The session code above sets `sessionResolved(true)` for configured/unconfigured success, anonymous result, timeout, handled failure, and subsequent auth events; the auth epoch makes every newer auth event authoritative over the original `getSession()` request, prevents a stale StrictMode bootstrap from clearing legacy loading, and lets the authoritative auth event release that loading itself.

- [ ] **Step 9: Make the index redirect direct**

Replace `app/index.tsx` with:

```tsx
import { Redirect } from 'expo-router';

import { resolveAuthRouteDecision } from '@/app-lib/root-layout/authNavigation';
import { useAuth } from '@/core/auth/useAuth';

export default function Index() {
  const auth = useAuth();
  const decision = resolveAuthRouteDecision({
    navigationAuthReady: auth.navigationAuthReady,
    isSignedIn: auth.isSignedIn,
    segments: [],
  });

  if (decision.status !== 'redirecting' || decision.via !== 'index') return null;
  return <Redirect href={decision.target} />;
}
```

- [ ] **Step 10: Verify and commit**

Run the command from Step 4, then the existing provider suite:

```powershell
npx jest --config jest.config.cjs --runInBand src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx
npm run module:typecheck -- app-opening
```

Expected: all routing/readiness tests and existing auth-provider tests pass; no timer remains in the guard.

```powershell
git add -- app/index.tsx app/__tests__/index.route.test.tsx src/app-lib/root-layout/authNavigation.ts src/app-lib/root-layout/useDestinationFrameReady.ts src/app-lib/root-layout/useRootLayoutEffects.ts src/app-lib/root-layout/__tests__/authNavigation.test.ts src/app-lib/root-layout/__tests__/useAuthNavigationGuard.test.tsx src/app-lib/root-layout/__tests__/useDestinationFrameReady.test.tsx src/core/auth/SupabaseAuthProvider.tsx src/core/auth/__tests__/SupabaseAuthProvider.navigationReady.spec.tsx
git commit -m "feat(opening): expose route-safe auth readiness"
```

---

### Task 6: Build the Fixed-Primitive Motion Scene

**Files:**

- Create: `src/app-lib/root-layout/opening/launchGeometry.ts`
- Create: `src/app-lib/root-layout/opening/AnimatedDataSequence.tsx`
- Create: `src/app-lib/root-layout/opening/AnimatedWinalyzeMark.tsx`
- Create: `src/app-lib/root-layout/opening/AnimatedWordmark.tsx`
- Create: `src/app-lib/root-layout/opening/LaunchAnimationScreen.tsx`
- Create: `src/app-lib/root-layout/opening/__tests__/launchGeometry.test.ts`
- Create: `src/app-lib/root-layout/opening/__tests__/AnimatedDataSequence.test.tsx`
- Create: `src/app-lib/root-layout/opening/__tests__/AnimatedWinalyzeMark.test.tsx`
- Create: `src/app-lib/root-layout/opening/__tests__/AnimatedWordmark.test.tsx`
- Create: `src/app-lib/root-layout/opening/__tests__/LaunchAnimationScreen.test.tsx`

**Interfaces:**

- Consumes: canonical brand paths from Task 2 and timing/playback types from Tasks 3–4.
- Produces: a presentational screen driven only by `SharedValue<number>` inputs and booleans.

- [ ] **Step 1: Lock the scene geometry in tests**

Assert fixed strings, precalculated lengths, and node budgets. The scene definition must expose:

```ts
export const DATA_VIEW_BOX = '0 0 320 240';
export const DATA_SCENE_NODE_COUNT = 15;
export const MARK_SCENE_NODE_COUNT = 7;
export const ACTIVE_SVG_NODE_COUNT = 22;
export const MAX_SIMULTANEOUS_ANIMATED_PROPERTIES = 10;
```

Tests must assert `ACTIVE_SVG_NODE_COUNT <= 24`, `MAX_SIMULTANEOUS_ANIMATED_PROPERTIES <= 10`, every `d` is a static exported string, and no geometry builder accepts a playhead/progress argument.

- [ ] **Step 2: Write component structure tests**

Use a local Reanimated mock based on the existing shared-brand test; it must additionally expose identity-safe `Easing.bezierFn`, `interpolate`, `Extrapolation.CLAMP`, animated SVG wrappers, and mutable `SharedValue` objects. Assert:

- Full data scene authors 2 circles, 2 endpoint circles, 2 target primitives, 5 seam paths, 2 trajectory paths, and 1 gap primitive.
- Full scan opacity is exactly `0` at playhead `0` and `159`, then enters at `160`; Compact scan opacity is `0` at `0` before its single-ring reveal.
- Compact mounts only signal and scan primitives from the data component.
- The animated mark always contains the exact two canonical filled paths, two tracer paths, and three square trail segments; there is no separate arrow path.
- `technicalTrailsSuppressed=true` forces all three trail opacities to `0` without changing either canonical fill.
- Wordmark is uniform Chalk; payoff exists only for Full.
- With fonts unresolved, wordmark/payoff opacity remains zero; the coordinator pauses the sole playhead at the mode's brand gate.
- Reduced screen mounts the static two-path mark and wordmark, but no data scene, tracer, trail, transform, or payoff.
- A live Full/Compact→Reduced switch remounts the keyed presentational screen, so no previously authored translate transform survives on the Reduced lockup or wordmark.
- The root lockup is one accessibility element labeled `WinAlyze`; narrative groups are hidden from accessibility.
- At `exitProgress=0.5`, screen opacity equals one application of the `fade` Bézier to `0.5`, never `fade(fade(0.5))`.

- [ ] **Step 3: Run the red motion tests**

```powershell
npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/launchGeometry.test.ts src/app-lib/root-layout/opening/__tests__/AnimatedDataSequence.test.tsx src/app-lib/root-layout/opening/__tests__/AnimatedWinalyzeMark.test.tsx src/app-lib/root-layout/opening/__tests__/AnimatedWordmark.test.tsx src/app-lib/root-layout/opening/__tests__/LaunchAnimationScreen.test.tsx
```

Expected: all five modules are missing.

- [ ] **Step 4: Create fixed geometry and lengths**

Use these exact authored primitives in `launchGeometry.ts`:

```ts
export const DATA_VIEW_BOX = '0 0 320 240';
export const SIGNAL_CENTER = { x: 160, y: 112 } as const;
export const TARGET_ARC_PATH = 'M132 112 A28 28 0 0 1 188 112';
export const TARGET_TICK_PATH = 'M160 78 L160 88';
export const TARGET_ARC_LENGTH = 88;
export const TARGET_TICK_LENGTH = 10;
export const BALL_SEAM_PATHS = [
  'M144 96 L153 105',
  'M153 105 L149 118',
  'M149 118 L160 126',
  'M160 126 L171 118',
  'M171 118 L167 105',
] as const;
export const MODEL_TRAJECTORY_PATH = 'M104 146 C126 130 143 120 160 112 C180 99 202 82 226 64';
export const MARKET_TRAJECTORY_PATH = 'M104 146 C128 139 145 128 160 112 C181 105 204 101 230 98';
export const VALUE_GAP_PATH = 'M226 64 L230 98';
export const MODEL_ENDPOINT = { x: 226, y: 64 } as const;
export const MARKET_ENDPOINT = { x: 230, y: 98 } as const;
export const MODEL_TRAJECTORY_LENGTH = 155;
export const MARKET_TRAJECTORY_LENGTH = 145;
export const LEFT_MARK_TRACER_PATH = 'M78 50 L69 49 L49 78 L31 47 L24 50';
export const RIGHT_MARK_TRACER_PATH = 'M82 52 L102 80 L137 27';
export const LEFT_MARK_TRACER_LENGTH = 88;
export const RIGHT_MARK_TRACER_LENGTH = 98;
export const MARK_TRAIL_RECTS = [
  { x: 147, y: 9, width: 3, height: 3 },
  { x: 152.5, y: 5, width: 2.5, height: 2.5 },
  { x: 157, y: 1.5, width: 2, height: 2 },
] as const;
export const DATA_SCENE_NODE_COUNT = 15;
export const MARK_SCENE_NODE_COUNT = 7;
export const ACTIVE_SVG_NODE_COUNT = DATA_SCENE_NODE_COUNT + MARK_SCENE_NODE_COUNT;
export const ANIMATED_PROPERTY_BUDGET = {
  signal: 4,
  target: 4,
  seams: 10,
  trajectories: 4,
  valueGap: 6,
  collapse: 3,
  monogram: 10,
  brand: 3,
  exit: 4,
} as const;
export const MAX_SIMULTANEOUS_ANIMATED_PROPERTIES = Math.max(
  ...Object.values(ANIMATED_PROPERTY_BUDGET),
);
```

- [ ] **Step 5: Implement the data sequence with fixed nodes**

Create `AnimatedDataSequence.tsx` with this complete fixed-node implementation:

```tsx
import React from 'react';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedProps,
  type SharedValue,
} from 'react-native-reanimated';
import { Circle, G, Path, Svg } from 'react-native-svg';

import { BRAND_COLORS } from '@/shared/brand';

import {
  BALL_SEAM_PATHS,
  DATA_VIEW_BOX,
  MARKET_ENDPOINT,
  MARKET_TRAJECTORY_LENGTH,
  MARKET_TRAJECTORY_PATH,
  MODEL_ENDPOINT,
  MODEL_TRAJECTORY_LENGTH,
  MODEL_TRAJECTORY_PATH,
  SIGNAL_CENTER,
  TARGET_ARC_LENGTH,
  TARGET_ARC_PATH,
  TARGET_TICK_LENGTH,
  TARGET_TICK_PATH,
  VALUE_GAP_PATH,
} from './launchGeometry';
import { LAUNCH_EASING } from './launchTimings';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const detectionEase = Easing.bezierFn(...LAUNCH_EASING.detection);
const analysisEase = Easing.bezierFn(...LAUNCH_EASING.analysis);
const collapseEase = Easing.bezierFn(...LAUNCH_EASING.collapse);
const fadeEase = Easing.bezierFn(...LAUNCH_EASING.fade);

const windowProgress = (value: number, start: number, end: number) => {
  'worklet';
  return interpolate(value, [start, end], [0, 1], Extrapolation.CLAMP);
};

function useSeamAnimatedProps(playhead: SharedValue<number>, index: number) {
  return useAnimatedProps(() => {
    const start = 720 + index * 20;
    const progress = analysisEase(windowProgress(playhead.value, start, 940));
    return {
      opacity: progress * (1 - fadeEase(windowProgress(playhead.value, 940, 1020))),
      strokeDashoffset: 20 * (1 - progress),
    };
  });
}

function useEndpointAnimatedProps(playhead: SharedValue<number>) {
  return useAnimatedProps(() => {
    const progress = analysisEase(windowProgress(playhead.value, 1320, 1460));
    return { opacity: progress, r: 1.25 + 1.25 * progress };
  });
}

export type AnimatedDataSequenceProps = {
  playhead: SharedValue<number>;
  mode: 'full' | 'compact';
  testID?: string;
};

export function AnimatedDataSequence({ playhead, mode, testID }: AnimatedDataSequenceProps) {
  const signalProps = useAnimatedProps(() => {
    const value = playhead.value;
    if (mode === 'compact') {
      const progress = detectionEase(windowProgress(value, 0, 120));
      return { opacity: 1 - progress, r: 1.5 + 1.5 * progress };
    }

    const grow = detectionEase(windowProgress(value, 80, 220));
    let opacity = grow;
    if (value >= 220 && value < 1560) opacity = 1;
    else if (value >= 1560 && value < 1820) {
      opacity = interpolate(collapseEase(windowProgress(value, 1560, 1820)), [0, 1], [1, 0.12]);
    } else if (value >= 1820 && value < 2000) opacity = 0.12;
    else if (value >= 2000 && value < 2100) {
      opacity = interpolate(detectionEase(windowProgress(value, 2000, 2100)), [0, 1], [0.12, 1]);
    } else if (value >= 2100) {
      opacity = 1 - windowProgress(value, 2100, 2180);
    }
    return { opacity, r: 1.5 + 1.5 * grow };
  });

  const scanProps = useAnimatedProps(() => {
    const value = playhead.value;
    const [start, end] = mode === 'full' ? [160, 420] : [0, 120];
    const enterEnd = mode === 'full' ? 210 : 30;
    const travel = detectionEase(windowProgress(value, start, end));
    const enter = detectionEase(windowProgress(value, start, enterEnd));
    return { opacity: enter * (1 - travel), r: 3 + 31 * travel };
  });

  const targetArcProps = useAnimatedProps(() => {
    const progress = analysisEase(windowProgress(playhead.value, 450, 720));
    return {
      opacity: progress * (1 - fadeEase(windowProgress(playhead.value, 660, 720))),
      strokeDashoffset: TARGET_ARC_LENGTH * (1 - progress),
    };
  });
  const targetTickProps = useAnimatedProps(() => {
    const progress = analysisEase(windowProgress(playhead.value, 520, 720));
    return {
      opacity: progress * (1 - fadeEase(windowProgress(playhead.value, 660, 720))),
      strokeDashoffset: TARGET_TICK_LENGTH * (1 - progress),
    };
  });
  const seam0Props = useSeamAnimatedProps(playhead, 0);
  const seam1Props = useSeamAnimatedProps(playhead, 1);
  const seam2Props = useSeamAnimatedProps(playhead, 2);
  const seam3Props = useSeamAnimatedProps(playhead, 3);
  const seam4Props = useSeamAnimatedProps(playhead, 4);
  const seamProps = [seam0Props, seam1Props, seam2Props, seam3Props, seam4Props] as const;
  const modelTrajectoryProps = useAnimatedProps(() => {
    const progress = analysisEase(windowProgress(playhead.value, 1020, 1320));
    return {
      opacity: progress,
      strokeDashoffset: MODEL_TRAJECTORY_LENGTH * (1 - progress),
    };
  });
  const marketTrajectoryProps = useAnimatedProps(() => {
    const progress = analysisEase(windowProgress(playhead.value, 1020, 1320));
    return {
      opacity: progress,
      strokeDashoffset: MARKET_TRAJECTORY_LENGTH * (1 - progress),
    };
  });
  const gapProps = useAnimatedProps(() => {
    const progress = analysisEase(windowProgress(playhead.value, 1320, 1460));
    return { opacity: progress, strokeDashoffset: 34 * (1 - progress) };
  });
  const modelEndpointProps = useEndpointAnimatedProps(playhead);
  const marketEndpointProps = useEndpointAnimatedProps(playhead);
  const collapseGroupProps = useAnimatedProps(() => {
    const scale = 1 - collapseEase(windowProgress(playhead.value, 1560, 1820));
    return {
      opacity: scale,
      matrix: [scale, 0, 0, scale, SIGNAL_CENTER.x * (1 - scale), SIGNAL_CENTER.y * (1 - scale)],
    };
  });

  if (mode === 'compact') {
    return (
      <Svg testID={testID} viewBox={DATA_VIEW_BOX} accessible={false}>
        <AnimatedCircle
          animatedProps={signalProps}
          cx={SIGNAL_CENTER.x}
          cy={SIGNAL_CENTER.y}
          fill={BRAND_COLORS.signalLime}
        />
        <AnimatedCircle
          animatedProps={scanProps}
          cx={SIGNAL_CENTER.x}
          cy={SIGNAL_CENTER.y}
          fill="none"
          stroke={BRAND_COLORS.signalLime}
          strokeWidth={1}
        />
      </Svg>
    );
  }

  return (
    <Svg testID={testID} viewBox={DATA_VIEW_BOX} accessible={false}>
      <AnimatedCircle
        animatedProps={signalProps}
        cx={SIGNAL_CENTER.x}
        cy={SIGNAL_CENTER.y}
        fill={BRAND_COLORS.signalLime}
      />
      <AnimatedCircle
        animatedProps={scanProps}
        cx={SIGNAL_CENTER.x}
        cy={SIGNAL_CENTER.y}
        fill="none"
        stroke={BRAND_COLORS.signalLime}
        strokeWidth={1}
      />
      <AnimatedPath
        animatedProps={targetArcProps}
        d={TARGET_ARC_PATH}
        fill="none"
        stroke={BRAND_COLORS.chalk62}
        strokeDasharray={TARGET_ARC_LENGTH}
        strokeLinecap="butt"
        strokeWidth={1.5}
      />
      <AnimatedPath
        animatedProps={targetTickProps}
        d={TARGET_TICK_PATH}
        fill="none"
        stroke={BRAND_COLORS.chalk62}
        strokeDasharray={TARGET_TICK_LENGTH}
        strokeLinecap="square"
        strokeWidth={1.5}
      />
      {BALL_SEAM_PATHS.map((d, index) => (
        <AnimatedPath
          key={d}
          animatedProps={seamProps[index]}
          d={d}
          fill="none"
          stroke={BRAND_COLORS.chalk62}
          strokeDasharray={20}
          strokeLinecap="butt"
          strokeWidth={1.25}
        />
      ))}
      <AnimatedG animatedProps={collapseGroupProps}>
        <AnimatedPath
          animatedProps={modelTrajectoryProps}
          d={MODEL_TRAJECTORY_PATH}
          fill="none"
          stroke={BRAND_COLORS.signalLime}
          strokeDasharray={MODEL_TRAJECTORY_LENGTH}
          strokeLinecap="square"
          strokeWidth={2}
        />
        <AnimatedPath
          animatedProps={marketTrajectoryProps}
          d={MARKET_TRAJECTORY_PATH}
          fill="none"
          stroke={BRAND_COLORS.chalk62}
          strokeDasharray={MARKET_TRAJECTORY_LENGTH}
          strokeLinecap="square"
          strokeWidth={2}
        />
        <AnimatedPath
          animatedProps={gapProps}
          d={VALUE_GAP_PATH}
          fill="none"
          stroke={BRAND_COLORS.signalLime}
          strokeDasharray={34}
          strokeLinecap="butt"
          strokeWidth={1.25}
        />
        <AnimatedCircle
          animatedProps={modelEndpointProps}
          cx={MODEL_ENDPOINT.x}
          cy={MODEL_ENDPOINT.y}
          fill={BRAND_COLORS.signalLime}
        />
        <AnimatedCircle
          animatedProps={marketEndpointProps}
          cx={MARKET_ENDPOINT.x}
          cy={MARKET_ENDPOINT.y}
          fill={BRAND_COLORS.chalk}
        />
      </AnimatedG>
    </Svg>
  );
}
```

There is no `withTiming`, `withSpring`, `withRepeat`, React state, timer, dynamic `d`, or rounded linecap in this file. Detection, analysis, and collapse easing apply only after `windowProgress`; the global millisecond playhead remains linear.

- [ ] **Step 6: Implement the mark reveal**

Create `AnimatedWinalyzeMark.tsx` with this complete seven-node implementation:

```tsx
import React from 'react';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedProps,
  type SharedValue,
} from 'react-native-reanimated';
import { Path, Rect, Svg } from 'react-native-svg';

import {
  BRAND_COLORS,
  DECISION_PATH,
  MARK_ASPECT_RATIO,
  MARK_VIEW_BOX,
  MODEL_PATH,
} from '@/shared/brand';

import {
  LEFT_MARK_TRACER_LENGTH,
  LEFT_MARK_TRACER_PATH,
  MARK_TRAIL_RECTS,
  RIGHT_MARK_TRACER_LENGTH,
  RIGHT_MARK_TRACER_PATH,
} from './launchGeometry';
import { LAUNCH_EASING } from './launchTimings';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const markEase = Easing.bezierFn(...LAUNCH_EASING.mark);
const fadeEase = Easing.bezierFn(...LAUNCH_EASING.fade);

const windowProgress = (value: number, start: number, end: number) => {
  'worklet';
  return interpolate(value, [start, end], [0, 1], Extrapolation.CLAMP);
};

export type AnimatedWinalyzeMarkProps = {
  playhead: SharedValue<number>;
  mode: 'full' | 'compact';
  width?: number;
  technicalTrailsSuppressed?: boolean;
  testID?: string;
};

function useTrailProps(
  playhead: SharedValue<number>,
  mode: 'full' | 'compact',
  index: number,
  suppressed: boolean,
) {
  return useAnimatedProps(() => {
    const start = (mode === 'full' ? 2670 : 540) + index * 20;
    const end = mode === 'full' ? 2800 : 720;
    const progress = fadeEase(windowProgress(playhead.value, start, end));
    return { opacity: suppressed ? 0 : 1 - Math.abs(progress * 2 - 1) };
  });
}

export function AnimatedWinalyzeMark({
  playhead,
  mode,
  width = 224,
  technicalTrailsSuppressed = false,
  testID,
}: AnimatedWinalyzeMarkProps) {
  const leftStart = mode === 'full' ? 2100 : 100;
  const leftEnd = mode === 'full' ? 2500 : 620;
  const rightStart = mode === 'full' ? 2140 : 100;
  const rightEnd = mode === 'full' ? 2720 : 620;

  const leftTracerProps = useAnimatedProps(() => {
    const draw = markEase(windowProgress(playhead.value, leftStart, leftEnd));
    const fill = fadeEase(windowProgress(playhead.value, leftEnd - 80, leftEnd));
    return {
      opacity: 1 - fill,
      strokeDashoffset: LEFT_MARK_TRACER_LENGTH * (1 - draw),
    };
  });
  const rightTracerProps = useAnimatedProps(() => {
    const draw = markEase(windowProgress(playhead.value, rightStart, rightEnd));
    const fill = fadeEase(windowProgress(playhead.value, rightEnd - 80, rightEnd));
    return {
      opacity: 1 - fill,
      strokeDashoffset: RIGHT_MARK_TRACER_LENGTH * (1 - draw),
    };
  });
  const modelFillProps = useAnimatedProps(() => ({
    opacity: fadeEase(windowProgress(playhead.value, leftEnd - 80, leftEnd)),
  }));
  const decisionFillProps = useAnimatedProps(() => ({
    opacity: fadeEase(windowProgress(playhead.value, rightEnd - 80, rightEnd)),
  }));
  const trail0Props = useTrailProps(playhead, mode, 0, technicalTrailsSuppressed);
  const trail1Props = useTrailProps(playhead, mode, 1, technicalTrailsSuppressed);
  const trail2Props = useTrailProps(playhead, mode, 2, technicalTrailsSuppressed);

  return (
    <Svg
      testID={testID}
      width={width}
      height={width / MARK_ASPECT_RATIO}
      viewBox={MARK_VIEW_BOX}
      accessible={false}
    >
      <AnimatedPath
        animatedProps={leftTracerProps}
        d={LEFT_MARK_TRACER_PATH}
        fill="none"
        stroke={BRAND_COLORS.signalLime}
        strokeDasharray={LEFT_MARK_TRACER_LENGTH}
        strokeLinecap="square"
        strokeWidth={5.5}
      />
      <AnimatedPath
        animatedProps={rightTracerProps}
        d={RIGHT_MARK_TRACER_PATH}
        fill="none"
        stroke={BRAND_COLORS.signalLime}
        strokeDasharray={RIGHT_MARK_TRACER_LENGTH}
        strokeLinecap="square"
        strokeWidth={5.5}
      />
      <AnimatedPath animatedProps={modelFillProps} d={MODEL_PATH} fill={BRAND_COLORS.winGreen} />
      <AnimatedPath
        animatedProps={decisionFillProps}
        d={DECISION_PATH}
        fill={BRAND_COLORS.winGreen}
      />
      <AnimatedRect
        animatedProps={trail0Props}
        {...MARK_TRAIL_RECTS[0]}
        fill={BRAND_COLORS.signalLime}
      />
      <AnimatedRect
        animatedProps={trail1Props}
        {...MARK_TRAIL_RECTS[1]}
        fill={BRAND_COLORS.signalLime}
      />
      <AnimatedRect
        animatedProps={trail2Props}
        {...MARK_TRAIL_RECTS[2]}
        fill={BRAND_COLORS.signalLime}
      />
    </Svg>
  );
}
```

The right filled path is a single uninterrupted mass; there is no arrow node. Hooks for the three trail nodes are called in a fixed order, never from a loop.

- [ ] **Step 7: Implement the wordmark and composed screen**

Create `AnimatedWordmark.tsx` with this complete implementation:

```tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { BRAND_COLORS, WinalyzeWordmark } from '@/shared/brand';

import { LAUNCH_EASING } from './launchTimings';
import type { PlaybackMode } from './launchTypes';

const fadeEase = Easing.bezierFn(...LAUNCH_EASING.fade);
const windowProgress = (value: number, start: number, end: number) => {
  'worklet';
  return interpolate(value, [start, end], [0, 1], Extrapolation.CLAMP);
};

export type AnimatedWordmarkProps = {
  playhead: SharedValue<number>;
  exitProgress: SharedValue<number>;
  mode: PlaybackMode;
  fontsLoaded: boolean;
};

export function AnimatedWordmark({
  playhead,
  exitProgress,
  mode,
  fontsLoaded,
}: AnimatedWordmarkProps) {
  const wordmarkStyle = useAnimatedStyle(() => {
    const [start, end] =
      mode === 'full' ? [2780, 3080] : mode === 'compact' ? [640, 880] : [120, 260];
    const progress = fadeEase(windowProgress(playhead.value, start, end));
    const opacity = progress * (fontsLoaded ? 1 : 0);
    return mode === 'reduced'
      ? { opacity }
      : { opacity, transform: [{ translateY: interpolate(progress, [0, 1], [4, 0]) }] };
  });
  const payoffStyle = useAnimatedStyle(() => ({
    opacity:
      fadeEase(windowProgress(playhead.value, 3020, 3250)) *
      (1 - fadeEase(windowProgress(exitProgress.value, 0, 0.45))) *
      (fontsLoaded ? 1 : 0),
  }));

  return (
    <View style={styles.container} accessible={false}>
      <Animated.View style={wordmarkStyle}>
        <WinalyzeWordmark accessible={false} fontSize={36} testID="launch.wordmark" />
      </Animated.View>
      {mode === 'full' ? (
        <Animated.View style={payoffStyle}>
          <Text
            accessible={false}
            allowFontScaling={false}
            style={styles.payoff}
            testID="launch.payoff"
          >
            L’analisi prima della giocata.
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', minHeight: 82 },
  payoff: {
    color: BRAND_COLORS.chalk62,
    fontFamily: 'Sora-Regular',
    fontSize: 13,
    letterSpacing: 0.2,
    marginTop: 8,
  },
});
```

Create `LaunchAnimationScreen.tsx` with this complete composition:

```tsx
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BRAND_COLORS, WinalyzeMark } from '@/shared/brand';

import { AnimatedDataSequence } from './AnimatedDataSequence';
import { AnimatedWinalyzeMark } from './AnimatedWinalyzeMark';
import { AnimatedWordmark } from './AnimatedWordmark';
import { LAUNCH_EASING } from './launchTimings';
import type { PlaybackMode } from './launchTypes';

const fadeEase = Easing.bezierFn(...LAUNCH_EASING.fade);
const windowProgress = (value: number, start: number, end: number) => {
  'worklet';
  return interpolate(value, [start, end], [0, 1], Extrapolation.CLAMP);
};

export type LaunchAnimationScreenProps = {
  mode: PlaybackMode;
  playhead: SharedValue<number>;
  exitProgress: SharedValue<number>;
  fontsLoaded: boolean;
  technicalTrailsSuppressed: boolean;
  onInitialLayout: () => void;
};

export function LaunchAnimationScreen({
  mode,
  playhead,
  exitProgress,
  fontsLoaded,
  technicalTrailsSuppressed,
  onInitialLayout,
}: LaunchAnimationScreenProps) {
  const backgroundStyle = useAnimatedStyle(() => ({
    opacity: 1 - fadeEase(windowProgress(exitProgress.value, 0, 1)),
  }));
  const lockupExitStyle = useAnimatedStyle(() => {
    const progress = fadeEase(windowProgress(exitProgress.value, 0, 1));
    return mode === 'reduced'
      ? { opacity: 1 - progress }
      : { opacity: 1 - progress, transform: [{ translateY: -10 * progress }] };
  });
  const reducedMarkStyle = useAnimatedStyle(() => ({
    opacity: fadeEase(windowProgress(playhead.value, 0, 120)),
  }));
  const testID = `launch.animation.${mode}`;

  return (
    <View
      accessibilityViewIsModal
      onLayout={onInitialLayout}
      pointerEvents="auto"
      style={styles.overlay}
      testID={testID}
    >
      <StatusBar style="light" backgroundColor={BRAND_COLORS.absoluteBlack} translucent={false} />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.background, backgroundStyle]}
      />
      <SafeAreaView pointerEvents="none" style={styles.safeArea}>
        <Animated.View
          accessible
          accessibilityLabel="WinAlyze"
          accessibilityRole="image"
          style={[styles.lockup, lockupExitStyle]}
        >
          <View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.scene}
          >
            {mode === 'reduced' ? (
              <Animated.View style={reducedMarkStyle}>
                <WinalyzeMark accessible={false} width={224} testID="launch.mark.static" />
              </Animated.View>
            ) : (
              <>
                <AnimatedDataSequence
                  mode={mode}
                  playhead={playhead}
                  testID="launch.data-sequence"
                />
                <View pointerEvents="none" style={styles.animatedMark}>
                  <AnimatedWinalyzeMark
                    mode={mode}
                    playhead={playhead}
                    technicalTrailsSuppressed={technicalTrailsSuppressed}
                    testID="launch.mark.animated"
                  />
                </View>
              </>
            )}
          </View>
          <AnimatedWordmark
            exitProgress={exitProgress}
            fontsLoaded={fontsLoaded}
            mode={mode}
            playhead={playhead}
          />
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, elevation: 1000, zIndex: 1000 },
  background: { backgroundColor: BRAND_COLORS.absoluteBlack },
  safeArea: { flex: 1, justifyContent: 'center' },
  lockup: { alignItems: 'center', justifyContent: 'center' },
  scene: { height: 240, width: 320, alignItems: 'center', justifyContent: 'center' },
  animatedMark: { left: 48, position: 'absolute', top: 49 },
});
```

The screen owns no animation clock. Full/Compact mount the fixed data and seven-node mark; Reduced mounts only the static two-path mark and opacity-only wordmark. The outer background and lockup each fade once to reveal the mounted destination, while the payoff receives its additional early `0–0.45` fade.

- [ ] **Step 8: Verify and commit the scene**

Run the command from Step 3 and:

```powershell
npm run module:lint -- app-opening
npm run module:typecheck -- app-opening
```

Expected: motion structure tests pass, node budget is `22`, and `rg "withSpring|withRepeat|Haptics|LinearGradient|Blur" src/app-lib/root-layout/opening` returns no match.

```powershell
git add -- src/app-lib/root-layout/opening/launchGeometry.ts src/app-lib/root-layout/opening/AnimatedDataSequence.tsx src/app-lib/root-layout/opening/AnimatedWinalyzeMark.tsx src/app-lib/root-layout/opening/AnimatedWordmark.tsx src/app-lib/root-layout/opening/LaunchAnimationScreen.tsx src/app-lib/root-layout/opening/__tests__/launchGeometry.test.ts src/app-lib/root-layout/opening/__tests__/AnimatedDataSequence.test.tsx src/app-lib/root-layout/opening/__tests__/AnimatedWinalyzeMark.test.tsx src/app-lib/root-layout/opening/__tests__/AnimatedWordmark.test.tsx src/app-lib/root-layout/opening/__tests__/LaunchAnimationScreen.test.tsx
git commit -m "feat(opening): build Decision Channel motion scene"
```

---

### Task 7: Coordinate Playback, Native Splash, and the Root Overlay

**Files:**

- Create: `src/app-lib/root-layout/opening/openingSplash.ts`
- Create: `src/app-lib/root-layout/opening/LaunchCoordinator.tsx`
- Create: `src/app-lib/root-layout/opening/index.ts`
- Create: `src/app-lib/root-layout/opening/__tests__/openingSplash.test.ts`
- Create: `src/app-lib/root-layout/opening/__tests__/LaunchCoordinator.test.tsx`
- Create: `src/app-lib/root-layout/opening/__tests__/LaunchCoordinator.integration.test.tsx`
- Create: `src/app-lib/root-layout/InitialLayout.tsx`
- Create: `src/app-lib/root-layout/__tests__/AppShell.statusBar.test.tsx`
- Create: `src/app-lib/root-layout/__tests__/InitialLayout.test.tsx`
- Create: `src/app-lib/root-layout/__tests__/useAppBootstrap.test.tsx`
- Modify: `app/_layout.tsx`
- Modify: `src/app-lib/root-layout/AppShell.tsx`
- Modify: `src/app-lib/root-layout/useAppBootstrap.ts`
- Modify: `src/app-lib/root-layout/BootstrapErrorScreen.tsx`

**Interfaces:**

- Consumes: Tasks 3–6.
- Produces: the persistent overlay, exactly-once callbacks, and the final `ready` contract.

- [ ] **Step 1: Write lifecycle and splash tests**

Mock `expo-splash-screen` locally. Assert `hideAsync` is not called before layout, is called once across repeated layouts, and a rejection is swallowed/logged. Coordinator tests must cover:

- mode/motion pending keeps the black frame static;
- early app readiness never truncates Full/Compact;
- late readiness holds the final lockup;
- Full completion writes its version once;
- exit completion invokes public callback `onAnimationComplete` once;
- the coordinator drives `exitProgress` with `Easing.linear`; the screen owns the single fade curve and midpoint assertion;
- unresolved fonts pause the playhead at `brandGateMs`, latch technical-trail suppression only after that UI boundary, keep the Full and Compact marks static while held, and cannot start exit until the resumed story reaches its normal end;
- unmount cancels playhead and exit animations and prevents callbacks;
- a dynamic Reduce Motion event during `playing`/`holding` cancels travel/trail and latches Reduced;
- the same event mid-exit invalidates the old exit epoch, preserves current `exitProgress`, remounts the keyed Reduced screen with no translate, completes the remaining fraction within the 180 ms Reduced budget, and invokes completion exactly once;
- `bootstrapFailed` cancels/hides the overlay;
- `forceCompact` never starts Full after retry.

- [ ] **Step 2: Write root integration tests**

Mock bootstrap, fonts, auth, Expo Router, and `expo-status-bar`. Assert one root `SafeAreaProvider` is an ancestor of both the coordinator and application subtree; the `LaunchCoordinator` test instance remains the same across bootstrap `pending→ready`; app providers/routes mount below the overlay but remain hidden from accessibility until opening completion; `AppShell` does not mount its theme-dependent status bar while `openingCompleted=false`, leaving the opening's light-on-black status bar as the sole owner, and mounts exactly one app status bar in the same commit that opening completion removes the coordinator surface; readiness is false until all three navigation fields are ready; a terminal Sora error is logged once and resolves `fontsReady` so the held mark can finish with stable fallback typography; bootstrap error reveals `BootstrapErrorScreen`; retry remounts a coordinator with `forceCompact=true`; and `useAppBootstrap` never calls `SplashScreen.hideAsync()`.

- [ ] **Step 3: Run the red integration tests**

```powershell
npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/openingSplash.test.ts src/app-lib/root-layout/opening/__tests__/LaunchCoordinator.test.tsx src/app-lib/root-layout/opening/__tests__/LaunchCoordinator.integration.test.tsx src/app-lib/root-layout/__tests__/AppShell.statusBar.test.tsx src/app-lib/root-layout/__tests__/InitialLayout.test.tsx src/app-lib/root-layout/__tests__/useAppBootstrap.test.tsx
```

Expected: coordinator, splash helper, and extracted layout are missing; the root still alternates two `LoadingScreen` branches.

- [ ] **Step 4: Implement the one-shot splash helper**

Create `openingSplash.ts`:

```ts
import * as SplashScreen from 'expo-splash-screen';

import { logger } from '@/core/logger/logger';

let requested = false;
let inFlight: Promise<void> | null = null;

export function hideNativeSplashOnce(): Promise<void> {
  if (inFlight) return inFlight;
  if (requested) return Promise.resolve();
  requested = true;
  inFlight = SplashScreen.hideAsync()
    .catch((error) => {
      logger.warn('opening.splash.hide_failed', { error });
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

export function resetOpeningSplashForTests(): void {
  requested = false;
  inFlight = null;
}
```

- [ ] **Step 5: Implement the coordinator**

Create `LaunchCoordinator.tsx` with this complete orchestration. It is the only file that allocates or drives shared values:

```tsx
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  cancelAnimation,
  Easing,
  ReduceMotion,
  runOnJS,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { BRAND_COLORS } from '@/shared/brand';

import { LaunchAnimationScreen } from './LaunchAnimationScreen';
import {
  INITIAL_LAUNCH_MACHINE_STATE,
  launchMachineReducer,
  type LaunchMachineState,
} from './launchMachine';
import { LAUNCH_TIMINGS } from './launchTimings';
import type { PlaybackMode } from './launchTypes';
import { hideNativeSplashOnce } from './openingSplash';
import { useOpeningMode } from './useOpeningMode';
import { useReducedMotionPreference } from './useReducedMotionPreference';

export type LaunchCoordinatorProps = {
  appReady: boolean;
  fontsLoaded: boolean;
  bootstrapFailed: boolean;
  forceCompact?: boolean;
  onAnimationComplete: () => void;
};

const MOTION_SWITCHABLE_LIFECYCLES = new Set<LaunchMachineState['lifecycle']>([
  'playing',
  'holding',
  'exiting',
]);

export function LaunchCoordinator({
  appReady,
  fontsLoaded,
  bootstrapFailed,
  forceCompact = false,
  onAnimationComplete,
}: LaunchCoordinatorProps) {
  const opening = useOpeningMode();
  const motion = useReducedMotionPreference();
  const [machine, dispatch] = useReducer(launchMachineReducer, INITIAL_LAUNCH_MACHINE_STATE);
  const [technicalTrailsSuppressed, setTechnicalTrailsSuppressed] = useState(false);
  const playhead = useSharedValue(0);
  const exitProgress = useSharedValue(0);
  const mountedRef = useRef(true);
  const machineRef = useRef(machine);
  const bootstrapFailedRef = useRef(bootstrapFailed);
  const fontsLoadedRef = useRef(fontsLoaded);
  const animationEpochRef = useRef(0);
  const exitEpochRef = useRef(0);
  const completionRef = useRef(false);
  const storyFinishedRef = useRef(false);
  const fullPersistenceRef = useRef(false);
  const splashLayoutRef = useRef(false);
  const modeResolutionSentRef = useRef(false);
  const motionResolutionSentRef = useRef(false);
  const previousReduceMotionRef = useRef<boolean | null>(null);
  const onAnimationCompleteRef = useRef(onAnimationComplete);
  machineRef.current = machine;
  bootstrapFailedRef.current = bootstrapFailed;
  fontsLoadedRef.current = fontsLoaded;
  onAnimationCompleteRef.current = onAnimationComplete;

  const handleStoryFinished = useCallback(
    (finishedMode: PlaybackMode, epoch: number) => {
      const current = machineRef.current;
      if (
        !mountedRef.current ||
        bootstrapFailedRef.current ||
        animationEpochRef.current !== epoch ||
        storyFinishedRef.current ||
        current.lifecycle !== 'playing' ||
        current.playbackMode !== finishedMode
      ) {
        return;
      }
      storyFinishedRef.current = true;
      if (
        finishedMode === 'full' &&
        current.openingMode === 'full' &&
        !forceCompact &&
        !fullPersistenceRef.current
      ) {
        fullPersistenceRef.current = true;
        void opening.markFullStoryCompleted();
      }
      dispatch({ type: 'STORY_FINISHED' });
    },
    [forceCompact, opening.markFullStoryCompleted],
  );

  const handleExitFinished = useCallback((epoch: number) => {
    if (
      !mountedRef.current ||
      bootstrapFailedRef.current ||
      exitEpochRef.current !== epoch ||
      completionRef.current ||
      machineRef.current.lifecycle !== 'exiting'
    ) {
      return;
    }
    completionRef.current = true;
    dispatch({ type: 'EXIT_FINISHED' });
    onAnimationCompleteRef.current();
  }, []);

  const handleBrandGateReached = useCallback((epoch: number) => {
    if (
      !mountedRef.current ||
      bootstrapFailedRef.current ||
      animationEpochRef.current !== epoch ||
      fontsLoadedRef.current
    ) {
      return;
    }
    setTechnicalTrailsSuppressed(true);
  }, []);

  useEffect(() => {
    const mode = forceCompact ? 'compact' : opening.mode;
    if (modeResolutionSentRef.current || (!forceCompact && !opening.resolved) || !mode) return;
    modeResolutionSentRef.current = true;
    dispatch({ type: 'RESOLVE_MODE', mode });
  }, [forceCompact, opening.mode, opening.resolved]);

  useEffect(() => {
    if (!motion.resolved) return;
    if (!motionResolutionSentRef.current) {
      motionResolutionSentRef.current = true;
      previousReduceMotionRef.current = motion.reduceMotion;
      dispatch({ type: 'RESOLVE_MOTION', reduceMotion: motion.reduceMotion });
      return;
    }

    const previous = previousReduceMotionRef.current;
    previousReduceMotionRef.current = motion.reduceMotion;
    if (previous !== false || !motion.reduceMotion) return;
    if (machine.lifecycle === 'resolving') {
      dispatch({ type: 'RESOLVE_MOTION', reduceMotion: true });
      return;
    }
    if (
      !MOTION_SWITCHABLE_LIFECYCLES.has(machine.lifecycle) ||
      machine.playbackMode === 'reduced'
    ) {
      return;
    }

    if (machine.lifecycle === 'exiting') {
      exitEpochRef.current += 1;
      cancelAnimation(exitProgress);
      dispatch({ type: 'REDUCE_MOTION_ENABLED' });
      return;
    }

    animationEpochRef.current += 1;
    cancelAnimation(playhead);
    storyFinishedRef.current = false;
    dispatch({ type: 'REDUCE_MOTION_ENABLED' });
    if (fontsLoaded) {
      playhead.value = LAUNCH_TIMINGS.reduced.storyEndMs;
      storyFinishedRef.current = true;
      dispatch({ type: 'STORY_FINISHED' });
    } else {
      playhead.value = LAUNCH_TIMINGS.reduced.brandGateMs;
    }
  }, [
    exitProgress,
    fontsLoaded,
    machine.lifecycle,
    machine.playbackMode,
    motion.reduceMotion,
    motion.resolved,
    playhead,
  ]);

  useEffect(() => {
    if (
      machine.lifecycle === 'resolving' &&
      machine.openingMode &&
      machine.playbackMode &&
      machine.motionResolved
    ) {
      dispatch({ type: 'START' });
    }
  }, [machine.lifecycle, machine.motionResolved, machine.openingMode, machine.playbackMode]);

  useEffect(() => {
    dispatch({ type: 'APP_READY', ready: appReady });
  }, [appReady]);

  useEffect(() => {
    if (!bootstrapFailed) return;
    animationEpochRef.current += 1;
    exitEpochRef.current += 1;
    cancelAnimation(playhead);
    cancelAnimation(exitProgress);
    dispatch({ type: 'ERROR', error: new Error('opening:bootstrap_failed') });
  }, [bootstrapFailed, exitProgress, playhead]);

  useEffect(() => {
    const mode = machine.playbackMode;
    if (machine.lifecycle !== 'playing' || !mode) return;
    const timing = LAUNCH_TIMINGS[mode];
    const target = fontsLoaded ? timing.storyEndMs : timing.brandGateMs;
    const current = playhead.value;
    const epoch = ++animationEpochRef.current;

    if (current >= target) {
      playhead.value = target;
      if (target === timing.storyEndMs) handleStoryFinished(mode, epoch);
      return;
    }

    playhead.value = withTiming(
      target,
      {
        duration: target - current,
        easing: Easing.linear,
        reduceMotion: ReduceMotion.Never,
      },
      (finished) => {
        if (!finished) return;
        if (target === timing.storyEndMs) {
          runOnJS(handleStoryFinished)(mode, epoch);
        } else {
          runOnJS(handleBrandGateReached)(epoch);
        }
      },
    );
    return () => {
      if (animationEpochRef.current === epoch) animationEpochRef.current += 1;
      cancelAnimation(playhead);
    };
  }, [
    fontsLoaded,
    handleBrandGateReached,
    handleStoryFinished,
    machine.lifecycle,
    machine.playbackMode,
    playhead,
  ]);

  useEffect(() => {
    const mode = machine.playbackMode;
    if (machine.lifecycle !== 'exiting' || !mode) return;
    const epoch = ++exitEpochRef.current;
    const current = Math.min(1, Math.max(0, exitProgress.value));
    exitProgress.value = current;
    if (current >= 1) {
      handleExitFinished(epoch);
      return;
    }
    exitProgress.value = withTiming(
      1,
      {
        duration: Math.max(1, Math.round((1 - current) * LAUNCH_TIMINGS[mode].exitMs)),
        easing: Easing.linear,
        reduceMotion: ReduceMotion.Never,
      },
      (finished) => {
        if (finished) runOnJS(handleExitFinished)(epoch);
      },
    );
    return () => {
      if (exitEpochRef.current === epoch) exitEpochRef.current += 1;
      cancelAnimation(exitProgress);
    };
  }, [exitProgress, handleExitFinished, machine.lifecycle, machine.playbackMode]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      animationEpochRef.current += 1;
      exitEpochRef.current += 1;
      cancelAnimation(playhead);
      cancelAnimation(exitProgress);
    };
  }, [exitProgress, playhead]);

  const handleInitialLayout = useCallback(() => {
    if (splashLayoutRef.current) return;
    splashLayoutRef.current = true;
    void hideNativeSplashOnce();
  }, []);

  if (
    bootstrapFailed ||
    machine.lifecycle === 'completed' ||
    machine.lifecycle === 'error' ||
    machine.lifecycle === 'cancelled'
  ) {
    return null;
  }

  if (!machine.playbackMode) {
    return (
      <View onLayout={handleInitialLayout} style={styles.pending} testID="launch.animation.pending">
        <StatusBar style="light" backgroundColor={BRAND_COLORS.absoluteBlack} translucent={false} />
      </View>
    );
  }

  return (
    <LaunchAnimationScreen
      key={machine.playbackMode}
      exitProgress={exitProgress}
      fontsLoaded={fontsLoaded}
      mode={machine.playbackMode}
      onInitialLayout={handleInitialLayout}
      playhead={playhead}
      technicalTrailsSuppressed={technicalTrailsSuppressed}
    />
  );
}

const styles = StyleSheet.create({
  pending: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: BRAND_COLORS.absoluteBlack,
    elevation: 1000,
    zIndex: 1000,
  },
});
```

All playhead segments above use linear easing and durations equal to remaining authored milliseconds; `exitProgress` is linear too, so the screen applies the fade curve exactly once. The exit never resets shared progress: a mid-exit Reduce Motion change invalidates the previous callback, remounts the Reduced screen, removes translation immediately, and spends only the remaining fraction of its 180 ms opacity-only budget. Only local component windows use narrative easing. A late font holds exactly at `brandGateMs` and permanently suppresses any still-live technical trail for that launch; a live Reduce Motion change latches Reduced and resolves to its complete lockup before exit. Full persistence can run only through the successful Full story callback after the wordmark gate.

- [ ] **Step 6: Gate application chrome and extract the mounted subtree**

First add an explicit status-bar ownership prop to `AppShell.tsx`. Replace its function signature and final `StatusBar` node with:

```tsx
export type AppShellProps = {
  children: React.ReactNode;
  statusBarEnabled?: boolean;
};

export function AppShell({ children, statusBarEnabled = true }: AppShellProps) {
  // Keep the existing theme, segment, and memoized-style body unchanged.
```

```tsx
<NavigationThemeProvider value={navigationTheme}>
  <View style={containerStyle}>
    {isHomepage ? <AppBackground>{children}</AppBackground> : children}
  </View>
  {statusBarEnabled ? <StatusBar style={mode === 'dark' ? 'light' : 'dark'} /> : null}
</NavigationThemeProvider>
```

The default preserves every non-opening caller. `AppShell.statusBar.test.tsx` must prove that `statusBarEnabled=false` renders no `StatusBar`, while the omitted/default and `true` cases render exactly one with the current theme style. This prevents the later-mounted application status bar from overriding the launch surface during bootstrap.

Create `InitialLayout.tsx` with this complete mounted-subtree implementation:

```tsx
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppShell, AppStack } from '@/app-lib/root-layout/AppShell';
import { useAuth } from '@/core/auth/useAuth';
import { AppThemeProvider } from '@/core/theme';

import { useDestinationFrameReady } from './useDestinationFrameReady';
import {
  useAuthNavigationGuard,
  useBiometricPrompt,
  useSupabaseAutoRefresh,
  type AuthNavigationGuardState,
} from './useRootLayoutEffects';

export type RootAppReadiness = Readonly<{
  navigationAuthReady: boolean;
  routeGuardState: AuthNavigationGuardState['status'];
  destinationFrameReady: boolean;
}>;

export type InitialLayoutProps = {
  fontsLoaded: boolean;
  openingCompleted: boolean;
  onReadinessChange: (readiness: RootAppReadiness) => void;
};

export const INITIAL_ROOT_APP_READINESS: RootAppReadiness = {
  navigationAuthReady: false,
  routeGuardState: 'waiting',
  destinationFrameReady: false,
};

export function InitialLayout({
  fontsLoaded,
  openingCompleted,
  onReadinessChange,
}: InitialLayoutProps) {
  const auth = useAuth();
  const routeGuardState = useAuthNavigationGuard({
    navigationAuthReady: auth.navigationAuthReady,
    isSignedIn: auth.isSignedIn,
  });
  const destinationFrameReady = useDestinationFrameReady(routeGuardState, fontsLoaded);

  useEffect(() => {
    onReadinessChange({
      navigationAuthReady: auth.navigationAuthReady,
      routeGuardState: routeGuardState.status,
      destinationFrameReady,
    });
  }, [auth.navigationAuthReady, destinationFrameReady, onReadinessChange, routeGuardState.status]);

  useSupabaseAutoRefresh({
    enabled: auth.navigationAuthReady && auth.isSignedIn,
  });
  useBiometricPrompt({
    auth,
    enabled: openingCompleted && routeGuardState.status === 'settled',
  });

  return (
    <View
      accessibilityElementsHidden={!openingCompleted}
      importantForAccessibility={openingCompleted ? 'auto' : 'no-hide-descendants'}
      style={styles.root}
    >
      <AppThemeProvider>
        <AppShell statusBarEnabled={openingCompleted}>
          <AppStack />
        </AppShell>
      </AppThemeProvider>
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
```

The application subtree never swaps to a loading substitute. It mounts below the overlay as soon as bootstrap is ready, reports auth/route/frame readiness independently, leaves status-bar ownership with the opening until completion, and delays the biometric alert until after the opening and redirect have both settled.

- [ ] **Step 7: Recompose the root without remounting the overlay**

Replace `app/_layout.tsx` with this complete root composition:

```tsx
import { Sora_400Regular, Sora_600SemiBold, Sora_700Bold, useFonts } from '@expo-google-fonts/sora';
import { QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BootstrapErrorScreen } from '@/app-lib/root-layout/BootstrapErrorScreen';
import {
  InitialLayout,
  INITIAL_ROOT_APP_READINESS,
  type RootAppReadiness,
} from '@/app-lib/root-layout/InitialLayout';
import { installReanimatedWarningPatch } from '@/app-lib/root-layout/installReanimatedWarningPatch';
import { LaunchCoordinator } from '@/app-lib/root-layout/opening';
import { useAppBootstrap } from '@/app-lib/root-layout/useAppBootstrap';
import { SupabaseAuthProvider } from '@/core/auth/SupabaseAuthProvider';
import { logger } from '@/core/logger/logger';
import { queryClient } from '@/core/queryClient';
import { BRAND_COLORS } from '@/shared/brand';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);
installReanimatedWarningPatch();

const SORA_FONTS = {
  'Sora-Bold': Sora_700Bold,
  'Sora-Regular': Sora_400Regular,
  'Sora-SemiBold': Sora_600SemiBold,
};

export function RootLayout() {
  const { bootstrapState, runBootstrap } = useAppBootstrap();
  const [fontsLoaded, fontError] = useFonts(SORA_FONTS);
  const fontsReady = fontsLoaded || Boolean(fontError);
  const [openingCompleted, setOpeningCompleted] = useState(false);
  const [appReadiness, setAppReadiness] = useState<RootAppReadiness>(INITIAL_ROOT_APP_READINESS);
  const [launchAttempt, setLaunchAttempt] = useState(0);

  useEffect(() => {
    if (fontError) logger.warn('opening.fonts.load_failed', { error: fontError });
  }, [fontError]);

  const handleRetry = useCallback(() => {
    setAppReadiness(INITIAL_ROOT_APP_READINESS);
    setOpeningCompleted(false);
    setLaunchAttempt((attempt) => attempt + 1);
    void runBootstrap();
  }, [runBootstrap]);

  const appReady =
    bootstrapState.status === 'ready' &&
    fontsReady &&
    appReadiness.navigationAuthReady &&
    appReadiness.routeGuardState === 'settled' &&
    appReadiness.destinationFrameReady;

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        {bootstrapState.status === 'ready' ? (
          <SupabaseAuthProvider>
            <QueryClientProvider client={queryClient}>
              <InitialLayout
                fontsLoaded={fontsReady}
                openingCompleted={openingCompleted}
                onReadinessChange={setAppReadiness}
              />
            </QueryClientProvider>
          </SupabaseAuthProvider>
        ) : null}
        {bootstrapState.status === 'error' ? (
          <BootstrapErrorScreen error={bootstrapState.error} onRetry={handleRetry} />
        ) : null}
        <LaunchCoordinator
          key={launchAttempt}
          appReady={appReady}
          fontsLoaded={fontsReady}
          bootstrapFailed={bootstrapState.status === 'error'}
          forceCompact={launchAttempt > 0}
          onAnimationComplete={() => setOpeningCompleted(true)}
        />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: BRAND_COLORS.absoluteBlack, flex: 1 },
});

export default RootLayout;
```

`handleRetry` resets readiness, increments `launchAttempt`, and calls `runBootstrap()`. This key changes only for explicit retry; normal pending→ready keeps the same coordinator instance.

- [ ] **Step 8: Remove competing splash ownership and align the error surface**

In `useAppBootstrap.ts`, delete `import * as SplashScreen from 'expo-splash-screen'` and delete only `void SplashScreen.hideAsync().catch(() => undefined)` from the catch block; its bootstrap state API remains unchanged.

In `BootstrapErrorScreen.tsx`, add `import { hideNativeSplashOnce } from '@/app-lib/root-layout/opening/openingSplash'` and `import { BRAND_COLORS } from '@/shared/brand'`; replace `BOOTSTRAP_ERROR_COLORS` with the exact object below, and add `onLayout={() => void hideNativeSplashOnce()}` to the outer container `View`. Preserve the existing error derivation, localized copy, details, and retry callback unchanged.

```ts
const BOOTSTRAP_ERROR_COLORS = {
  action: BRAND_COLORS.winGreen,
  actionLabel: BRAND_COLORS.absoluteBlack,
  background: BRAND_COLORS.absoluteBlack,
  border: BRAND_COLORS.chalk12,
  card: BRAND_COLORS.obsidian,
  detail: BRAND_COLORS.chalk62,
  message: BRAND_COLORS.chalk,
} as const;
```

Create `opening/index.ts` as the single public export:

```ts
export { LaunchCoordinator, type LaunchCoordinatorProps } from './LaunchCoordinator';
```

- [ ] **Step 9: Verify and commit**

Run the command from Step 3 and:

```powershell
npm run module:verify -- app-opening
```

Expected: focused lint, typecheck, Jest, and open-handle detection pass; `rg "hideAsync|MIN_LOADING_MS" app/_layout.tsx src/app-lib/root-layout` finds `hideAsync` only in `openingSplash.ts` and no minimum-loading constant.

```powershell
git add -- app/_layout.tsx src/app-lib/root-layout/AppShell.tsx src/app-lib/root-layout/InitialLayout.tsx src/app-lib/root-layout/BootstrapErrorScreen.tsx src/app-lib/root-layout/useAppBootstrap.ts src/app-lib/root-layout/__tests__/AppShell.statusBar.test.tsx src/app-lib/root-layout/__tests__/InitialLayout.test.tsx src/app-lib/root-layout/__tests__/useAppBootstrap.test.tsx src/app-lib/root-layout/opening/openingSplash.ts src/app-lib/root-layout/opening/LaunchCoordinator.tsx src/app-lib/root-layout/opening/index.ts src/app-lib/root-layout/opening/__tests__/openingSplash.test.ts src/app-lib/root-layout/opening/__tests__/LaunchCoordinator.test.tsx src/app-lib/root-layout/opening/__tests__/LaunchCoordinator.integration.test.tsx
git commit -m "feat(opening): coordinate native-to-route launch handoff"
```

---

### Task 8: Migrate Runtime Brand Surfaces and Retire the Legacy Loader

**Files:**

- Create: `src/modules/auth/__tests__/AuthShell.brand.test.tsx`
- Modify: `src/modules/auth/components/AuthShell.tsx`
- Modify: `src/modules/homepage/home/components/HomeHeader.tsx`
- Modify: `src/modules/homepage/home/__tests__/HomeHeader.test.tsx`
- Modify: `src/shared/assets/images.ts`
- Modify: `app/components/index.ts`
- Delete: `app/components/LoadingScreen.tsx`
- Delete: `assets/images/winalyze-logo.png`

**Interfaces:**

- Consumes: static mark/wordmark from Task 2.
- Produces: no runtime consumer of `WINALYZE_LOGO` and no spinner/loading screen competing with the opening.

- [ ] **Step 1: Write brand-surface tests**

Preserve the existing account-button test. Add assertions that AuthShell and HomeHeader render both `WinalyzeMark` and `WinalyzeWordmark`, have one accessible `WinAlyze` brand group, and do not render `expo-image` for the brand. AuthShell must preserve `COPY.tagline`; HomeHeader must preserve layout and account navigation.

- [ ] **Step 2: Run tests to verify the old raster fails them**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/auth/__tests__/AuthShell.brand.test.tsx src/modules/homepage/home/__tests__/HomeHeader.test.tsx
```

Expected: mark/wordmark test IDs are absent and the old `Image` is present.

- [ ] **Step 3: Replace the two raster compositions**

In AuthShell, keep the 56×56 wrapper and existing text/tagline spacing. Replace the image with:

```tsx
<View style={styles.brandRow} accessible accessibilityRole="image" accessibilityLabel="WinAlyze">
  <View style={styles.logoWrap}>
    <WinalyzeMark width={40} testID="auth.brand.mark" />
  </View>
  <View style={styles.brandText}>
    <WinalyzeWordmark fontSize={22} accessible={false} testID="auth.brand.wordmark" />
    <Text variant="caption" style={styles.tagline} accessible={false}>
      {COPY.tagline}
    </Text>
  </View>
</View>
```

In HomeHeader, remove the `expo-image`, `ImageStyle`, `Box`, and `WINALYZE_LOGO` imports; import the two static brand components. Change the memoized style type to `{ accountButton: ViewStyle; brandLockup: ViewStyle; row: ViewStyle }`, replace `logo` with the exact style below, and replace only the raster-bearing `Box` with the accessible group below. Keep the existing safe area, row padding, account button, route, and `CircleUser` untouched.

```tsx
brandLockup: {
  alignItems: 'center',
  flexDirection: 'row',
  gap: theme.spacing.sm,
},

<View
  style={styles.brandLockup}
  accessible
  accessibilityRole="image"
  accessibilityLabel="WinAlyze"
>
  <WinalyzeMark width={44} testID="home.brand.mark" />
  <WinalyzeWordmark fontSize={24} accessible={false} testID="home.brand.wordmark" />
</View>
```

- [ ] **Step 4: Remove legacy consumers and files**

Delete `LoadingScreen.tsx` and remove its barrel export. Remove the `winalyze-logo.png` import and `WINALYZE_LOGO` export from `src/shared/assets/images.ts`, then delete the PNG.

Run:

```powershell
rg -n "LoadingScreen|WINALYZE_LOGO|winalyze-logo" app src
```

Expected: no match.

- [ ] **Step 5: Verify and commit**

Run the tests from Step 2, then `npm run module:verify -- app-opening`.

```powershell
git add -- app/components/LoadingScreen.tsx app/components/index.ts src/modules/auth/components/AuthShell.tsx src/modules/auth/__tests__/AuthShell.brand.test.tsx src/modules/homepage/home/components/HomeHeader.tsx src/modules/homepage/home/__tests__/HomeHeader.test.tsx src/shared/assets/images.ts assets/images/winalyze-logo.png
git commit -m "feat(brand): migrate launch-facing brand surfaces"
```

---

### Task 9: Generate Static Assets and Synchronize Native Launch Colors

**Files:**

- Create: `assets/brand/decision-channel-icon.svg`
- Create: `assets/brand/decision-channel-adaptive-foreground.svg`
- Create: `assets/brand/decision-channel-favicon-optical.svg`
- Create: `src/app-lib/root-layout/opening/__tests__/nativeLaunchConfig.test.ts`
- Modify: `assets/images/icon.png`
- Modify: `assets/images/adaptive-icon.png`
- Modify: `assets/images/favicon.png`
- Delete: `assets/images/splash-icon.png`
- Modify: `app.json`
- Modify: `android/app/src/main/res/values/colors.xml`
- Modify: `android/app/src/main/res/values/styles.xml`
- Modify: `android/app/src/main/res/drawable/ic_launcher_background.xml`
- Create: `android/app/src/main/res/drawable/splashscreen_logo.xml`
- Regenerate: the 17 existing `ic_launcher*` XML/WebP files listed in Step 8.
- Delete: the five density-specific `splashscreen_logo.png` files listed in Step 8.

**Interfaces:**

- Consumes: canonical paths and palette.
- Produces: reproducible authoring SVGs, 1024² app/adaptive PNGs, a 48² optical favicon, background-only native splash, and dark system bars.

- [ ] **Step 1: Write the native/config asset test first**

Use Node `fs` and `Buffer.readUInt32BE` to assert PNG signatures and dimensions: icon/adaptive `1024×1024`, favicon `48×48`. Parse `app.json` and assert adaptive, splash, status-bar, and navigation-bar backgrounds are `#030604`; splash config has no `image`, `imageWidth`, or `resizeMode`. Assert `colors.xml` and `styles.xml` contain no white launch/status tokens, density splash PNGs are absent, and the transparent XML drawable exists.

- [ ] **Step 2: Run the test and confirm the current white/Expo assets fail**

```powershell
npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/nativeLaunchConfig.test.ts
```

Expected: failures identify `#ffffff`, splash image configuration, and old native PNGs.

- [ ] **Step 3: Create reproducible SVG sources**

Use these complete canonical sources.

`decision-channel-icon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="#030604" />
  <svg x="108" y="256" width="808" height="505" viewBox="0 0 160 100">
    <g fill="#19C37D">
      <path d="M17 38 L31 34 L48 68 L68 40 L80 43 L53 88 L39 89 L36 84 Z" />
      <path d="M84 45 L102 70 L129.2 29.2 L127 27.8 L145 14 L141.3 36.4 L139.1 35 L110 89 L96 89 L93 84 L77 57 Z" />
    </g>
  </svg>
</svg>
```

`decision-channel-adaptive-foreground.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <g transform="translate(172 299) scale(4.25)" fill="#19C37D">
    <path d="M17 38 L31 34 L48 68 L68 40 L80 43 L53 88 L39 89 L36 84 Z" />
    <path d="M84 45 L102 70 L129.2 29.2 L127 27.8 L145 14 L141.3 36.4 L139.1 35 L110 89 L96 89 L93 84 L77 57 Z" />
  </g>
</svg>
```

Use this dedicated optical favicon master:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 32 32">
  <rect width="32" height="32" fill="#030604" />
  <g fill="#19C37D">
    <path d="M3 11 L7 10 L11 22 L14 15 L15 16 L12 28 L9 28 L8 26 Z" />
    <path d="M18 16 L21 23 L26 11 L25 10 L30 5 L29 13 L28 12 L23 28 L20 28 L19 26 L17 19 Z" />
  </g>
</svg>
```

- [ ] **Step 4: Export the PNGs without adding a dependency**

```powershell
npx --yes sharp-cli@5.2.0 -i assets/brand/decision-channel-icon.svg -o assets/images/icon.png
npx --yes sharp-cli@5.2.0 -i assets/brand/decision-channel-adaptive-foreground.svg -o assets/images/adaptive-icon.png
npx --yes sharp-cli@5.2.0 -i assets/brand/decision-channel-favicon-optical.svg -o assets/images/favicon.png
```

Expected: three output files with the dimensions asserted in Step 1. Visually inspect icon square, adaptive masks, and favicon before continuing.

- [ ] **Step 5: Update Expo configuration**

Set:

```json
"android": {
  "adaptiveIcon": {
    "foregroundImage": "./assets/images/adaptive-icon.png",
    "backgroundColor": "#030604"
  }
},
"androidStatusBar": {
  "barStyle": "light-content",
  "backgroundColor": "#030604",
  "translucent": false
},
"androidNavigationBar": {
  "barStyle": "light-content",
  "backgroundColor": "#030604",
  "enforceContrast": false
}
```

Replace the splash plugin properties with only:

```json
[
  "expo-splash-screen",
  {
    "backgroundColor": "#030604"
  }
]
```

Delete `assets/images/splash-icon.png` after the reference is gone.

- [ ] **Step 6: Synchronize Android without cleaning**

Run:

```powershell
npx expo prebuild --platform android --no-install
```

Do not use `--clean`. Inspect `git diff -- android app.json assets`; preserve only launch/icon/system-bar changes. Ensure `splashscreen_background`, `iconBackground`, and `colorPrimaryDark` are `#030604`, `colorPrimary` is `#19C37D`, status/navigation bars are `#030604` with light icons, and `ic_launcher_background.xml` contains only the icon background.

After prebuild, always create/replace `android/app/src/main/res/drawable/splashscreen_logo.xml` with this transparent drawable, keep `windowSplashScreenAnimatedIcon` pointed to `@drawable/splashscreen_logo`, and delete all five generated density PNG variants (`drawable-mdpi`, `drawable-hdpi`, `drawable-xhdpi`, `drawable-xxhdpi`, and `drawable-xxxhdpi`):

```xml
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item>
    <shape android:shape="rectangle">
      <solid android:color="@android:color/transparent" />
    </shape>
  </item>
</layer-list>
```

- [ ] **Step 7: Validate config and native resources**

```powershell
npx expo config --type public
npx jest --config jest.config.cjs --runInBand src/app-lib/root-layout/opening/__tests__/nativeLaunchConfig.test.ts
.\android\gradlew.bat -p android :app:processDebugResources
```

Expected: Expo config resolves, the Jest asset/config suite passes, and Gradle ends with `BUILD SUCCESSFUL`.

- [ ] **Step 8: Commit generated and source assets together**

```powershell
git add -- app.json assets/brand/decision-channel-icon.svg assets/brand/decision-channel-adaptive-foreground.svg assets/brand/decision-channel-favicon-optical.svg assets/images/icon.png assets/images/adaptive-icon.png assets/images/favicon.png assets/images/splash-icon.png android/app/src/main/res/values/colors.xml android/app/src/main/res/values/styles.xml android/app/src/main/res/drawable/ic_launcher_background.xml android/app/src/main/res/drawable/splashscreen_logo.xml android/app/src/main/res/drawable-mdpi/splashscreen_logo.png android/app/src/main/res/drawable-hdpi/splashscreen_logo.png android/app/src/main/res/drawable-xhdpi/splashscreen_logo.png android/app/src/main/res/drawable-xxhdpi/splashscreen_logo.png android/app/src/main/res/drawable-xxxhdpi/splashscreen_logo.png android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml android/app/src/main/res/mipmap-mdpi/ic_launcher.webp android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.webp android/app/src/main/res/mipmap-mdpi/ic_launcher_round.webp android/app/src/main/res/mipmap-hdpi/ic_launcher.webp android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.webp android/app/src/main/res/mipmap-hdpi/ic_launcher_round.webp android/app/src/main/res/mipmap-xhdpi/ic_launcher.webp android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.webp android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.webp android/app/src/main/res/mipmap-xxhdpi/ic_launcher.webp android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.webp android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.webp android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.webp android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.webp android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.webp src/app-lib/root-layout/opening/__tests__/nativeLaunchConfig.test.ts
git commit -m "feat(brand): synchronize launch and application assets"
```

---

### Task 10: Add the Cold-Start Journey and Run Release Gates

**Files:**

- Create: `.maestro/p0-00-app-opening.yml`

**Interfaces:**

- Consumes: stable launch test IDs and persisted story version.
- Produces: automated Full→login→Compact→login smoke coverage and final verification evidence.

- [ ] **Step 1: Add the Maestro flow**

```yaml
appId: com.winalyze.app
name: P0 00 App Opening
tags:
  - p0
  - opening
  - smoke
---
- launchApp:
    clearState: true
- assertVisible:
    id: launch.animation.full
- extendedWaitUntil:
    notVisible:
      id: launch.animation.full
    timeout: 7000
- assertVisible:
    id: screen.auth.login
- stopApp
- launchApp
- assertVisible:
    id: launch.animation.compact
- extendedWaitUntil:
    visible:
      id: screen.auth.login
    timeout: 5000
```

- [ ] **Step 2: Validate the flow and focused bundle**

```powershell
maestro check-syntax .maestro/p0-00-app-opening.yml
npm run module:verify -- app-opening
git diff --check
```

Expected: Maestro syntax is valid; focused lint/typecheck/Jest/open-handle checks exit `0`; no whitespace errors.

- [ ] **Step 3: Run repository gates**

```powershell
npm run lint
npm run typecheck
npm run verify
```

Expected: every command exits `0`. If an unrelated baseline failure appears, record its exact command/output and do not broaden this feature to repair unrelated code.

If any launch-related gate fails, stop this final task, record the exact command and output, and return to the earlier task that owns the failing file for a new RED→GREEN correction and its own scoped commit. Do not make or stage ad-hoc implementation corrections in Task 10.

- [ ] **Step 4: Build Android release locally**

```powershell
Push-Location android
$env:SENTRY_DISABLE_AUTO_UPLOAD='true'
.\gradlew.bat :app:assembleRelease
Pop-Location
```

Expected: `BUILD SUCCESSFUL` and a release APK under `android/app/build/outputs/apk/release/`.

- [ ] **Step 5: Run installed-app smoke and performance checks**

With the APK installed:

```powershell
maestro test .maestro/p0-00-app-opening.yml
npm run e2e:smoke:android
npm run android:perf:report
```

Expected: Full→login→Compact→login passes; the existing auth smoke still finds `screen.auth.login` within `20 s`; frame evidence shows no repeated jank during the active sequence.

- [ ] **Step 6: Complete manual acceptance**

Verify on supported iOS and Android hardware: first install Full, later cold-start Compact, warm resume without replay, Reduce Motion before launch, Reduce Motion enabled mid-launch, anonymous/authenticated/deep-link routes, bootstrap delay/error/retry, 128/48/24 px monochrome mark, adaptive icon masks, no white frame/system bar, no font jump, and no visible intermediate route. Record device/build identifiers and observed active durations; do not claim the 60 FPS or iOS gates without device evidence.

- [ ] **Step 7: Commit the smoke flow**

```powershell
git add .maestro/p0-00-app-opening.yml
git commit -m "test(opening): cover full and compact cold starts"
```

After the commit, run `git status --short` and confirm that only pre-existing unrelated local files remain.
