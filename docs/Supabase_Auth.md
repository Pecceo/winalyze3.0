# AUTH REBUILD (Supabase Auth) — WinAlyze
> Obiettivo: rifare da zero autenticazione "leggera" (email/password) con standard eccellente, architettura pulita, test e qualità pari agli altri moduli.

---

## 0) Scope e decisioni (fissiamo le regole)
- [ ] Auth provider: **Supabase Auth**
- [ ] Metodi: **Email + Password**
- [ ] Magic link: **NO (fase 2 opzionale)**
- [ ] Social login (Apple/Google): **NO (per ora)**
- [ ] Profilo utente: **minimo ma solido** (username, data nascita, nazionalità, piano, locale)
- [ ] Expo Router: `app/*` = route layer (thin wrapper), UI in `src/modules/*`, core logic in `src/core/*`.

---

## 1) Pulizia repo da Clerk (debt removal)
### 1.1 Rimuovere/isolamento codice Clerk lato app
- [ ] Cercare e rimuovere dipendenze Clerk dal codice (import/usage).
- [ ] Deprecare `app/_hooks/useClerkAuth.ts`:
  - [ ] rimuovere file
  - [ ] sostituire gli utilizzi con `src/core/auth/useAuth`
- [ ] Eliminare UI/feature Clerk-only:
  - [ ] Backup codes / verify password / ecc. se presenti in `homepage/account` (o renderle hidden via feature flag se vuoi transizione graduale)

### 1.2 Rimuovere edge functions Clerk
- [ ] Rimuovere cartelle: `supabase/functions/clerk-*`
- [ ] Verificare che non ci siano chiamate in app a tali endpoints.
- [ ] Se in supabase sono deployate funzioni Clerk: disabilitarle/archiviarle.

### 1.3 Pulizia config / env
- [ ] Eliminare env variables Clerk da `.env*`, `src/core/config/env.ts`, ecc.
- [ ] Verificare `package.json` per dipendenze Clerk e rimuoverle.
- [ ] Eseguire tests/lint per confermare che non esistono riferimenti residui.

---

## 2) Supabase Auth — Setup (backend/project settings)
> Nota: qui non inventiamo niente; segui le impostazioni Supabase del tuo progetto.

### 2.1 Email auth
- [ ] Abilitare Email/Password in Supabase Auth.
- [ ] Decidere se richiedere conferma email:
  - [ ] ON (consigliato)
- [ ] Configurare template email (branding minimo: nome app, tono, link chiaro).

### 2.2 Redirect / Deep link (solo per reset password)
- [ ] Definire redirect URL per reset password:
  - [ ] `winalyze://auth/reset-password` (schema custom)
  - [ ] eventuale fallback https (se usi universal links in futuro)
- [ ] Inserire redirect consentiti su Supabase (Redirect URLs / Additional Redirect URLs).

---

## 3) Core Auth layer (src/core/auth) — "enterprise-grade"
> Principio: `src/core/auth` non contiene UI e non conosce expo-router.

### 3.1 Struttura file
- [ ] Creare/aggiornare:
  - [ ] `src/core/auth/types.ts`
  - [ ] `src/core/auth/errors.ts`
  - [ ] `src/core/auth/service.ts`
  - [ ] `src/core/auth/useAuth.ts`
  - [ ] `src/core/auth/AuthGate.tsx` (opzionale ma consigliato)
  - [ ] `src/core/auth/storage.ts` (già presente: verificare sicurezza)
  - [ ] `src/core/auth/SupabaseAuthProvider.tsx` (già presente: rifinire)

### 3.2 API pubblica (contratto interno)
- [ ] Definire `AuthStatus` = `loading | authenticated | anonymous`
- [ ] Esporre `useAuth()` con:
  - [ ] `status`
  - [ ] `session`
  - [ ] `user`
  - [ ] `signIn(email, password)`
  - [ ] `signUp(email, password)`
  - [ ] `signOut()`
  - [ ] `resetPassword(email)` (invio email reset)
  - [ ] `updatePassword(newPassword)` (dopo deep link)
  - [ ] `resendConfirmationEmail(email)` (se supportato; o gestire fallback UX)
