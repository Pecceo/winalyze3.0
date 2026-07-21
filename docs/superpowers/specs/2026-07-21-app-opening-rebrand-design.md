# WinAlyze — App opening rebrand (logo + launch sequence)

**Date:** 2026-07-21
**Status:** Approved design, ready for implementation plan
**Scope owner:** Design lead (this spec) → implementation plan (writing-plans)

## 1. Purpose

Redesign the first thing every user sees — from tapping the app icon to landing on the
homepage. Two deliverables drive this work:

1. **New logo** — replace the dated raster wordmark with an owned, vector brand mark.
2. **Opening animation / launch graphics** — replace the off-brand loading flash with one
   deliberate, branded motion sequence that hands off cleanly to the homepage.

Everything else (auth screens, homepage content) is explicitly deferred — see §10.

## 2. Current state (the problem)

- **App icon and splash are the default Expo placeholder** (`assets/images/icon.png`,
  `assets/images/splash-icon.png`, `assets/images/adaptive-icon.png` are the concentric-circles
  stock art). They were never replaced.
- **White flash on launch.** `app.json` sets the native splash `backgroundColor` to `#ffffff`
  and `android.adaptiveIcon.backgroundColor` to `#ffffff`, while the app itself is dark
  (`#0B0C10`). The sequence today is: white flash → placeholder → off-brand loader → dark app.
- **Off-brand loader.** `app/components/LoadingScreen.tsx` shows the old logo squashed in a
  120×120 slate box, a system-font title, and a **blue** `ActivityIndicator` (`#3B82F6`) — none
  of which belong to the emerald/obsidian brand.
- **Dated logo.** `assets/images/winalyze-logo.png` is a raster wordmark (white text, green
  triangular "A" crossed by a swoosh) — a 2000s sport-tech cliché, raster-only, invisible on
  light backgrounds.

The in-app identity itself is solid and coherent (obsidian `#0B0C10`, emerald `#18C36B`, Sora
400/600/700). The opening is what betrays it.

## 3. Goals and non-goals

**Goals**

- A distinctive, ownable vector logo (mark + wordmark) that works at 24 px and in one color.
- A single, purposeful launch animation (≤ ~1 s) that never loops, never blocks bootstrap, and
  respects reduced motion.
- A seamless native-splash → React-overlay → homepage handoff with no white flash and no visual
  jump.
- Full replacement of the placeholder store/launch assets.
- Retire the blue-spinner `LoadingScreen`; fold its role into the branded sequence.

**Non-goals (this iteration)**

- Auth screen redesign (login / registration).
- Homepage content / layout redesign.
- Event/stat iconography and other in-app illustration.
- New animation dependencies (no Lottie/Moti — build on the existing stack).

## 4. Brand identity — "Signal Fold"

Chosen direction (of three explored in `.superdesign/design-system.md`).

### 4.1 The mark

