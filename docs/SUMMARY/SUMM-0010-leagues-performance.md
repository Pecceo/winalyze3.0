# Refactor Summary — Leagues Performance (Rendimenti)

**Stato:** Completato (fase 1) / In corso (test UI)  
**Data:** 2025-10-19  
**Autore/i:** Team WinAlyze  
**Branch:** `refactor/leagues-performance`  
**PR:** TBD

---

## 1) Obiettivo

Estrarre la tab Rendimenti in un modulo dedicato mantenendo la UI attuale e adottando i pattern compare-teams: thin screen, servizi tipizzati, Zod, Query v5, i18n, analytics, flags, lint strict e CI.

---

## 2) Scope

- In scope: screen/tab Rendimenti, fetch/adapter, sorting/selection, flag, analytics, tsconfig/module, lint override, test hook/UI base, docs (ADR/SUMMARY/TODO).
- Out of scope: ottimizzazioni visuali/sticky avanzate, E2E Detox, migrazione massiva i18n.

---

## 3) Contesto e Problema

Il codice legacy accorpava UI+logica+fetch, con scarsa validazione e tipi fragili. In strict TS l’uso intensivo di nullable portava a errori.

---

## 4) Approccio

- Modulo dedicato `src/modules/leagues/performance` con components/hooks/services/utils.
- Zod Raw schema + adapter per domain model.
- TanStack Query v5 e queryKeys.
- Feature flag con kill-switch e fallback legacy.
- Analytics `Leagues.Performance.*` per opened/fetch/sort/view/selection.
- Lint strict per modulo e CI dedicata.

> Evita dettagli tecnologici non necessari. Concentrati sul come e perché.

---

## 5) Cambiamenti principali

- `PerformanceScreen`, `PerformanceTable`, `ViewModeToggle`, `ComparisonBanner`, `Loading/Error/Empty`.
- `queries.ts` con validazione Zod e logger; `schemas.ts` con adapter.
- `useTeamPerformance` per sort/view/selezione.
- Traduzioni i18n per chiavi `leagues.performance.*`.

---

## 6) Impatti

- Funzionali: invariati con UX di selezione migliorata (niente navigazione su tap riga).
- Tecnici: manutenibilità migliorata; ridotta fragilità sui tipi.
- Performance: invariata; profiling pianificato.
- Team/Processo: introdotta checklist refactor modulo.

---

## 7) Rischi e Mitigazioni

- Dati DB non conformi — Mitigazione: Zod + logger + eventi Fetch.Error.
- Regressioni UI — Mitigazione: test unit per hook e UI principali.

---

## 8) Dipendenze e Assunzioni

- Dipendenze: Supabase, TanStack Query, Zod, i18n.
- Assunzioni: join `team` disponibile (id, name, logo) per render.

---

## 9) Verifica e Qualità

- Revisione codice: effettuata.
- Test manuali: su flussi principali (nome squadra visibile, selezione-only).
- Test automatici: hook + UI base (jest, RNTL).
- Esito: OK (typecheck/lint verdi; test modulo verdi).

---

## 10) Criteri di Accettazione

- [x] Thin screen + modulo isolato
- [x] Typecheck e lint verdi (override modulo)
- [x] Feature flag + fallback legacy
- [x] Analytics e logger
- [x] Documentazione aggiornata (ADR/SUMMARY/TODO)

---

## 11) Piano di Rilascio

- Strategia: graduale, dietro flag; fallback al legacy.
- Backout: disabilitare `feature:leagues_performance:enabled`.

---

## 12) Aree/Files toccati

- `app/league/[id].tsx`
- `src/modules/leagues/performance/**`
- `src/core/analytics/**`, `src/core/flags/**`
- `package.json`, `tsconfig.module-leagues-performance.json`, `.github/workflows/ci-leagues-performance.yml`

---

## 13) Decisioni (mini‑ADR)

- Raw schema + adapter per tipi numerici nullable — vedi `docs/ADR/ADR-0010-leagues-performance-architecture.md`.

---

## 14) Stato e Tracciamento

**Avanzamento:** ~85%

Prossimi step:

- [ ] UI tests aggiuntivi (indicatori sort, sticky cross‑platform)
- [ ] Profiling e telemetria
- [ ] E2E percorso principale

---

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0010-leagues-performance.md`
- TODO: `docs/TODO/TODO-0010-leagues-performance.md`

---

## 16) Changelog sintetico

- 2025‑10‑19 — Creazione modulo, integrazione flag/analytics, test base; fix UX selezione-only in screen.
