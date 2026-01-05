# REF-0009 Leagues Statistics — Summary

**Stato:** Completato
**Data:** 2025-10-19
**Autore/i:** Engineering Team
**Branch:** `refactor/leagues-statistics`
**PR:** TBD

---

## 1) Obiettivo

Uniformare la tab “Statistiche” delle leghe ai pattern di compare-teams, migliorando manutenibilità, testabilità e osservabilità senza cambiare la UI percepita.

---

## 2) Scope

**In scope:** estrazione modulo `src/modules/leagues/statistics`, Zod validation, TanStack Query, i18n, analytics, feature flag, ESLint scoped, test, CI modulare.

**Out of scope:** redesign UI, refactor cross-modulo, regole boundaries globali.

---

## 3) Contesto e Problema

Implementazione monolitica con UI+query+stili inline e assenza di validazione/telemetria.

---

## 4) Approccio

- Estrarre struttura a modulo con components/hooks/services/constants/utils.
- Validare dati con Zod e tipi espliciti.
- Un’unica query orchestrata con Promise.all per categorie.
- Standardizzare Loading/Empty/Error e i18n.
- Analytics granulari e feature flag di kill-switch.
- ESLint strict nel perimetro + test unit/UI e CI dedicata.

---

## 5) Cambiamenti principali

- Riorganizzazione in `src/modules/leagues/statistics/**`.
- Hooks: `useLeagueStatistics`, `useCategoryModal`.
- Services: `queries.ts`, `schemas.ts`, `queryKeys.ts`.
- UI: `StatisticsScreen`, `CategorySection`, `PlayerRow`, `StatisticsModal`, `LoadingState/EmptyState/ErrorView`.
- i18n: chiavi `leagues.statistics.*`.
- Analytics: eventi `Leagues.Statistics.*`.
- Feature flag: `isLeaguesStatisticsEnabled()`.
- ESLint scoped override + script e workflow CI.

---

## 6) Impatti

- Funzionali: invariati (UI/UX per utenti finali coerente).
- Tecnici: migliori responsabilità, testabilità e qualità.
- Performance: invariata o migliore grazie a orchestrazione singola query.
- Team/Processo: pattern replicabile per altre tab.

---

## 7) Rischi e Mitigazioni

- Divergenza pattern: mitigato con ADR e summary.
- Dati inconsistenti: mitigato con Zod e log/analytics su errori/empty.

---

## 8) Dipendenze e Assunzioni

- Supabase per dati; TanStack Query per caching; i18n, logger, analytics già presenti in core.

---

## 9) Verifica e Qualità

- Test unit e UI su hooks e componenti principali.
- Lint/typecheck verdi; Jest con `--detectOpenHandles`.
- Test manuali: apertura tab, modal Top 20, navigazione player.

**Esito:** OK

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato.
- [x] Build e verifiche verdi (typecheck, lint, test).
- [x] Documentazione aggiornata (ADR, summary, TODO extra).

---

## 11) Aree/Files toccati

- `app/league/components/StatisticsTab.tsx`
- `src/modules/leagues/statistics/**`
- `src/core/{analytics,i18n,flags}/index.ts`
- `.eslintrc.cjs` (override per modulo)
- `package.json` (script) e `.github/workflows/ci-leagues-statistics.yml`

---

## 12) Prossimi step (facoltativi)

- Snapshot UI e asserzioni callback navigazione.
- Valutare eslint-plugin-boundaries a livello repo.
- Estrarre `formatPlayerName` in `src/shared/utils`.

---

## 13) Decisioni (mini‑ADR)

- Standardizzare stati di caricamento con componenti `LoadingState/EmptyState/ErrorView` — Motivo: coerenza UX e testabilità — Alternative: gestione inline per screen (scartata per duplicazione).
- Unica query orchestrata con Promise.all — Motivo: semplificazione e minori re-render — Alternative: più query con dipendenze (scartata per complessità e overfetch).

---

## 14) Stato e Tracciamento

**Avanzamento:** 100%

**Prossimi step (facoltativi):**

- [ ] Snapshot UI
- [ ] Boundaries rules globali
- [ ] Spostare `formatPlayerName` in shared

---

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0009-leagues-statistics.md`
- TODO Extra: `docs/TODO/TODO-0009-leagues-statistics.md`

---

## 16) Changelog sintetico

- 2025‑10‑19 — Prima versione completata del refactor statistics.

---

## 17) Appendice

- Verifica visuale: centratura avatar corretta (`LazyImage`).
