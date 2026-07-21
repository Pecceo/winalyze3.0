# WinAlyze — App opening rebrand (logo + launch sequence)

> **SUPERSEDED — DO NOT IMPLEMENT.** Replaced by
> `docs/superpowers/specs/2026-07-21-winalyze-launch-animation-design.md`.

**Date:** 2026-07-21
**Status:** Superseded
**Scope owner:** Design lead (this spec) → implementation plan (writing-plans)

## 1. Purpose

Redesign the first thing every user sees — from tapping the app icon to landing on the
homepage. Two deliverables drive this work:

1. **New logo** — replace the dated raster wordmark with an owned, vector brand mark.
2. **Opening animation / launch graphics** — replace the off-brand loading flash with one
   deliberate, premium motion sequence that hands off cleanly to the homepage.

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
- A single, premium launch animation that never loops, never blocks bootstrap, and respects
  reduced motion.
- A seamless native-splash → React-overlay → homepage handoff with no white flash and no visual
  jump.
- Full replacement of the placeholder store/launch assets.
- Retire the blue-spinner `LoadingScreen`; fold its role into the branded sequence.

**Non-goals (this iteration)**

- Auth screen redesign (login / registration).
- Homepage content / layout redesign.
- Event/stat iconography and other in-app illustration.
- New animation dependencies (build on the existing stack — see §7).

## 4. Brand identity — "Signal Fold"

Chosen direction (of three explored in `.superdesign/design-system.md`), evolved into a
**triple-reading mark**.

### 4.1 The mark — a W that rises into an arrow

One glyph, three readings, in a single deliberate stroke:

- **W** — the letterform → WinAlyze.
- **Up arrow** — the final stroke rises up-right and ends in an arrowhead → a win / growth.
- **Rising chart** — the zigzag reads as a line chart with a subtle filled area beneath it,
  breaking out upward at the end. Evidence trending toward the outcome — no literal axes,
  candlesticks, or gridlines (the gambling-chart cliché the brief bans; kept **implied**).

**Green is victory.** Win Green carries the mark; the brighter Mint arrowhead is the winning
breakout.

Canonical geometry (viewBox `0 0 128 128`):

```
Area fill  : path  "M18 44 L46 104 L66 70 L88 104 L108 34 L108 104 L18 104 Z"
             fill #19C37D @ 10% opacity   (the "chart area" under the line)
W stroke   : polyline "18,44 46,104 66,70 88,104 108,34"
             stroke #19C37D, width 13, round caps + round joins
Arrowhead  : polyline "113,51 108,34 94,45"   (open chevron at the top-right terminal)
             stroke #83F3AE, width 12, round caps + round joins
```

The earlier three plotted nodes are **removed** — the arrowhead is the single climax, and the
chart reading now comes from the filled area + the drawing motion. Restraint is what makes the
mark read as premium rather than busy.

Reductions:

- **Monochrome**: W stroke + arrowhead in one color (`#F5F7FA` on dark, `#16A863` on light), drop
  the area fill; recognition must survive.
- **24 px / favicon**: W stroke + arrowhead only (no area fill), stroke bumped to ~15 for
  legibility.

### 4.2 The wordmark

"WinAlyze" set in **Sora** (already the app family), optically tracked ~−0.5. The **"A" stays
emerald** (`#19C37D`) — the one piece of visual equity carried over from the old logo, so
existing users still recognize the brand. Mark and wordmark must each also work independently.

### 4.3 Palette (opening)

| Token       | Hex       | Role                              | In-app tie-in                                    |
| ----------- | --------- | --------------------------------- | ------------------------------------------------ |
| Obsidian    | `#07100D` | Splash / icon background          | near `background #0B0C10`                        |
| Win Green   | `#19C37D` | W stroke, area fill, wordmark "A" | = theme `appGlow #19C37D`; near `accent #18C36B` |
| Mint Signal | `#83F3AE` | Arrowhead, victory pulse          | new, brighter accent                             |
| Chalk       | `#F5F7FA` | Wordmark, mono mark, dim track    | = theme `textPrimary #F5F7FA`                    |

Flat fills only. No gradients, bevels, glows-as-texture, or 3D. (The victory "glow" is a layered
low-opacity ring/halo, not a blur effect — see §6.4.)

### 4.4 Logo rules (carried from design-system.md)

- Real vector mark, not a text-only initial.
- No footballs, shields, trophies, checkmarks, candlestick charts, neon gradients, bevels, or 3D.
  The arrowhead reads as a chart breakout, not a decorative swoosh — it sits on the W's own
  terminal, integral to the letterform.
- One-color version must preserve recognition.
- Icon safe area: mark occupies ~64% of the canvas width, ≥18% clear margin on all sides.

## 5. Assets to produce

These **replace** the Expo placeholders. Master art authored as SVG, exported to the sizes Expo
needs.

