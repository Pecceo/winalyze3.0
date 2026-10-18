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
