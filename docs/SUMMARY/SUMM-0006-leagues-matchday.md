# Refactor Summary — Leagues Matchday

Stato: Completato
Data: 2025-10-18
Autore/i: Team WinAlyze
Branch: `refactor/leagues-matchday`
PR: https://github.com/Pecceo/WinAlyze-2.0/pull/6

---

## 1) Obiettivo

Estrarre la tab “Giornata” in un modulo di dominio dedicato (`src/modules/leagues/matchday`), mantenendo UI/UX invariata e introducendo i pattern standard (Zod, TanStack Query, i18n, logger, analytics, feature flag, ESLint strict, test e CI modulare).

---

## 2) Scope

In scope:

- Thin route in `app/league/[id].tsx` che delega al modulo (dietro feature flag)
- Modulo `leagues/matchday`: services (Zod), hooks (TanStack Query), components, screen, tokens
- i18n keys, analytics, logger, feature flag `isLeaguesMatchdayEnabled()`
- ESLint strict per il modulo (type-aware via `tsconfig.module-leagues.json`)
- Test di base (hooks + UI) e workflow CI di modulo
- Documentazione (ADR aggiornato, summary)

Out of scope:

- Refactor degli altri tab di `app/league/[id].tsx` (restano legacy)

---

## 3) Contesto e Problema

La tab “Giornata” viveva dentro la route con logica/UI pesanti, molte inline styles e assenza di validazioni e test. Difficile da mantenere e riusare.

---

## 4) Approccio

- Creazione modulo di dominio `src/modules/leagues/matchday`
- Validazione runtime con Zod; fetching e caching con TanStack Query
- UI basata su theme centralizzato e costanti layout dedicate
- i18n per testi; analytics e logging centralizzati
- Feature flag con kill-switch e fallback env
- ESLint strict solo nel perimetro del modulo; CI di modulo
- Selezione automatica del round di default in base al tempo reale (prossimo fixture futuro), fallback al primo round

---

## 5) Cambiamenti principali

- Nuovi file: `components/MatchdayMatches.tsx`, `components/{LoadingState,ErrorView,EmptyState}.tsx`, `hooks/useMatchdayMatches.ts`, `services/{schemas,queries}.ts`, `screens/MatchdayScreen.tsx`, `constants/layout.ts`, `index.ts`
- Aggiunta `getNextFixtureRoundForLeague` + `useDefaultRound`
- Route `app/league/[id].tsx` aggiornata per delega su “Giornata”
- i18n aggiunte chiavi `leagues.matchday.*`
- ESLint boundaries aggiornate per includere `leagues`
- Workflow `module-leagues-matchday.yml` + script `test:leagues-matchday`

---

## 6) Impatti

Funzionali: invariati (UI/UX conservata, dietro flag) con migliore UX iniziale grazie al default round automatico
Tecnici: maggiore manutenibilità, separazione responsabilità, testabilità
Performance: invariata/migliorata (query e liste più pulite)

---

## 7) Rischi e Mitigazioni

- Rischio: dati non conformi da Supabase — Mitigazione: Zod schema + log e fallback vuoto
- Rischio: regressioni UI — Mitigazione: UI states dedicati e smoke test
- Rischio: necessità di disabilitare rapidamente — Mitigazione: kill-switch nel flag

---

## 8) Dipendenze e Assunzioni

Dipendenze: Supabase, expo-router, core logger/analytics/flags/i18n
Assunzioni: client Supabase inizializzato a runtime; round ordinabili numericamente; date fixtures coerenti ISO

---

## 9) Verifica e Qualità

- Test unitari/hooks e UI list (green)
- Typecheck del modulo (green)
- ESLint strict del modulo con `--max-warnings=0` (green)
- QA manuale base

Esito: OK

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato dietro flag
- [x] Build e verifiche verdi (typecheck, lint, test)
- [x] Documentazione aggiornata (ADR, summary)

---

## 11) Piano di Rilascio

Strategia: dietro feature flag (enable/disable rapido). OTA via EAS Update.

---

## 12) Aree/Files toccati

- `app/league/[id].tsx`
- `src/modules/leagues/matchday/**`
- `src/core/{i18n,analytics,flags}/index.ts`
- `.eslintrc.cjs`, `.github/workflows/module-leagues-matchday.yml`, `package.json`

---

## 13) Decisioni (mini‑ADR)

- Modulo di dominio dedicato per “Giornata” per isolare logica e UI
- i18n e tokens per rimuovere stringhe e colori hard-coded
- Flag con kill-switch per sicurezza in Alpha
- ESLint strict perimetro di modulo (type-aware)
- Default round risolto dal prossimo fixture futuro per coerenza UX legacy

---

## 14) Stato e Tracciamento

Avanzamento: 100%
Prossimi step:

- [ ] (Opzionale) Ampliare test error-branch hooks e LoadingState

---

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0006-leagues-matchday.md`
- PR: https://github.com/Pecceo/WinAlyze-2.0/pull/6
- Workflow: `.github/workflows/module-leagues-matchday.yml`

---

## 16) Changelog sintetico

- 2025‑10‑18 — Modulo creato, route delegata, flag, i18n, tests e CI green
- 2025‑10‑19 — Logica default-round automatica (hook + query)
