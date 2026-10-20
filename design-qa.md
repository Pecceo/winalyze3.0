# APP-01 design QA

## Source and captures

- Approved source: `C:\winalyze\assets\images\WinAlyze_APP01_Asset_Grafici_v1\mockup_originale_APPROVATO_riferimento.png`
- Mobile login: `C:\winalyze\artifacts\design-qa\app-01\login-393x852.png`
- Mobile registration, top: `C:\winalyze\artifacts\design-qa\app-01\register-top-393x852.png`
- Mobile registration, bottom: `C:\winalyze\artifacts\design-qa\app-01\register-bottom-393x852.png`
- Mobile forgot password: `C:\winalyze\artifacts\design-qa\app-01\forgot-password-393x852.png`
- Mobile check email: `C:\winalyze\artifacts\design-qa\app-01\check-email-393x852.png`
- Compact phone: `C:\winalyze\artifacts\design-qa\app-01\forgot-password-320x700.png`
- Tablet: `C:\winalyze\artifacts\design-qa\app-01\forgot-password-768x1024.png`
- Android physical login: `C:\winalyze\artifacts\design-qa\app-01\android-login.png`
- Android physical registration: `C:\winalyze\artifacts\design-qa\app-01\android-register.png`
- Android physical login after scroll: `C:\winalyze\artifacts\design-qa\app-01\android-login-scroll.png`

## Render conditions

- Renderer: Expo Web development build, Chromium through the in-app browser; Android debug APK connected to Metro for the physical-device check.
- Viewports: 393x852, 320x700 and 768x1024; browser device scale factor was not overridden.
- States inspected: login, single-scroll registration (upper and lower sections), forgot password, invalid email, check-email/reset, compact phone and tablet width.
- Native state: Android debug APK 1.0.3 was installed on the connected Samsung SM-A105FN and the login plus registration surfaces were inspected after loading the Metro bundle. iOS physical rendering was not available from this Windows host.

## Iteration history

1. Initial comparison found that forgot-password started too low and omitted the envelope focal element from the approved mockup.
2. Added a lightweight neon mail illustration and top-aligned that flow, then recaptured it at mobile size.
3. Found that form content could grow excessively wide on tablet/web; constrained the shared Auth body to 520 px and verified 768x1024.
4. Verified compact-phone scrolling at 320x700 and the complete single-screen registration flow by capturing its upper and lower scroll positions.

## Findings

- Resolved P1, layout/imagery: forgot-password now includes the envelope focal point and follows the mockup's upper-to-lower hierarchy.
- Resolved P2, responsiveness: shared Auth content is centered and width-constrained on wide viewports without changing the mobile layout.
- Resolved P2, input surface: `AuthTextField` explicitly uses a transparent native input background.
- Residual, imagery: the authorized local stadium wallpaper is intentionally similar but not pixel-identical to the stadium/crop in the approved mockup, as documented by the supplied asset pack.
- Residual, web-only capture: Chromium password-manager autofill paints populated inputs with its own light background. This is not the native iOS/Android `TextInput` rendering targeted by the mockup.
- Residual, conditional state: biometric login is shown only when biometrics are available, enabled, and a restorable session exists; that conditional native state was not available in the web capture.
- No remaining actionable P0/P1/P2 issue was observed in the browser-rendered APP-01 surfaces.

## Final result

The browser-rendered comparison passes for the inspected states and viewports. Android physical-device verification also passes for the loaded login and registration surfaces; iOS physical rendering remains unverified from this Windows host.

final result: passed-with-ios-pending

---

# APP-26 design QA

## Source and captures