| File                                    | Purpose                     | Content                                                                                                  |
| --------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------- |
| `assets/images/icon.png`                | App icon (1024²)            | Full mark (green W + area fill + mint arrowhead) centered on obsidian, 18% safe margin                   |
| `assets/images/adaptive-icon.png`       | Android adaptive foreground | Mark only, transparent bg (background color set to obsidian in `app.json`)                               |
| `assets/images/splash-icon.png`         | Native splash art           | **Dim W track**: chalk `#F5F7FA` W outline at ~12% opacity, no arrowhead/area, transparent bg — see §6.3 |
| `assets/images/favicon.png`             | Web favicon                 | 24 px reduction (W + arrowhead) on obsidian                                                              |
| `src/shared/brand/WinalyzeMark.tsx`     | In-app animatable vector    | `react-native-svg` mark (area/line/arrowhead), size-parametric, animation drivers (see §7)               |
| `src/shared/brand/WinalyzeWordmark.tsx` | In-app wordmark             | Sora "WinAlyze" with emerald "A", optional animated entrance                                             |

The full-color installed **icon** and the dim-track **splash** are intentionally different: the
icon is recognition on the home screen; the splash is the animation's frame-zero (§6.3).

## 6. Opening sequence

### 6.1 Motion — premium "Victory Draw" + "crossfade + lift" exit

Layered reveal: the chart area fills as the W draws itself left-to-right, the line breaks out into
a mint arrowhead that snaps in on a spring, a single victory pulse fires, the wordmark resolves,
then the lockup lifts and crossfades into the homepage.

| Phase            | Start   | Duration | What happens                                                                                                                                                                                   |
| ---------------- | ------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Area + line draw | 0 ms    | 440 ms   | Green W draws along the dim track (`strokeDashoffset` 230→0); the area fill reveals L→R via SVG `ClipPath` wipe; a glowing plot-head rides the drawing tip. Easing `cubic-bezier(.65,0,.35,1)` |
| Arrow snap       | 470 ms  | 300 ms   | Mint arrowhead scales in with a spring overshoot (`cubic-bezier(.34,1.56,.64,1)`) at the tip                                                                                                   |
| Victory pulse    | 520 ms  | 520 ms   | A single soft glow ring expands once from the tip (layered opacity, not blur); optional light haptic tick at ~520 ms                                                                           |
| Wordmark         | 700 ms  | 240 ms   | "WinAlyze" fades + rises (translateY 9→0) below the mark; the "A" is emerald                                                                                                                   |
| Hold             | 940 ms  | 120 ms   | Full lockup, crisp                                                                                                                                                                             |
| Exit             | 1060 ms | 260 ms   | Lockup lifts (translateY 0→−16) + fades; homepage crossfades in beneath (scale 1.02→1)                                                                                                         |

- **Total ~1320 ms**, with the core brand reveal complete by ~940 ms. This deliberately exceeds
  the 550–750 ms guideline from design-system.md in favour of premium pacing. **Because this plays
  on every cold start**, if it feels long we compress the Draw phase to ~340 ms (reveal lands
  ~800 ms) — a single-number change. Decision noted as open (§11).
- **Never loops.** Plays exactly once per cold start.
- The wordmark appears **below** the centered mark (no horizontal reflow / shift).

### 6.2 Premium craft (what makes it feel top-tier)

- **Layered reveal** (area → line → arrow) for depth, instead of one flat draw.
- **Per-phase custom easing**: a confident ease-in-out for the draw; a spring overshoot for the
  arrowhead snap. No linear motion anywhere.
- **Live plot-head**: a small mint dot with a faint layered halo rides the drawing tip, so the
  line reads as a chart being plotted in real time.
- **One victory beat**: a single expanding glow ring at the breakout; optional `expo-haptics`
  light-impact tick synced to it (respects the OS haptics setting; skipped under reduce-motion).
- **60 fps on the UI thread**: all drivers are Reanimated shared values / worklets; no JS-thread
  work during the sequence. Area wipe via `react-native-svg` `ClipPath` (no `masked-view`
  dependency).
- **Restraint**: one accent colour moment (mint), everything else quiet.

### 6.3 Seamless handoff (no flash, no jump)

1. Native splash = `backgroundColor #07100D` + `splash-icon.png` (the **dim W track**, chalk @
   ~12%, no arrowhead/area), shown immediately by `expo-splash-screen`.
2. The React overlay mounts with an **identical dim track** as its frame-zero, then draws the
   bright green W + area over it and snaps in the arrowhead. Same dim geometry at t0 → no jump.
3. `SplashScreen.preventAutoHideAsync()` stays; the native splash is hidden only once the overlay
   has mounted its matching frame-zero (avoids a one-frame gap).

### 6.4 Readiness gating (must not block bootstrap)

The animation runs in parallel with bootstrap. The **exit** (final phase) fires only when the app
is `ready` = bootstrap ready **and** fonts loaded **and** auth resolved **and** initial route
decided. These signals already exist:

