# WinAlyze launch identity and motion design system

## Product and perception

WinAlyze is an Italian-first football analytics and betting-intelligence mobile app. It turns
statistics, probabilities and model output into clearer decisions. The launch identity must feel
analytical, authoritative, modern, premium and athletic. It must never resemble a casino,
traditional bookmaker, gaming RGB brand or a promise of easy winnings.

The narrative thesis is: **one detected signal becomes evidence, reveals an edge, and resolves
into a WinAlyze decision**. The same luminous point must remain the visual protagonist throughout.

## Platform and implementation constraints

- Expo 54, React Native 0.81, Expo Router 6, portrait orientation.
- Reference mobile artboard: 390 × 844; composition must scale responsively.
- Native splash is static. The motion is an internal React Native screen immediately afterward.
- Existing stack only: React Native Reanimated 4, react-native-svg 15, Expo fonts and optional
  Expo Haptics. No GIF or prerendered video as the primary implementation.
- Motion should run on the UI thread, remain smooth on lower-performance Android devices and
  clean up all timers, callbacks and animations on unmount.
- No white frame between native splash, launch overlay and the destination route.

## Visual thesis

**Obsidian instrument panel, one disciplined lime signal, chalk typography and a precisely
engineered vector mark.** Depth comes from opacity, timing and negative space—not gradients, particles,
blur-heavy glow, glass cards or decorative chrome.

The launch screen is a full-canvas poster. It has one focal point, no panels, no cards and no
routine app controls. The background is visually absolute and the final lockup is centered.

## Palette

| Token          | Value                    | Role                                                  |
| -------------- | ------------------------ | ----------------------------------------------------- |
| Absolute Black | `#030604`                | Launch background and native splash match             |
| Obsidian       | `#07100D`                | Subtle depth where required; existing brand bridge    |
| Win Green      | `#19C37D`                | Final W and persistent brand accent                   |
| Signal Lime    | `#B8F35A`                | Detected point, scan ring, value-gap beat, data trail |
| Chalk          | `#F5F7FA`                | Wordmark                                              |
| Chalk 62       | `rgba(245,247,250,0.62)` | Payoff and secondary copy                             |
| Chalk 12       | `rgba(245,247,250,0.12)` | Dormant vector tracks only                            |

Only this green family may appear. A very short Lime → Win Green transition is allowed while the
signal resolves into the brand mark. No blue, purple, magenta, gold, rainbow or RGB treatment.
No blurred neon haze. Any halo must be a crisp, low-opacity SVG ring.

## Typography

- Family: **Sora**, already loaded in the app.
- Wordmark: Sora SemiBold or Bold, optically tracked between `-0.5` and `-0.2`, predominantly
  Chalk. The mark supplies the green accent; do not color several wordmark letters.
- Payoff: `L’analisi prima della giocata.` in Sora Regular, approximately 11–13 px at the reference
  artboard, Chalk 62, letter-spacing 0.8–1.2 px, centered, single line where width permits.
- No stereotypical sci-fi, esports or videogame display type.

## Monogram requirements

Explore a new proprietary W; the previously committed Signal Fold geometry and both initial
Superdesign explorations are rejected references, not constraints. Every acceptable direction
must satisfy all of these:

The approved construction is **Decision Channel Refined**. It consists of two asymmetric filled
masses separated by a narrow central interval: evidence/model on the left and decision/market on
the right. The left entry mast is deliberately shortened, with its angled cap positioned about
5.5 viewBox units above the central node. The right rising mast starts at full weight near the
valley (approximately 20.6 viewBox units), then tapers progressively to a terminal shaft width of
11.7 units before resolving into the filled arrowhead. The arrow is neither knocked out of the mast
nor overlaid as a separate triangle. Its head is approximately 1.43 times the terminal shaft width.

- a custom vector symbol rather than a W taken from a typeface;
- the final mark may use solid engineered bands; one continuous centerline or mask must still make
  it possible to reveal the geometry from the central signal point;
- fluid while drawing, geometric and exact when complete;
- recognisable at 24 px and in one color;
- modern, athletic and technological without becoming calligraphic;
- final W stroke continues upward and becomes a restrained business-chart arrow naturally;
- the arrowhead is small, filled, acute and aligned to the ascending terminal; it uses the same
  Win Green as the W and never appears as a rounded chevron or a second decorative symbol;
- no negative-space arrow channel: shaft, shoulders and tip must remain one continuous positive
  silhouette, with no visible seam at the transformation point;
- compatible with the earlier target/football/analysis path language;
- no literal candlesticks, currency, betting slip, shield, trophy or checkmark.

