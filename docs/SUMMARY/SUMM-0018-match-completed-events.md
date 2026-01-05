# Refactor Summary — Match Completed Events (tab “Eventi”)

**Stato:** Completato
**Data:** 2025-10-27
**Autore/i:** Engineering
**Branch:** `refactor/match-completed-events`
**PR:** TBD

---

## 1) Obiettivo

Estrarre e standardizzare la tab “Eventi” delle partite concluse in un modulo dedicato, allineandola ai pattern del progetto (compare‑teams) per migliorare manutenibilità, testabilità e osservabilità, senza modifiche funzionali per l’utente.

---

## 2) Scope

- In scope: nuovo modulo `src/modules/match/completed/events` (components, hooks, services, utils, constants, types, screens, index); validazione Zod; TanStack Query v5; logger/analytics; feature flag; tokens UI; integrazione route `app/match/[id].tsx`; scripts NPM, tasks VS Code e workflow CI modulo; test unitari.
- Out of scope: migrazione completa a FlashList fissa (manteniamo fallback su SectionList/FlatList).

---

## 3) Contesto e Problema

Implementazione legacy in route con accoppiamento UI/dati e scarsa validazione; assenza di tracciamenti coerenti e chiavi di cache locali; difficile da testare.

---

## 4) Approccio

- Modulo completo con barrel e named exports; import policy con alias `@/`.
- Servizio `getMatchEvents` con timeout e cleanup, validazione Zod con `safeParse`, logging centralizzato.
- TanStack Query v5 con `queryKeys.ts` e hook `useMatchEvents` che fornisce sezioni per tempi.
- UI: SectionList, header per primo/secondo tempo, riga VAR, own‑goal flip, EventIcon condivisa via adapter, tokens per spacing/radius/color.
- Feature flag e analytics `Match.Completed.Events.*` (Opened/Rendered/Error/Disabled) + i18n.
- TSConfig modulare e lint import/order; test su utils/servizi/hook/componenti; CI dedicata; VS Code tasks.

---

## 5) Cambiamenti principali

- Aggiunta cartella `src/modules/match/completed/events/**` con components, hooks, services, utils, constants, types, screens, index.
- Route `app/match/[id].tsx` aggiornata per usare `MatchEventsTabScreen`.
- Condivisione `EventIcon` in `src/shared/components` e adapter nel modulo.
- Script NPM: `typecheck:match-events`, `lint:match-events`, `test:match-events` e tasks VS Code.
- Workflow CI `.github/workflows/ci-match.yml` per il modulo.

---

## 6) Impatti

**Funzionali:** invariati per l’utente finale.
**Tecnici:** aumento coesione e standardizzazione; validazione robusta; logging/analytics consistenti; cleanup timer in fetch.
**Performance:** invariata; pronto per futura ottimizzazione con FlashList dinamica.
**Team/Processo:** pipeline modulare; più rapido feedback locale (tasks) e in CI.

---

## 7) Rischi e Mitigazioni

- Dati non conformi — Mitigazione: Zod + fallback `[]` e logger.error.
- Regressioni UI — Mitigazione: uso di tokens e componenti condivisi.

---

## 8) Dipendenze e Assunzioni

- Supabase tramite adapter core; TanStack Query v5; Zod; i18n; logger/analytics core.
- Assunzione: schema eventi compatibile con joins richieste.

---

## 9) Verifica e Qualità

- Typecheck/lint/tests modulo: verdi (6 suite, 17 test).
- Esecuzione locale via tasks VS Code + script NPM.

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato e route aggiornata.
- [x] Build/verifiche verdi: typecheck, lint e test modulo.
- [x] Documentazione ADR/Summary/TODO creata.

---

## 11) Piano di Rilascio

- Strategia: dietro feature flag (`isMatchCompletedEventsEnabled`).

---

## 12) Aree/Files toccati

- `src/modules/match/completed/events/**`
- `app/match/[id].tsx`
- `.github/workflows/ci-match.yml`
- `.vscode/tasks.json`

---

## 13) Decisioni (mini‑ADR)

- Validazione runtime obbligatoria su payload esterni con Zod; fallback sicuro.
- EventIcon centralizzata in shared; adapter nel modulo per stabilizzare import.
- Query keys locali per module boundary.

---

## 14) Stato e Tracciamento

**Avanzamento:** 100%
**Prossimi step:**

- [ ] Valutare FlashList dinamica con fallback SectionList.
- [ ] Monitorare logs/analytics post‑rilascio.

---

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0018-match-completed-events.md`
- TODO: `docs/TODO/TODO-0018-match-completed-events.md`
- Refactor.md

---

## 16) Changelog sintetico

- 2025‑10‑27 — Creazione modulo, integrazione route, test/CI, tasks, docs.