- `useAppBootstrap` → `bootstrapState.status === 'ready'`
- `useInitialLayoutLoading({ authLoaded, fontsLoaded })`
- auth via `useAuth()`; route decision via `useAuthNavigationGuard`

If `ready` is reached before the hold ends, the sequence still plays its minimum (draw → arrow →
wordmark → brief hold) before exiting — no abrupt cut. If `ready` is **not** reached by the end
of hold, the lockup holds and, only after **>1200 ms** total, shows a **quiet
determinate-looking pulse** beneath the mark (a slow opacity breathe on a short underline). The
old blue `ActivityIndicator` is never used.

### 6.5 Reduced motion

When `AccessibilityInfo`/Reanimated reports reduce-motion: **no draw, no area wipe, no arrow
spring, no pulse, no haptic.** The final mark + wordmark appear via a single 120 ms opacity fade;
the exit is a 120 ms crossfade. Same gating rules apply.

## 7. Technical implementation

Build on the existing stack — **no new dependencies** (`react-native-svg` 15.12,
`react-native-reanimated` 4.1, `expo-haptics` 15.0 are present; SVG-animation precedent in
`ExpectedRing.tsx`, `WinAiScanStage.tsx`).

### 7.1 Components and boundaries

Per the layered architecture (`app/` stays thin; logic in `src/`; `shared/` must not depend on
feature/domain):

- `src/shared/brand/WinalyzeMark.tsx` — pure `react-native-svg` mark (area `Path`, W `Polyline`,
  arrowhead `Polyline`, plot-head + victory `Circle`s, an area `ClipPath`). Props: `size` and
  optional animation drivers (`drawProgress`, `areaClipX`, `arrowProgress`, `pulseProgress`,
  `headProgress`). Static by default so it's reusable anywhere (e.g. a future homepage header).
- `src/shared/brand/WinalyzeWordmark.tsx` — Sora wordmark, emerald "A", optional `entered` prop.
- `src/app-lib/root-layout/opening/OpeningSequence.tsx` — orchestrates the Reanimated timeline
  (§6.1), owns the dim-track frame-zero, reads reduce-motion, fires the optional haptic, takes
  `ready: boolean` and `onFinished: () => void`, renders the slow-bootstrap pulse when needed.
- `src/app-lib/root-layout/opening/useOpeningTimeline.ts` — timing/orchestration hook (phase
  scheduling with per-phase easing, reduce-motion branch, ready-gated exit). Keeps
  `OpeningSequence` declarative.

### 7.2 Wiring into the root layout

`app/_layout.tsx` currently renders `<LoadingScreen />` in two places (`RootLayout` while
bootstrap ≠ ready; `InitialLayout` while fonts/auth loading). Replace both with the branded
overlay:

- Render `<OpeningSequence ready={…} onFinished={…} />` as an overlay above the app tree; reveal
  children (`AppShell`/`AppStack`) underneath for the exit crossfade.
- `RootLayout` still short-circuits to `BootstrapErrorScreen` on bootstrap error.
- Keep `app/` thin: `_layout.tsx` only composes; all timeline logic lives in `src/`.
- `app/components/LoadingScreen.tsx` is removed (or reduced to a thin re-export if other call
  sites exist — audit imports first).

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
  - Reduce-motion branch renders the final state and exits via opacity only (no draw/arrow/pulse);
    no haptic fired.
  - Slow-bootstrap: pulse appears only after the >1200 ms threshold, never the old spinner.
  - Use fake timers; mock Reanimated + `expo-haptics` per existing test setup.
- **`WinalyzeMark`** — renders the expected SVG structure (area, W, arrowhead) at a given size
  (minimal snapshot).
- **Assets/config** — icon/splash paths in `app.json` resolve to existing files.
- **Gates** — `npm run lint`, `npm run typecheck`, `npm run test` (or `npm run verify`). Consider
  a `module-runner.js` entry (e.g. `app-opening`) scoping lint/typecheck/test to the new folders.
- **Manual** — real device cold start (iOS + Android): no white flash, no jump, arrow snaps, exit
  lands on homepage; toggle OS reduce-motion; toggle OS haptics; simulate slow bootstrap
  (throttled network) for the pulse.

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

- **Auth redesign** (login one screen; registration as two progressive steps: credentials →
  profile + consent), per the "Auth improvement threshold" in `.superdesign/design-system.md`.
  Only if materially clearer than today.
- Homepage content/layout refresh.
- Event/stat iconography restyle.

## 11. Open questions

- **Total duration** — premium pacing lands ~1.32 s (reveal ~940 ms). Keep it, or compress the
  Draw phase so the reveal lands ~800 ms (it plays every cold start)? Default: ship ~940 ms, easy
  to tighten later.
- iOS 18 tinted/monochrome icon variant — **default: defer** (the mono mark already exists;
  low-effort to add when we next touch store assets).
- `LoadingScreen` importers — audit during implementation before deleting; if any non-root call
  site depends on it, reduce it to a thin re-export instead of removing (already noted in §7.2).