The arrow means better analysis, identified edge and decision quality. It must not imply guaranteed
profit. Round caps may be used only for the transient moving filament. The resolved mark uses crisp
cuts, controlled miters and optical corrections. Signal Lime belongs to the moving datum and trail;
the final static W and arrow are one-color Win Green.

## Full launch storyboard — 3.80 seconds maximum

### 1. Signal detection — 0–440 ms

- Absolute-black screen.
- A 3–4 px Signal Lime point fades in at center, performs one controlled luminance pulse, and emits
  one thin scan ring.
- No particles, lens flare or explosion.

### 2. Football intelligence — 440–1660 ms

One continuous filament leaves the point. Do not show three completed icons in sequence. Use
overlapping path windows so the viewer perceives a single thought changing state:

- 440–700 ms: a partial target/precision lock forms around the signal;
- 640–1060 ms: two or three minimal football-seam arcs emerge from that geometry, never a filled
  football badge;
- 980–1400 ms: the lower arc straightens into an ascending analytical trace;
- 1340–1660 ms: a second short reference trace appears, and the small vertical gap between model
  probability and offered line is selected by the moving signal head.

The moving lime head and constant stroke weight create continuity even when separate SVG paths and
masks are used for reliable Android rendering.

### 3. Compression and intentional silence — 1660–2020 ms

- 1660–1840 ms: every active geometry retracts into the original center point.
- 1840–2020 ms: 180 ms pause at very low intensity. It must read as anticipation, not a frozen app.

### 4. WinAlyze monogram — 2020–2840 ms

- The same point reignites and draws the proprietary W in one continuous motion.
- The final rising stroke resolves into the integrated arrow.
- At completion, 3–5 tiny data dashes trail the terminal for no more than 140 ms and disappear.
- No playful bounce. A mild terminal settle is allowed only if it remains critically damped.

### 5. Brand reveal — 2840–3500 ms

- 2840–3160 ms: wordmark fades and rises 6–8 px into place.
- 3060–3500 ms: payoff follows with a restrained opacity reveal and remains secondary.
- Final lockup is crisp, centered and visually quiet.

### 6. Route handoff — 3500–3800 ms

- Preferred transition: underlying resolved route is already mounted; the lockup lifts 8–12 px and
  reduces slightly while the black overlay crossfades away.
- This works for both `/auth/login` and the authenticated homepage without coupling the mark to one
  destination layout.
- Do not expose an intermediate homepage→login redirect or a white frame.

## Compact launch — nominal 1.45 seconds

- 0–160 ms: signal point and one restrained scan ring.
- 120–760 ms: direct W draw with integrated arrow; omit football and analysis sequence.
- 650–1040 ms: wordmark reveal.
- 1040–1450 ms: immediate coordinated crossfade to the already resolved route; no artificial
  loading hold is added after the sequence.

Use Compact after the versioned Full story has completed once. A versioned opening-story key—not
only the binary app version—can replay Full after a major identity update or future onboarding.

## Reduced motion — under 0.90 seconds

- Wait until the OS preference has resolved before selecting a timeline.
- No morph, path travel, spring, trail, haptic or luminance pulse.
- Final monogram fades in, wordmark follows, then a short crossfade reveals the route.
- Readiness still gates route exposure, but there is no arbitrary minimum delay.

## Motion language

- Confident ingress, soft arrest, coordinated overlap and one intentional micro-pause.
- Preferred curves: `cubic-bezier(.22,1,.36,1)` for decisive reveals,
  `cubic-bezier(.65,0,.35,1)` for path drawing, and `cubic-bezier(.4,0,.2,1)` for fades/exits.
- No bounce, elastic overshoot, gratuitous rotation, glitch, shake, sudden zoom or looping motion.
- Brightness variation must remain low-frequency and comfortable; no rapid flashes.

## Static Superdesign storyboard rules

Superdesign drafts should show the mobile launch as a sequence of keyframes on a single review
surface: signal, precision/football morph, analytic edge, compression, final monogram, wordmark and
route handoff. Each frame must use the same centered signal origin and make path continuity obvious.
The deliverable is a design/storyboard reference, not HTML UI to ship.

## Hard prohibitions

- No dollar/euro symbols, coins, banknotes, chips, slots, betting slips, confetti or trophies.
- No guaranteed-win language or profit implication.
- No unrelated particles or purely decorative data noise.
- No generic sequence of target icon → football icon → chart icon.
- No gradients, 3D, bevels, gaming neon, hero cards or dashboard mosaics.
