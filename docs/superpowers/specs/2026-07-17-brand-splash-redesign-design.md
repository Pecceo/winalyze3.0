# WinAlyze Brand and Splash Redesign

> **SUPERSEDED — DO NOT IMPLEMENT.** Replaced by
> `docs/superpowers/specs/2026-07-21-winalyze-launch-animation-design.md`.

**Status:** Superseded on 2026-07-21.

**Selected reference:** [Signal Fold option 1](assets/winalyze-signal-fold-selected.png), meaning the first displayed image from the most recent three-option refinement round.

## Goal

Replace WinAlyze's placeholder app-icon and splash assets with a production-ready Signal Fold identity, then replace the current generic loading screen with one short brand animation that hands off cleanly from the native Expo splash.

## Scope

This design includes:

- a cleaned, flat master logo derived from the selected reference;
- app icon, adaptive icon, favicon, mark, wordmark, and splash exports;
- a native static splash using the final lockup;
- one React Native launch animation using existing Reanimated 4;
- replacement of the current blue spinner loading state;
- use of the new mark in the existing auth header without redesigning the auth flow.

This design does not include:

- Sign In or Sign Up layout changes;
- registration-flow restructuring;
- navigation changes;
- new dependencies;
- backend, Supabase, or legal-copy changes.

Auth redesign remains a separate design-and-approval cycle.

## Selected Identity

### Mark

The production mark preserves the selected reference's composition:

- one central upward Signal Fold body that carries the primary WA reading;
- two symmetric outer wings with deliberate, optically equal gaps;
- one small mint triangular signal at the lower center;
- a compact overall silhouette with at least 18% clear space inside square icon exports.

The generated reference is directional, not the production master. Production cleanup must:

- replace all gradients, glow, shadow, blur, texture, and lighting with flat fills;
- normalize the left and right wing angles and widths;
- make the two outer gaps visibly intentional and equal;
- remove pixel-level asymmetry introduced by image generation;
- preserve legibility at 24 px;
- preserve a single-color version in which the mint signal uses the same color as the main mark.

The master deliverable is an auto-traced and manually inspected SVG derived from the approved raster reference. Runtime assets are PNG exports from that master, not redrawn approximations.

### Wordmark

- Text: exactly `WinAlyze`.
- Typeface: Sora Regular 400, already bundled in the app.
- Color on dark surfaces: Chalk `#F5F7FA`.
- Tracking: restrained positive tracking, visually matching the selected reference without excessive letter spacing.
- The mark remains the primary element; the wordmark width must not exceed 1.35 times the mark width in the vertical lockup.

### Palette

| Token             | Value     | Use                                                 |
| ----------------- | --------- | --------------------------------------------------- |
| Launch background | `#07100D` | Native splash, React launch screen, opaque app icon |
| Win green         | `#19C37D` | Main mark                                           |
| Signal mint       | `#83F3AE` | Lower central signal only                           |
| Chalk             | `#F5F7FA` | Wordmark                                            |

No gradients are permitted in production brand assets.

## Asset System

Create the following source and runtime assets:

| Asset                                   | Format and dimensions    | Responsibility                     |
| --------------------------------------- | ------------------------ | ---------------------------------- |
| `assets/brand/winalyze-signal-fold.svg` | SVG master               | Portable, scalable source of truth |
| `assets/brand/winalyze-mark.png`        | 1024 × 1024, transparent | Shared in-app mark                 |
| `assets/brand/winalyze-lockup.png`      | 1600 × 640, transparent  | Mark plus wordmark                 |
| `assets/brand/launch-left-wing.png`     | 512 × 512, transparent   | Animated left layer                |
| `assets/brand/launch-core.png`          | 512 × 512, transparent   | Animated central body              |
| `assets/brand/launch-right-wing.png`    | 512 × 512, transparent   | Animated right layer               |
| `assets/brand/launch-signal.png`        | 512 × 512, transparent   | Animated mint signal layer         |
| `assets/brand/launch-wordmark.png`      | 1024 × 256, transparent  | Font-independent launch wordmark   |
| `assets/images/icon.png`                | 1024 × 1024, opaque      | iOS and general app icon           |
| `assets/images/adaptive-icon.png`       | 1024 × 1024, transparent | Android adaptive foreground        |
| `assets/images/splash-icon.png`         | 1024 × 1024, transparent | Native splash final lockup         |
| `assets/images/favicon.png`             | 48 × 48, transparent     | Web favicon                        |

Every raster export is produced from the same master geometry. The existing `winalyze-logo.png` remains only until all consumers use the new named mark or lockup exports.

## Splash Experience

### Native phase

Expo's native splash shows the final static vertical lockup immediately:

- background `#07100D`;
- image width 200 logical pixels;
- mark above the wordmark;
- no spinner, tagline, glow, or extra copy.

The native splash stays visible while environment bootstrap, auth restoration, and font loading are incomplete. A bootstrap failure hides the native splash and shows the existing explicit error screen.

