# Refactor Summary — Homepage / Account

**Stato:** Completato (v2.0)
**Data:** 2025-11-04
**Autore/i:** Team WinAlyze
**Branch:** `refactor/homepage-account`
**PR:** TBD

---

## 1) Obiettivo

Allineare la sezione Account agli standard progettuali: struttura modulare in `src/`, Supabase Auth al posto di Clerk, i18n centralizzato, feature flags (kill‑switch), quality gates (lint/type/test) e documentazione ADR.

Obiettivo v2.0: rifinitura funzionale (escluso refactor grafico) con humanizzazione errori i18n, uniformazione alias, miglioramenti a11y/UX (pending, haptics, toast), route fallback sicuro, coerenza TanStack Query v5 e stabilizzazione test.

---

## 2) Scope

- In scope: route sottile, modulo `src/modules/homepage/account/*`, provider Supabase Auth, i18n chiavi `account.*`, analytics wrapper, kill‑switch, lint strict per modulo, test unit/UI, ADR.
- Out of scope: backend reale per 2FA/backup codes, integrazione PostHog/flags remoti, E2E Detox.

Estensioni v2.0 incluse: mapping errori i18n humanized, uniformazione alias, miglioramenti a11y/UX delle modali e safe navigation fallback nella route.

---

## 3) Contesto e Problema

Pre‑refactor: codice legacy con Clerk e componenti non modulari in `app/homepage/account/*`; bassa coesione e assenza di i18n/flags.

---

## 4) Approccio

- Estrarre route sottile e migrare logica/UI in `src/modules/homepage/account`.
- Integrare `SupabaseAuthProvider` con SecureStore.
- Introdurre TanStack Query e Zod per dati e validazioni.
- Centralizzare COPY su i18n e tokens di stile.
- Aggiungere test e lint strict per il solo modulo.

---

## 5) Cambiamenti principali

- Riorganizzazione file/cartelle in modulo dedicato.
- Rimozione codice legacy Clerk e UI ridondanti.
- Introduzione componenti: `AccountMenu`, modali email/password/backup, stati `Loading/Empty/Error`.
- Kill‑switch `isAccountEnabled()` e analytics `Account.*`.
- ADR specifiche e summary.

### Cambiamenti v2.0

- Error handling: humanizzazione errori con chiavi i18n `errors.network`, `errors.session`, `errors.rateLimit`, `errors.generic` e utilizzo di `COPY` nel modulo.
- Query/Mutation: standardizzate su TanStack React Query v5; gestione errori nel `queryFn`; aggiunte mutation per logout/change email/change password.
- Modali: validazione Zod, stati pending, haptics, toast, miglioramenti a11y.
- Route thin: testi via `COPY`, label/hint a11y, fallback verso `/homepage/home` quando non è possibile tornare indietro.
- Alias: uniformati in tsconfig/babel; stubs React Query aggiornati per includere `useMutation` evitando falsi errori dell’editor.
- Test: aggiornati test UI/RTL per screen, modali e route guard; suite verde.

---

## 6) Impatti

- Funzionali: invariati (UI coerente), migliorata UX con stati standard e messaggi di errore più chiari.
- Tecnici: più manutenibile, tipizzato e testato; facile estendere.
- Performance: invariata.
- Sicurezza: base più solida (Supabase Auth + SecureStore).

---

## 7) Rischi e Mitigazioni

- Rischio: placeholder backup codes → Mitigazione: TODO dedicato e flag.
- Rischio: differenze i18n → Mitigazione: fallback `t(key, default)`.

---

## 8) Dipendenze e Assunzioni

- Dipendenze: Supabase JS, Expo SecureStore, TanStack Query, i18next.
- Assunzioni: nessuna migrazione DB necessaria per profilo base.

---

## 9) Verifica e Qualità

- Code review, test RTL unit/UI per screen e modali.
- Lint e typecheck modulari verdi.
- Esito: OK.

---

## 10) Criteri di Accettazione

- [x] Build/lint/type/test verdi.
- [x] Route sottile + kill‑switch.
- [x] i18n centralizzato.
- [x] ADR e summary aggiornati.
- [x] v2.0: errori humanizzati i18n, route fallback, modali con validazione/pending e feedback, alias uniformati, stubs corretti, test verdi.

---

## 11) Piano di Rilascio

- Strategia: graduale dietro flag `feature:account:*`.

---

## 12) Aree/Files toccati

- `app/homepage/account/index.tsx`
- `src/modules/homepage/account/**`
- `src/core/auth/SupabaseAuthProvider.tsx`
- `src/core/i18n/index.ts`
- `src/core/flags/**`
- Stubs per test/editor:
  - `src/modules/homepage/price/types/stubs/tanstack-react-query.d.ts`
  - stub legacy del modulo homepage/duels per compatibilità TanStack Query in test/editor

---

## 13) Decisioni (mini‑ADR)

- Sostituzione Clerk → Supabase Auth (motivazioni: integrazione nativa con backend, minore lock‑in).
- COPY → i18n con fallback.
- Strict lint per modulo per refactor incrementale.

---

## 14) Stato e Tracciamento

**Avanzamento:** 100% (v2.0)
**Prossimi step:** vedi TODO extra.

---

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0005-homepage-account.md`
- TODO extra: `docs/TODO/TODO-0005-homepage-account.md`

---

## 16) Changelog sintetico

- 2025‑11‑04 — v2.0: errori i18n humanized, alias uniformati, modali con Zod/pending/haptics/toast, route fallback, stubs React Query aggiornati, test verdi.
- 2025‑10‑16 — Completato refactor modulo Account.
