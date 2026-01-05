# REF-0008 — Leagues/Teams Summary

**Stato:** Completato
**Data:** 2025-10-19
**Autore/i:** Team
**Branch:** `refactor/leagues-teams`
**PR:** TBD

---

## 1) Obiettivo

Estrarre la tab "Squadre" in un modulo dedicato allineato ai pattern di compare-teams, con qualità (lint/typecheck/test), i18n, logging/analytics e feature flag.

---

## 2) Scope

- Estrazione della tab "Squadre" (dominio leagues) in modulo dedicato `src/modules/leagues/teams`.
- Pattern: Zod, TanStack Query, i18n, logger, analytics, feature flags, ESLint strict, tsconfig modulare.

---

## 3) Contesto e Problema

Implementazione legacy inline (`TeamsTab.tsx`) con logica UI+data mescolata, stili inline, no validazione, test limitati.

---

## 4) Approccio

- Schermo thin in `app/league/[id].tsx` che delega a `TeamsScreen`.
- Servizi tipizzati con Zod + Query v5 e key factory.
- Feature flag e kill-switch lato client.
- i18n per copy, logger/analytics standard.
- ESLint strict per perimetro modulo, tsconfig modulare.

---

## 5) Cambiamenti principali

- Modulo: screens (TeamsScreen), components (TeamList, LoadingState, EmptyState, ErrorView), hooks (useTeams), services (schemas, queries, queryKeys), constants (tokens), barrel.
- Route thin: `app/league/[id].tsx` ora usa `TeamsScreen` con guard `isLeaguesTeamsEnabled()`.
- Flags: helper `isLeaguesTeamsEnabled()` in `src/core/flags` con kill-switch via env JSON.
- i18n: chiavi `leagues.teams.*` per loading/empty/disabled.
- Qualità: override ESLint e `tsconfig.module-leagues-teams.json`.
- Test: hook (`useTeams`), UI (`TeamList`) e smoke (`TeamsScreen` flag on/off).
- CI: workflow `ci-leagues-teams.yml` e scripts npm dedicati.

---

## 6) Impatti

- Funzionali: nessun cambiamento UX visibile.
- Tecnici: migliore manutenibilità; legacy rimosso.

---

## 7) Stato legacy

- `app/league/components/TeamsTab.tsx` rimosso definitivamente.

---

## 8) Link e Riferimenti

- **ADR:** `docs/ADR/ADR-0008-leagues-teams.md`
- **TODO extra:** `docs/TODO/TODO-0008-leagues-teams.md`