### Animated React phase

When auth and fonts are ready:

1. Render the React launch screen in its final native-splash geometry.
2. Hide the native splash.
3. Run one 620 ms non-looping sequence:
   - 0–260 ms: left and right wings travel inward by 12 px while opacity moves from 0 to 1;
   - 0–320 ms: central body moves from scale 0.94 to 1 and opacity 0 to 1;
   - 180–360 ms: mint signal moves from scale 0.88 to 1 and opacity 0 to 1;
   - 340–520 ms: wordmark moves upward by 8 px and opacity 0 to 1;
   - 520–620 ms: hold the completed lockup before navigation appears.
4. Remove the launch screen and continue through the existing auth navigation guard.

Use `Easing.out(Easing.cubic)` for movement and `Easing.out(Easing.quad)` for opacity. There is no overshoot, bounce, pulse, or repeated motion.

### Reduced motion

When reduced motion is enabled:

- show the final lockup immediately;
- use only a 120 ms opacity transition;
- skip translation and scale animation;
- reduce the minimum launch hold from 620 ms to 120 ms.

## Runtime Architecture

### `app/components/BrandLaunchScreen.tsx`

A focused presentation component that:

- accepts `mode: 'static' | 'animated'`;
- accepts `reduceMotion: boolean`;
- layers the four mark PNGs in one fixed geometry;
- renders the wordmark PNG below the mark;
- uses Reanimated shared values only when `mode === 'animated'`;
- switches to the combined `splash-icon.png` lockup if any animated layer reports an image-load error;
- exposes stable test IDs for the screen, mark layers, and wordmark;
- contains no auth, routing, bootstrap, or persistence logic.

### `src/app-lib/root-layout/useRootLayoutEffects.ts`

Keep `useInitialLayoutLoading` as the readiness owner, but extend its options with `reduceMotion`.

- Continue waiting for both `authLoaded` and `fontsLoaded`.
- Keep `SplashScreen.hideAsync()` in this readiness transition.
- Replace the fixed 1000 ms delay with 620 ms, or 120 ms for reduced motion.
- Return the existing boolean contract so navigation-guard consumers do not change.

### `app/_layout.tsx`

- Read reduced-motion state through Reanimated's existing `useReducedMotion`.
- During bootstrap, render `BrandLaunchScreen mode="static"` behind the native splash.
- While auth or fonts are incomplete, keep static mode.
- During the post-native 620 ms gate, render animated mode.
- Preserve all existing providers and navigation guards.

### Shared asset registry

`src/shared/assets/images.ts` exports explicit `WINALYZE_MARK` and `WINALYZE_LOCKUP` entries. `AuthShell` uses `WINALYZE_MARK` in its existing 40 × 40 slot because the adjacent text already renders the brand name.

## Failure and Slow-Start Behavior

- Bootstrap errors continue to use `BootstrapErrorScreen`; no decorative fallback hides an error.
- The animation never loops to imply progress.
- The native splash remains visible during slow bootstrap instead of revealing a stalled React screen.
- Failure to hide the native splash is logged through the existing logger and must not crash startup.
- Asset decode failure falls back to the static lockup PNG, not a spinner.

## Accessibility and Performance

- Honor reduced motion as described above.
- Decorative logo layers are hidden from screen readers.
- The launch screen has one accessibility label: `WinAlyze`.
- No animation allocates new image assets after mount.
- All runtime images use local bundled files.
- No additional dependency is allowed.
- Total brand raster payload target: at most 750 KB after optimization.

## Verification

### Automated

- Add a component test that verifies static and animated modes render the same final layer set.
- Add a reduced-motion test that verifies movement is bypassed.
- Add a hook test that verifies the 620 ms and 120 ms readiness gates.
- Run targeted Jest tests.
- Run `npm run typecheck`.
- Run ESLint on the changed TypeScript files.

### Visual

- Compare the final 390 × 844 launch frame with the approved reference.
- Verify the native-to-React transition on Android with no color or geometry flash.
- Verify the final frame on iOS or an iOS-equivalent render if a simulator is unavailable.
- Inspect 24 px, 48 px, 1024 px, monochrome, and adaptive-icon-mask previews.
- Reject any export with gradient, glow, unequal wing gaps, clipped safe area, or incorrect wordmark spelling.

## Acceptance Criteria

- The selected Signal Fold composition is recognizably preserved.
- Production assets are flat and share one master geometry.
- Native splash and React launch screen match in background, position, and scale.
- Motion completes in 620 ms and never loops.
- Reduced motion completes with opacity only in 120 ms.
- The current blue spinner and duplicate loading copy are gone.
- App icon and adaptive icon are no longer Expo placeholders.
- Auth behavior, navigation behavior, legal copy, and backend behavior remain unchanged.
- Focused tests, typecheck, lint, and visual verification pass.
