# REF-0007 — Leagues Standings — Summary

**Stato:** Completato  
**Data:** 2025-10-19  
**Autore/i:** Team WinAlyze  
**Branch:** `refactor/leagues-standings`  
**PR:** TBD

> Refactor del tab "Classifica" dei campionati, allineato al blueprint compare‑teams/matchday.

---

## 1) Obiettivo

Estrarre e standardizzare il modulo Standings migliorando manutenibilità, testabilità e osservabilità, mantenendo invariata la UX.

---

## 2) Scope

- In scope: routing sottile, modulo `src/modules/leagues/standings` con services/hooks/components/utils, flag, analytics, logger, i18n, tokens, test e CI di modulo.
- Out of scope: ottimizzazioni performance estreme (FlashList), rimozione warning Jest globali.

---

## 3) Contesto e Problema

Codice legacy accoppiato al route, assenza di validazione runtime dei dati e bassa osservabilità; difficoltà di test. Divergenza tipi ID (numerico vs string) dai dati Supabase.

---

## 4) Approccio

- Thin route + Zod per param validation.
- TanStack Query v5 con query keys centralizzati.
- Zod per validazione payload e `z.coerce.string()` per ID.
- i18n per etichette e stati.
- Logger centralizzato + analytics con eventi tipizzati.
- UI states standard e tokens.
- Test hook e UI con testIDs stabili.
- ESLint/TS scoped e workflow CI per path di modulo.

---

## 5) Cambiamenti principali

- `src/modules/leagues/standings` con:
  - components: StandingsTable, ViewModeToggle, LoadingState, EmptyState, ErrorView
  - hooks: useStandings
  - services: schemas (con coerce ID), queries, queryKeys
  - utils: formDots, formatters
  - index.ts (barrel)
- `app/league/[id].tsx`: validazione Zod dei parametri.
- `src/core/supabase`: logging centralizzato e cleanup timer.
- Script npm e workflow CI modulare.

---

## 6) Impatti

- Funzionali: nessun impatto UX intenzionale; stati di caricamento/errore più chiari.
- Tecnici: maggiore manutenibilità e coerenza con altri moduli.
- Performance: invariata; pronta per ottimizzazioni future.

---

## 7) Rischi e Mitigazioni

- Divergenza tipi ID dai dati: mitigato con `z.coerce.string()`.
- Rumore analytics: previsto affinamento proprietà (locale/platform) in follow‑up.

---

## 8) Dipendenze e Assunzioni

- Supabase (fixtures/standings, join teams)
- i18n/logger/analytics core
- TanStack Query v5, Zod

---

## 9) Verifica e Qualità

- Code review
- Test manuali su Expo Go
- Test automatici: unit (hook) + UI (tabella, sort, row press)
- Esito: OK

---

## 10) Criteri di Accettazione

- [x] UX invariata
- [x] Build e verifiche verdi
- [x] Documentazione aggiornata (ADR, Summary, TODO)
- [x] Feature flag integrato e testato

---

## 11) Aree/Files toccati

- `src/modules/leagues/standings/**`
- `app/league/[id].tsx`
- `src/core/supabase/**`
- `docs/**`

---

## 12) Decisioni (mini‑ADR)

- Coercizione ID numerici → stringa via Zod per resilienza dati.
- Standardizzare testIDs e accessibilità minima (role="button").

---

## 13) Stato e Tracciamento

**Avanzamento:** 100%  
**Prossimi step:**

- [ ] Valutare FlashList su leghe con molte squadre
- [ ] Ampliare proprietà analytics (locale/platform)
- [ ] Uniformare componenti Empty/Disabled condivisi

---

## 14) Link e Riferimenti

- ADR: `docs/ADR/ADR-0007-leagues-standings.md`
- TODO Extra: `docs/TODO/TODO-0007-leagues-standings.md`

---

## 15) Changelog sintetico

- 2025‑10‑18 — Creazione modulo e integrazione blueprint
- 2025‑10‑19 — Fix dati reali (coercizione ID), aggiunta UI tests, aggiornamento docs