- [ ] Aggiungere mapping errori con codici stabili:
  - [ ] `INVALID_CREDENTIALS`
  - [ ] `EMAIL_NOT_CONFIRMED`
  - [ ] `WEAK_PASSWORD`
  - [ ] `EMAIL_ALREADY_IN_USE`
  - [ ] `NETWORK_ERROR`
  - [ ] `UNKNOWN`

### 3.3 Session persistence (sicurezza)
- [ ] Persistenza sessione su storage sicuro:
  - [ ] Expo SecureStore / Keychain / Keystore
- [ ] Verificare che non venga usato AsyncStorage per token.
- [ ] Gestire `onAuthStateChange` e aggiornare state in modo deterministico.
- [ ] Hard logout:
  - [ ] clear storage
  - [ ] reset query cache (se usi react-query)

### 3.4 Observability (logging/analytics)
- [ ] Logging su eventi auth (non sensibili):
  - [ ] login success/fail (senza email in chiaro nei log)
  - [ ] signup success/fail
  - [ ] logout
  - [ ] reset password request
- [ ] Integrare con `src/core/analytics` se coerente.

---

## 4) Auth UI module (src/modules/auth)
> Principio: stesso standard dei moduli esistenti: screens/components/hooks/i18n/tests.

### 4.1 Struttura
- [ ] Creare:
  - [ ] `src/modules/auth/screens/LoginScreen.tsx`
  - [ ] `src/modules/auth/screens/RegisterScreen.tsx`
  - [ ] `src/modules/auth/screens/ForgotPasswordScreen.tsx`
  - [ ] `src/modules/auth/screens/CheckEmailScreen.tsx` (post signup/reset)
  - [ ] `src/modules/auth/screens/ResetPasswordScreen.tsx` (nuova password dopo deep link)
  - [ ] `src/modules/auth/components/*` (layout, fields, button, error)
  - [ ] `src/modules/auth/hooks/useAuthForm.ts`
  - [ ] `src/modules/auth/services/schemas.ts` (zod validation)
  - [ ] `src/modules/auth/i18n/{it,en}.json + register.ts`
  - [ ] `src/modules/auth/constants/scope.ts`

### 4.2 UX requirements (qualità)
- [ ] Form con validazione UX-friendly:
  - [ ] email valida
  - [ ] password min length + messaggi chiari
- [ ] Loading state + disabled submit
- [ ] Error state coerente con `ErrorView` pattern già usato altrove
- [ ] Link tra screens:
  - [ ] Login → Register
  - [ ] Login → Forgot Password
  - [ ] Register → Login
- [ ] Success flow:
  - [ ] signup → CheckEmailScreen (con info + pulsante "Ho capito")
  - [ ] forgot password → CheckEmailScreen (con testo dedicato)
- [ ] ResetPasswordScreen:
  - [ ] new password + confirm password
  - [ ] submit → success → redirect in app

### 4.3 UI consistency
- [ ] Usare tokens/theme già esistenti.
- [ ] A11y:
  - [ ] label/accessibilityHint su input e bottoni principali
- [ ] No leak di info sensibili in UI/log.

---

## 5) Expo Router integration (app/auth/*) — thin wrappers
> Principio: `app/auth/*` importa screen da `src/modules/auth`.

- [ ] `app/auth/login.tsx` → `<LoginScreen />`
- [ ] `app/auth/register.tsx` → `<RegisterScreen />`
- [ ] `app/auth/forgot-password.tsx` → `<ForgotPasswordScreen />`
- [ ] `app/auth/check-email.tsx` → `<CheckEmailScreen />`
- [ ] `app/auth/reset-password.tsx` → `<ResetPasswordScreen />`

---

## 6) Route protection / AuthGate
> Obiettivo: redirect deterministico e testabile.

### 6.1 Implementazione guard
- [ ] In `app/_layout.tsx` wrappare app con `SupabaseAuthProvider`.
- [ ] Implementare `AuthGate` (consigliato):
  - [ ] se `status=loading` → `LoadingScreen`
  - [ ] se `anonymous` e route NON `/auth/*` → redirect a `/auth/login`
  - [ ] se `authenticated` e route È `/auth/*` → redirect a `/homepage`
