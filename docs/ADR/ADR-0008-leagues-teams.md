# ADR-0008 — Leagues/Teams: estrazione modulo, Query v5, Zod e flags

**Stato:** Accettata
**Data:** 2025-10-19
**Autore/i:** Team
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0008-leagues-teams.md`

---

## 1) Contesto

La tab "Squadre" nel dominio `leagues` era implementata inline (`app/league/components/TeamsTab.tsx`) con logica di fetching/stato/UI mescolata, stili inline e nessuna validazione.

---

## 2) Decisione

- Estrarre un modulo dedicato `src/modules/leagues/teams` con screens, hooks, services, constants e barrel.
- Usare TanStack Query v5 per caching/invalidation, Zod per validazione runtime, i18n per copy e logger/analytics wrappers.
- Introdurre feature flag `isLeaguesTeamsEnabled()` e kill-switch via `EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON`.
- Abilitare ESLint strict per il modulo con regole RN e `no-explicit-any` a error.

---

## 3) Motivazioni

- Coerenza con moduli esistenti (compare-teams, standings, matchday).
- Migliore testabilità e separazione tra route (thin) e logica di dominio.
- Qualità: niente inline styles, copy localizzata, logging/analytics standard.

---

## 4) Alternative considerate

| Alternativa                       | Pro                | Contro                               | Motivo esclusione                   |
| --------------------------------- | ------------------ | ------------------------------------ | ----------------------------------- |
| Mantenere TeamsTab inline         | Nessuna migrazione | Debito tecnico, scarsa testabilità   | Non conforme allo standard modulare |
| Refactor parziale senza Zod/Query | Meno lavoro        | Validazione assente, caching manuale | Non allineato allo stack progetto   |

---

## 5) Impatti

- **Tecnici:** struttura modulare, scripts e CI per modulo; riduzione codice legacy.
- **Organizzativi:** confini chiari facilitano review; checklist dedicata.
- **Sul codice:** nuovi file per servizi/hooks/componenti; rimozione `TeamsTab.tsx`.
- **Sul processo / CI / QA:** lint/typecheck/test per modulo; workflow `ci-leagues-teams.yml`.

---

## 6) Conseguenze a lungo termine

- Facilità di estendere con filtri/paginazione; possibile estrazione tokens comuni.
- Integrazione futura PostHog per flags remoti e analytics avanzati.

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                         |
| --------------- | ----------- | ---------------------------- |
| Analisi         | ✅ Completa |                              |
| Implementazione | ✅ Completa | Modulo creato e integrato    |
| Test            | ✅ Completa | Hook, UI e smoke flag on/off |
| Rollout         | ✅ Completa | Legacy rimosso               |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0008-leagues-teams.md`
- **Extra TODO:** `docs/TODO/TODO-0008-leagues-teams.md`

---

## 9) Revisione e note finali

Allineato agli standard del repository; nessuna modifica a `docs/Refactor.md`.

---

## 10) Storico versioni

| Data       | Autore | Modifica             |
| ---------- | ------ | -------------------- |
| 2025-10-18 | Team   | Creazione            |
| 2025-10-19 | Team   | Aggiornamento finale |
