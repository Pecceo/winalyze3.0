# Refactor Summary — Player Statistics

**Stato:** Completato
**Data:** 2025-10-25
**Autore/i:** Engineering
**Branch:** `refactor/team-overview`
**PR:** TBD

---

## 1) Obiettivo

Allineare la tab "Statistiche" del giocatore ai pattern modulari del progetto (compare‑teams), migliorando manutenibilità, testabilità e osservabilità senza cambiare la UI.

---

## 2) Scope

- In scope: creazione modulo `src/modules/player/statistics` con components/hooks/services/constants/types; integrazione nella route `app/player/[id].tsx`; migrazione i18n; logging/analytics; feature flags; test e workflow CI modulo; rimozione componente legacy.
- Out of scope: estrazione wrapper lista condiviso in `src/shared/list` (rimandato), guard Zod sui parametri route (opzionale).

---

## 3) Contesto e Problema

Codice legacy accoppiato, assenza di convalida robusta dei payload, chiavi di cache non standard, bassa osservabilità.

---

## 4) Approccio

- Struttura modulo completa con barrel files e named exports.
- TanStack Query v5 con `queryKeys.ts` e caching coerente.
- Zod runtime nei servizi; tipi TS espliciti per compile‑time.
- Supabase via adapter core `getSupabaseClient`.
- Logger Sentry‑aware e analytics con eventi `Player.Statistics.*`.
- i18n e tokens UI; lista virtualizzata con fallback FlatList.
- Test unitari e screen thin in app/.

---

## 5) Cambiamenti principali

- Nuovo modulo `src/modules/player/statistics/*` (services, hooks, components, constants, types, screens, index).
- Route `app/player/[id].tsx` aggiornata a usare `PlayerStatisticsTabScreen`.
- Rimozione `app/player/components/StatisticsTab.tsx`.
- Aggiunti ADR, summary e TODO.

---

## 6) Impatti

**Funzionali:** invariati.
**Tecnici:** maggiore coesione e standardizzazione; validazione e logging.
**Performance:** migliore gestione liste con virtualizzazione; fallback sicuro.
**Team/Processo:** CI modulare, script NPM dedicati.

---

## 7) Rischi e Mitigazioni

- Rischio: rotture su dati non validi — Mitigazione: Zod + fallback [] e logging.
- Rischio: differenze UI minime — Mitigazione: tokens rispettano layout esistente.

---

## 8) Dipendenze e Assunzioni

- Supabase; TanStack Query; i18n; logger/analytics core.
- Assunzione: schema dati compatibile con adapter.

---

## 9) Verifica e Qualità

- Typecheck e lint modulo verdi.
- Test unitari: 10/10 passati.
- Manual QA su navigazione Player -> Statistiche.

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato.
- [x] Build/verifiche verdi (typecheck, lint, test modulo).
- [x] Documentazione aggiornata (ADR, Summary, TODO).

---

## 11) Piano di Rilascio

- Strategia: dietro flag; kill‑switch disponibile.

---

## 12) Aree/Files toccati

- `app/player/[id].tsx`
- `src/modules/player/statistics/**`
- `src/core/supabase/**`

---

## 13) Decisioni (mini‑ADR)

- Zod runtime + tipi TS espliciti; evitare z.infer a compile‑time per stabilità tooling.
- Import policy: niente import da `app/*` dentro `src/*`; usare adapter core.

---

## 14) Stato e Tracciamento

**Avanzamento:** 100%
**Prossimi step:**

- [ ] Wrapper lista condiviso in `src/shared/list` (opt.)
- [ ] Guard Zod parametri route (opt.)

---

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0016-player-statistics.md`
- TODO: `docs/TODO/TODO-0016-player-statistics.md`
- Refactor.md

---

## 16) Changelog sintetico

- 2025‑10‑25 — Creazione modulo, integrazione route, rimozione legacy, test/CI, docs.