- [ ] Coprire edge cases:
  - [ ] cold start
  - [ ] session expired / refresh
  - [ ] logout while on protected screen

### 6.2 Tests route guard
- [ ] Creare test simili a `route.guard.spec.tsx` per:
  - [ ] anonymous redirected to login
  - [ ] authenticated redirected away from auth routes
  - [ ] loading shows LoadingScreen

---

## 7) Deep linking (Reset password)
> Per email-only serve almeno per reset password.

- [ ] Configurare `app.json` / expo config:
  - [ ] scheme: `winalyze`
- [ ] Aggiungere linking config se necessario (expo-router gestisce, ma verificare)
- [ ] Test end-to-end manuale:
  - [ ] richiedo reset → ricevo email → apro link → app apre ResetPasswordScreen → cambio password → login funziona

---

## 8) Database (profilo minimo + RLS)
> Non priorità, ma impostiamo la base corretta.

### 8.1 Profiles table (minima)
- [ ] Verificare migrazioni esistenti `profiles` (vedo che hai create/remove varie):
  - [ ] decidere lo stato finale: teniamo `profiles` o no?
- [ ] Se la teniamo:
  - [ ] `profiles.id = auth.users.id` (uuid)
  - [ ] campi minimi: `id`, `username`, `birth_date`, `country_id`, `plan_id`, `locale`, `created_at`, `updated_at`
- [ ] Trigger:
  - [ ] on user created → upsert profile (se vuoi)
- [ ] RLS policies:
  - [ ] user può leggere/aggiornare solo il proprio profilo

### 8.2 Pulizia migrazioni
- [ ] Consolidare migrazioni confuse (create/remove) in uno stato chiaro.
- [ ] Documentare in un ADR: "Auth & Profiles approach".

---

## 9) Account screen (homepage/account) — allineamento con auth "leggera"
- [ ] Aggiornare `AccountScreen` e componenti:
  - [ ] logout via `useAuth().signOut()`
  - [ ] change password (se lo vuoi subito)
  - [ ] remove Clerk-only features (backup codes ecc.)
- [ ] Aggiornare tests di account per riflettere il nuovo provider.

---

## 10) Quality gates (lint, tests, CI)
- [ ] Lint + typecheck su tutta la codebase.
- [ ] Unit tests per:
  - [ ] error mapping
  - [ ] auth service wrapper (mock supabase)
  - [ ] screens (snapshot + behavior)
  - [ ] route guard
- [ ] (Opzionale) Detox flow:
  - [ ] login → homepage
  - [ ] logout → login
- [ ] Coverage: mantenere standard attuale.

---

## 11) Docs (come fai già nel repo)
- [ ] Scrivere ADR:
  - [ ] `docs/ADR/ADR-00XX-auth-supabase-email-only.md`
- [ ] Scrivere summary:
  - [ ] `docs/SUMMARY/SUMM-00XX-auth-module.md`
- [ ] TODO:
  - [ ] `docs/TODO/TODO-00XX-auth-module.md`

---

## 12) Cutover plan (evitare regressioni)
- [ ] Implementare core auth + UI auth in parallelo (senza rompere app).
- [ ] Attivare guard e routing solo quando auth è stabile.
- [ ] Rimuovere definitivamente residui Clerk dopo verifica completa.
- [ ] Test manuale finale (checklist):
  - [ ] signup
  - [ ] login
  - [ ] logout
  - [ ] forgot password
  - [ ] reset password via deep link
  - [ ] cold start: session restore
  - [ ] session expiry handling

---

## Fase 2 (opzionale, dopo stabilizzazione)
- [ ] Magic link (passwordless) — solo se serve ridurre frizione
- [ ] Social login (Google/Apple) — valutare solo con metriche reali
- [ ] Miglioramenti profilo utente (non prioritario)

---
✅ Done criteria:
- Auth email/password completa e robusta
- Route guard stabile
- Deep link reset password funzionante
- Zero riferimenti Clerk
- Tests + lint passano
- Docs aggiornati (ADR + Summary + TODO)
