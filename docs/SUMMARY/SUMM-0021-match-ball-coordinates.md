# Refactor Summary — Match Completed / Ball Coordinates

**Stato:** Completato
**Data:** 2025-11-01
**Autore/i:** Engineering
**Branch:** `refactor/match-completed-ball-coordinates`
**PR:** TBD

---

## 1) Obiettivo

Introdurre il tab “Ball Coordinates” per le partite concluse, allineando il modulo agli standard di progetto: struttura a moduli, fetching con TanStack Query, validazione Zod, logger/analytics/feature flags, i18n e UI con tokens; mantenendo invariata la UI/UX attesa.

## 2) Scope

- In scope:
  - Modulo `src/modules/match/completed/ball-coordinates` (services, hooks, components, screen, constants, types, utils, barrel).
  - Integrazione route in `app/match/[id].tsx` (sostituzione componente legacy con screen del modulo).
  - Aggiornamento CI (`.github/workflows/ci-match.yml`) per includere il nuovo percorso.
  - Test: unit (utils), integrazione leggera (hooks) e smoke test della screen.
- Out of scope:
  - Refactor degli inline styles e “thin-ification” di `app/match/[id].tsx` (trattato da refactor dedicato).

## 3) Contesto e Problema

La visualizzazione delle coordinate dei tiri non era strutturata secondo il nuovo blueprint modulare, mancava validazione, logging/analytics coerenti e feature flag. Occorreva un modulo isolato, tipizzato e testabile con gestione robusta di empty/error/table missing.

## 4) Approccio

- Service con probe tabella mancante (`relation-missing`), timeout e validazione Zod.
- Hooks dedicati per orchestrazione dati e gestione modal.
- Componenti presentazionali puri con tokens e i18n.
- Screen “thin” nel modulo, collegata dalla route.
- Eventi analytics e guardia feature flag.
- Test mirati e CI aggiornata.

## 5) Cambiamenti principali

- Nuovo modulo: `src/modules/match/completed/ball-coordinates/**` con named exports e barrel.
- Service `getBallCoordinates`, `schemas.ts`, `queryKeys.ts`.
- Hooks: `useBallCoordinates`, `useShotDetails`.
- Componenti: `TeamFilterChips`, `ShotField`, `ShotLegend`, `ShotNavigator`, `ShotDetailsModal`, `EmptyState`, `ErrorView`, `LoadingState`.
- Screen: `MatchBallCoordinatesTabScreen` (guardia feature flag, stati caricamento/errore/empty/tableMissing).
- UI tokens specifici del modulo (`constants/ui.ts`).
- i18n: chiavi `match.ballCoordinates.*` e uso etichette home/away esistenti.
- Analytics: eventi del modulo nel core analytics.
- Route: wiring in `app/match/[id].tsx` al posto del legacy.
- CI: esteso `.github/workflows/ci-match.yml` per lint/test sul nuovo percorso.
- Test: unit utils, integrazione hooks, smoke screen.
- ADR: `docs/ADR/ADR-0021-match-ball-coordinates.md` inserita.

## 6) Impatti

- Funzionali: nuovo tab coerente con gli altri tab “match completed”, con filtro e dettagli tiro.
- Tecnici: maggiore manutenibilità, testabilità e allineamento a standard.
- Performance: invariata; sorting e mapping sono O(n) su dataset modesti.
- Sicurezza/Compliance: invariata.

## 7) Rischi e Mitigazioni

- Tabella assente/permessi: gestita con probe Supabase e stato “tableMissing”.
- Dati parziali o valori null: validazione Zod e fallback nel rendering.
- Regressioni UI: componenti presentazionali, test smoke e uso tokens riducono rischi.

## 8) Dipendenze e Assunzioni

- Supabase (events/ballcoordinates), TanStack Query v5, i18n, logger/analytics, feature flags.
- Assunzione: dataset con time/coords coerenti; alcune etichette i18n già presenti (home/away).

## 9) Verifica e Qualità

- Test automatici: unit utils, integrazione hooks, smoke screen — tutti verdi.
- Lint e Typecheck modulare: verdi.
- Verifica manuale base (stati Loading/Error/Empty/TableMissing) durante sviluppo.
- Esito: OK.

## 10) Criteri di Accettazione

- [x] Comportamento esterno coerente (filtro, selezione, dettagli, stati).
- [x] Build/verifiche verdi (lint, typecheck, test).
- [x] Documentazione aggiornata (ADR + Summary + TODO).
- [x] CI aggiornata per percorso modulo.

## 11) Piano di Rilascio (opzionale)

- Strategia: dietro feature flag con kill-switch; rollout regolare.
- Backout: disabilitazione via flag; revert PR se necessario.

## 12) Aree/Files toccati

- `src/modules/match/completed/ball-coordinates/**`
- `app/match/[id].tsx`
- `.github/workflows/ci-match.yml`
- `src/core/analytics/**`, `src/core/flags/**`, `src/core/i18n/**`

## 13) Decisioni (mini‑ADR)

- Screen modulare con guardia flag — Motivo: coerenza e controllo rollout — Alternative: integrare direttamente nella route (scartata per manutenibilità).
- Timeout e probe di tabella — Motivo: resilienza — Alternative: fallire duramente (scartata per UX).

## 14) Stato e Tracciamento

**Avanzamento:** 100%
**Prossimi step:** vedi TODO collegato.

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0021-match-ball-coordinates.md`
- CI: `.github/workflows/ci-match.yml`

## 16) Changelog sintetico

- 2025‑11‑01 — Implementazione modulo + test + wiring route + CI

## 17) Appendice

- N/A