A **W built as a signal trace**: the letterform rises toward the top-right (momentum — "you win
by climbing"), with three **signal nodes** plotted on its up-points like data points on a chart.
The negative space of the central vee holds an **implied "A"** — the bridge to the current
A-centric brand — without drawing a literal chart, football, shield, or checkmark.

Canonical geometry (viewBox `0 0 128 128`):

```
W stroke   : polyline points "16,46 44,104 64,72 84,104 112,34"
             stroke #19C37D, width 13, round caps + round joins
Node 1     : circle (16, 46)  r 4.5  fill #83F3AE
Node 2     : circle (64, 72)  r 4.5  fill #83F3AE
Node 3     : circle (112, 34) r 6.5  fill #83F3AE   (the "outcome" node — largest, highest)
```

Reductions:

- **Monochrome**: all strokes + nodes in a single color (`#F5F7FA` on dark, `#16A863` on light);
  recognition must survive.
- **24 px / favicon**: drop nodes 1–2, keep the W stroke + the outcome node only (thicker stroke,
  ~width 15) so it stays legible small.

### 4.2 The wordmark

"WinAlyze" set in **Sora** (already the app family), optically tracked ~−0.5. The **"A" stays
emerald** (`#19C37D`) — the one piece of visual equity carried over from the old logo, so
existing users still recognize the brand. Mark and wordmark must each also work independently.

### 4.3 Palette (opening)

| Token       | Hex       | Role                              | In-app tie-in                                    |
| ----------- | --------- | --------------------------------- | ------------------------------------------------ |
| Obsidian    | `#07100D` | Splash / icon background          | near `background #0B0C10`                        |
| Win Green   | `#19C37D` | Primary mark stroke, wordmark "A" | = theme `appGlow #19C37D`; near `accent #18C36B` |
| Mint Signal | `#83F3AE` | Signal nodes, the "signal" accent | new, brighter accent                             |
| Chalk       | `#F5F7FA` | Wordmark, mono mark on dark       | = theme `textPrimary #F5F7FA`                    |

Flat fills only. No gradients, bevels, glows, or 3D.

### 4.4 Logo rules (carried from design-system.md)

- Real vector mark, not a text-only initial.
- No footballs, shields, trophies, checkmarks, candlestick charts, neon gradients, bevels, or 3D.
- One-color version must preserve recognition.
- Icon safe area: mark occupies ~64% of the canvas width, ≥18% clear margin on all sides.

## 5. Assets to produce

These **replace** the Expo placeholders. Master art authored as SVG, exported to the sizes Expo
needs.

| File                                    | Purpose                     | Content                                                                                         |
| --------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------- |
| `assets/images/icon.png`                | App icon (1024²)            | Full mark (green W + mint nodes) centered on obsidian, 18% safe margin                          |
| `assets/images/adaptive-icon.png`       | Android adaptive foreground | Mark only, transparent bg (background color set to obsidian in `app.json`)                      |
| `assets/images/splash-icon.png`         | Native splash art           | **Dim W track**: chalk `#F5F7FA` W outline at ~14% opacity, no nodes, transparent bg — see §6.2 |
| `assets/images/favicon.png`             | Web favicon                 | 24 px reduction (W + outcome node) on obsidian                                                  |
| `src/shared/brand/WinalyzeMark.tsx`     | In-app animatable vector    | `react-native-svg` mark, size-parametric, animation props (see §7)                              |
| `src/shared/brand/WinalyzeWordmark.tsx` | In-app wordmark             | Sora "WinAlyze" with emerald "A", optional animated entrance                                    |

The full-color installed **icon** and the dim-track **splash** are intentionally different: the
icon is recognition on the home screen; the splash is the animation's frame-zero (§6.2).

## 6. Opening sequence

### 6.1 Motion — "Draw-on" entrance + "crossfade + lift" exit

The W draws itself, nodes plot in, the wordmark resolves, then the lockup lifts and crossfades
into the homepage.

| Phase    | Start  | Duration | What happens                                                                                                    |
| -------- | ------ | -------- | --------------------------------------------------------------------------------------------------------------- |
| Draw W   | 0 ms   | 420 ms   | Bright Win-Green stroke draws along the dim track, following the W path (`strokeDashoffset` 220→0), ease-in-out |
| Nodes    | 300 ms | 220 ms   | The 3 mint nodes pop in sequence (left → center → outcome); the outcome node settles slightly larger            |
| Wordmark | 460 ms | 180 ms   | "WinAlyze" fades + rises (translateY 8→0) below the mark                                                        |
| Hold     | 640 ms | 120 ms   | Full lockup, crisp                                                                                              |
| Exit     | 760 ms | 250 ms   | Lockup lifts (translateY 0→−16) + fades; homepage crossfades in beneath (scale 1.02→1)                          |

- **Total ~1010 ms**, with the core brand reveal complete by ~640 ms. This slightly exceeds the
  550–750 ms guideline from design-system.md — an accepted trade-off of the chosen Draw-on
  character. If timing must tighten, compress the Draw phase to ~320 ms (nodes/wordmark overlap
  its tail) to land the reveal ~520 ms.
- **Never loops.** Plays exactly once per cold start.
- The wordmark appears **below** the centered mark (no horizontal reflow / shift).

### 6.2 Seamless handoff (no flash, no jump)

1. Native splash = `backgroundColor #07100D` + `splash-icon.png` (the **dim W track**, chalk @
   ~14%, no nodes), shown immediately by `expo-splash-screen`.
2. The React overlay mounts with an **identical dim track** as its frame-zero, then draws the
   bright green W over it. Because both show the same dim geometry at t0, there is no jump.
3. `SplashScreen.preventAutoHideAsync()` stays as-is; the native splash is hidden by the overlay
   only once the overlay has mounted its matching frame-zero (avoids a one-frame gap).

### 6.3 Readiness gating (must not block bootstrap)

The animation runs in parallel with bootstrap. The **exit** (Phase 5) fires only when the app is
`ready` = bootstrap ready **and** fonts loaded **and** auth resolved **and** initial route
decided. These signals already exist:

- `useAppBootstrap` → `bootstrapState.status === 'ready'`
- `useInitialLayoutLoading({ authLoaded, fontsLoaded })`
- auth via `useAuth()`; route decision via `useAuthNavigationGuard`

If `ready` is reached before the hold ends, the sequence still plays its minimum (draw → nodes →
wordmark → brief hold) before exiting — no abrupt cut. If `ready` is **not** reached by the end
of hold, the lockup holds and, only after **>1200 ms** total, shows a **quiet
determinate-looking pulse** beneath the mark (a slow opacity breathe on a short underline). The
old blue `ActivityIndicator` is never used.

### 6.4 Reduced motion

When `AccessibilityInfo`/Reanimated reports reduce-motion: **no draw, no pop, no lift.** The mark

- wordmark appear via a single 120 ms opacity fade; the exit is a 120 ms crossfade. Same gating
  rules apply.

## 7. Technical implementation

Build on the existing stack — **no new dependencies** (`react-native-svg` 15.12,
`react-native-reanimated` 4.1 are present; precedent in `ExpectedRing.tsx`,
`WinAiScanStage.tsx`).

### 7.1 Components and boundaries

Per the layered architecture (`app/` stays thin; logic in `src/`; `shared/` must not depend on
feature/domain):

- `src/shared/brand/WinalyzeMark.tsx` — pure `react-native-svg` mark. Props: `size`, and optional
  animation drivers (a `progress` shared value or discrete `drawProgress`, `nodeProgress[]`,
  `outcomeScale`). Static by default so it's reusable anywhere (e.g. a future homepage header).
- `src/shared/brand/WinalyzeWordmark.tsx` — Sora wordmark, emerald "A", optional `entered` prop.
- `src/app-lib/root-layout/opening/OpeningSequence.tsx` — orchestrates the Reanimated timeline
  (§6.1), owns the dim-track frame-zero, reads reduce-motion, takes `ready: boolean` and
  `onFinished: () => void`, renders the slow-bootstrap pulse when needed.
- `src/app-lib/root-layout/opening/useOpeningTimeline.ts` — timing/orchestration hook (phase
  scheduling, reduce-motion branch, ready-gated exit). Keeps `OpeningSequence` declarative.

### 7.2 Wiring into the root layout

`app/_layout.tsx` currently renders `<LoadingScreen />` in two places (`RootLayout` while
bootstrap ≠ ready; `InitialLayout` while fonts/auth loading). Replace both with the branded
overlay:

- Render `<OpeningSequence ready={…} onFinished={…} />` as an overlay above the app tree; reveal
  children (`AppShell`/`AppStack`) underneath for the exit crossfade.
- `RootLayout` still short-circuits to `BootstrapErrorScreen` on bootstrap error.
- Keep `app/` thin: `_layout.tsx` only composes; all timeline logic lives in `src/`.
- `app/components/LoadingScreen.tsx` is removed (or reduced to a thin re-export of the new overlay
  if other call sites exist — audit imports first).

### 7.3 Config changes (`app.json`)

- `expo.splash` (via `expo-splash-screen` plugin): `backgroundColor` `#ffffff` → `#07100D`;
  `image` stays `./assets/images/splash-icon.png` (new dim-track art); revisit `imageWidth`.
- `expo.android.adaptiveIcon.backgroundColor` `#ffffff` → `#07100D`.
- `expo.icon` stays `./assets/images/icon.png` (new art).

### 7.4 Minor recolor

`src/app-lib/root-layout/BootstrapErrorScreen` — realign to the palette (obsidian bg, chalk text,
emerald action). Colors only; no structural change.

## 8. Testing and verification

- **Unit (`src/app-lib/root-layout/opening/__tests__/`)**
  - `OpeningSequence` calls `onFinished` after `ready` **and** the minimum sequence completes.
  - `ready=false` keeps the overlay mounted (does not exit / does not block).
  - Reduce-motion branch renders the final state and exits via opacity only (no draw/pop).
  - Slow-bootstrap: pulse appears only after the >1200 ms threshold, never the old spinner.
  - Use fake timers; mock Reanimated per existing test setup.
- **`WinalyzeMark`** — renders the expected SVG structure at a given size (minimal snapshot).
- **Assets/config** — icon/splash paths in `app.json` resolve to existing files.
- **Gates** — `npm run lint`, `npm run typecheck`, `npm run test` (or `npm run verify`). Consider
  a `module-runner.js` entry (e.g. `app-opening`) scoping lint/typecheck/test to the new folders.
- **Manual** — real device cold start (iOS + Android): no white flash, no jump, exit lands on
  homepage; toggle OS reduce-motion; simulate slow bootstrap (throttled network) for the pulse.

## 9. File-change summary

| Action        | Path                                                                           |
| ------------- | ------------------------------------------------------------------------------ |
| Replace art   | `assets/images/{icon,adaptive-icon,splash-icon,favicon}.png`                   |
| Add           | `src/shared/brand/WinalyzeMark.tsx`, `WinalyzeWordmark.tsx`, `index.ts`        |
| Add           | `src/app-lib/root-layout/opening/OpeningSequence.tsx`, `useOpeningTimeline.ts` |
| Edit          | `app/_layout.tsx` (swap `LoadingScreen` → `OpeningSequence`)                   |
| Remove/reduce | `app/components/LoadingScreen.tsx` (audit importers first)                     |
| Edit          | `app.json` (splash + adaptiveIcon background → `#07100D`)                      |
| Recolor       | `src/app-lib/root-layout/BootstrapErrorScreen*`                                |

## 10. Deferred (the "then the rest")

Tracked for later iterations, per the brief's "poi procederemo al resto":

- **Auth redesign** (login one screen; registration as two progressive steps: credentials → profile
  - consent), per the "Auth improvement threshold" in `.superdesign/design-system.md`. Only if
    materially clearer than today.
- Homepage content/layout refresh.
- Event/stat iconography restyle.

## 11. Open questions

- iOS 18 tinted/monochrome icon variant — **default: defer** to a later pass (the mono mark already
  exists, so it's low-effort to add when we touch store assets again). Flag only if the user wants
  it in this iteration.
- `LoadingScreen` importers — audit during implementation before deleting; if any non-root call
  site depends on it, reduce it to a thin re-export instead of removing (already noted in §7.2).