- Approved source: `C:\winalyze\provvisoria\WinAlyze_APP-26_Mockup_Dark_Casa_Trasferta_v1_0.png`
- Approved popup source: `C:\winalyze\provvisoria\688cbbd9-d936-48e0-99f0-df5f4eb75e03.png` (947×1676 px)
- Final goal asset: `C:\winalyze\assets\images\ball-coordinates-goal-v3.png`
- Superseded goal assets: `C:\winalyze\assets\images\ball-coordinates-goal-v2.png`, `C:\winalyze\assets\images\ball-coordinates-goal.png`
- Android source comparison: `C:\winalyze\provvisoria\APP-26-design-qa\main-top.png`
- Earlier Android goal captures (superseded by the final asset): `C:\winalyze\provvisoria\APP-26-design-qa\modal-goal.png`, `C:\winalyze\provvisoria\APP-26-design-qa\milan-goal.png`
- Final Android real-post goal: `C:\winalyze\provvisoria\APP-26-design-qa\home-post-marker-visible.png`
- Final Android away-team comparison: `C:\winalyze\provvisoria\APP-26-design-qa\real-post-goal-away-final2.png`
- Final Android real-post popup: `C:\winalyze\provvisoria\APP-26-design-qa\real-post-popup-final.png`
- Final Android cluster/outlier pass: `C:\winalyze\provvisoria\APP-26-design-qa\cluster-polish-goal.png`
- Final Android expanded cluster: `C:\winalyze\provvisoria\APP-26-design-qa\cluster-polish-radial2.png`
- Final Android narrowed-goal pass: `C:\winalyze\provvisoria\APP-26-design-qa\goal-narrower-final.png`
- Earlier Android continuous-scene goal (superseded by v3): `C:\winalyze\provvisoria\APP-26-design-qa\goal-v2-physical.png`
- Earlier Android continuous-scene real-post popup (superseded by v3): `C:\winalyze\provvisoria\APP-26-design-qa\goal-v2-post-popup.png`
- Final Android compact-goal/marker pass: `C:\winalyze\provvisoria\APP-26-design-qa\goal-v3-final-main.png`
- Final Android proportional real-post popup: `C:\winalyze\provvisoria\APP-26-design-qa\goal-v3-final-popup.png`
- Popup restyle first pass: `C:\winalyze\provvisoria\APP-26-design-qa\popup-restyle-pass1.png`
- Popup restyle final Android capture: `C:\winalyze\provvisoria\APP-26-design-qa\popup-restyle-final.png` (720×1520 px)
- Popup restyle focused comparison: `C:\winalyze\provvisoria\APP-26-design-qa\popup-restyle-comparison-focus.png`
- Popup restyle full-screen comparison: `C:\winalyze\provvisoria\APP-26-design-qa\popup-restyle-comparison-full.png`
- Popup hierarchy final physical-device capture: `C:\winalyze\provvisoria\APP-26-design-qa\popup-hierarchy-preview.png`
- Popup hierarchy before/after comparison: `C:\winalyze\provvisoria\APP-26-design-qa\popup-hierarchy-before-after.png`

## Render conditions

- Renderer: native Android debug build 1.0.3 on the connected Samsung SM-A105FN, Metro over USB with `adb reverse`.
- Popup-restyle device geometry: physical 720×1520 px, physical density 280 dpi with Android density override 360 dpi; app content viewport 720×1358 px.
- Popup-hierarchy renderer: Expo Go on the same connected Samsung device over USB. A temporary public preview route was used solely to isolate the component from the unresolved native splash issue and was removed immediately after capture.
- Fixtures inspected: Sassuolo–AC Milan (`19713559`) for the original smoke report; FC Twente–FC Utrecht (`19714622`) for a real provider event classified as `post`.
- States inspected: xG summary, team filters, Campo/Porta filters, goal view for both teams, real left-post projection, the corresponding shot-detail popup, clustered shots, expanded radial layout and top/lateral outliers.

## Findings

- Resolved P1, goal realism: the code-drawn goal was replaced by a local photographic night-stadium goal asset, with a fixed frame independent of the selected team. The final user-selected v3 asset uses one continuous 4:3 photograph across the whole card: a compact centred goal, dark stands and ample real pitch/stadium above, beside and below the frame, with no artificial gutters.
- Resolved P1, surface treatment: the xG summary and inactive Campo/Porta controls use transparent backgrounds and the same outlined-chip language as the team filters.
- Resolved P1, modal content and proportion: the shot-detail modal includes the selected shot on a 4:3 mini goal. The former 0.56 height multiplier stretched the photograph to about 1.79:1; both main and modal views now use the native 4:3 ratio. The physical popup measured 567×429 px including its border, rather than the previous 567×319 px.
- Resolved P1, coordinate calibration: the provider lateral axis is reversed with `raw.draw.goal.x = 100 - goalmouthcoordinates_y`. The photographic frame is calibrated from 1,429 real `post` events: left-post median 44.70, right-post median 55.40 and crossbar median z=39.20. The implementation uses the symmetric 44.65/55.35 interval and z=39.20 continuously, without snapping based on outcome.
- Physical evidence: FC Twente shot at minute 6 (`Palo`, Daan Rots) renders with its marker centred on the left post in the main goal and again in the shot-detail mini goal. Switching to FC Utrecht preserves the same goal width and visual scale; only the markers change.
- Resolved P1, misleading clusters: the previous connected-component algorithm merged collisions transitively. In the real seven-shot example, adjacent markers collided but the full group spanned 54.6 dp (16.5% of the 330 dp plot width). Complete-link clustering with 2 dp collision padding now requires every pair in a group to overlap directly; the same data becomes four local groups, with no group larger than three shots.
- Resolved P1, marker scale and badge clipping: xG markers now use a compact 4–9 dp radius (8–18 dp diameter) instead of 7–15 dp, while an invisible 18 dp hit slop preserves touchability. The count badge is 16 dp, clamped inside the plot with a 4 dp margin and a background-coloured outline; the formerly clipped top badge remains fully visible.
- Resolved P1, outlier visibility and semantics: pixel measurement of the v3 photograph places the post centres at 25.7141%/74.1540%, the crossbar at 43.3702% and the ground line at 68.9208% of the 1448×1086 image. On a 330 dp plot this leaves about 85 dp of photographed lateral corridor per side plus substantial stadium above the crossbar. A radius-aware safe inset keeps extreme misses visible; even the largest lateral marker remains outside the nearest post instead of appearing inside the net with only its arrow outside. The provider projection is calibrated directly to the photographed frame, without image distortion or outcome-specific snapping.
- Physical evidence: on the FC Twente view, the former badge `7` is replaced by smaller local groups and individual shots. The real minute-6 `Palo` marker remains centred on the left post in both the final main view and the proportional popup.
- Resolved P1, popup surface: the flat elevated card is replaced by the approved dark-blue, nearly opaque satin-glass treatment. Four base tones, three restrained directional reflections, a cold non-uniform 1 dp border, an inner hairline and a soft platform shadow reproduce the reference without exposing readable page content through the modal.
- Resolved P1, popup hierarchy: the card width, corner geometry, backdrop, close control, text hierarchy, paired xG/xGOT cells and spacing were calibrated against the approved popup source. The statistic cells remain almost black with a subtle cold border; copy and Sora theme typography are unchanged.
- Resolved P1, popup information hierarchy: the shot outcome is no longer the modal title. The player is now the primary heading; team and minute form the supporting context; the unchanged outcome label and semantic colour move into a compact bordered badge on the metadata row. All previously visible information remains present, while the card becomes shorter and easier to scan.
- Functional invariant, popup: the existing `GoalView`, provider coordinates, marker projection, event selection, close behavior, test IDs and data formatting remain connected to the same contracts. The restyle does not change `projectToGoal`, Supabase, queries, filters or navigation.
- Automated evidence: 12 module suites and 46 tests pass, including fixed goal size, left/right shooter perspective, representative real post/crossbar projections, non-transitive clustering, the real seven-shot cluster regression, edge-safe badges/outliers and the guarantee that the largest lateral outlier stays outside the post.
- Residual startup defect: an earlier debug session recovered after a coordinate-request retry, but the current physical-device session loaded JavaScript and still failed to hide the native splash, eventually producing an ANR. Expo Go initially failed while Metro was bound only to IPv6 localhost; it loaded normally after Metro was restarted on all interfaces. The native splash/ANR is separate from the popup restyle and remains unresolved.
- Residual verification limit: the final popup was visually verified on the connected Android device. No iOS simulator or physical iPhone render was available from this Windows host; the implementation uses cross-platform React Native and `expo-linear-gradient` primitives, but iOS pixel parity is not claimed.

## Popup restyle iteration history

1. Verified branch, HEAD, dirty working tree and the runtime import path before editing. The local uncommitted popup already contained the installed photographic goal and selected-shot marker, so there was no old-code discrepancy blocking the visual-only intervention.
2. The first Android comparison matched structure and rhythm but was too light and flat, with an excessively bright border.
3. Darkened the surface, reduced and localized the border light, tightened corner radii and added restrained satin reflections. A subsequent comparison showed that background logos remained too legible, so opacity was raised to 98.5–99.4% while preserving the glass cues.
4. Compared source and implementation together in focused and full-screen evidence. No remaining actionable P0/P1/P2 visual issue was observed for the inspected Android state (Daan Rots, 6′, `Palo`).
5. After visual approval of the material treatment, reorganized the same content so the player—not the outcome—anchors the card. Physical-device inspection confirmed that the compact outcome badge fits the metadata row without truncation, preserves the close target and improves the overall balance. No remaining actionable P0/P1/P2 hierarchy issue was observed.

## Final result

passed
