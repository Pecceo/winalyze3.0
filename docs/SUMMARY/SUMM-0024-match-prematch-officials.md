# Refactor Summary — Match Pre‑Match Officials

**Stato:** Completato  
**Data:** 2025-11-02  
**Autore/i:** Team WinAlyze  
**Branch:** `refactor/match-prematch-officials`  
**PR:** TBD

---

## 1) Obiettivo

Introdurre il modulo "Officials" nel pre‑match con architettura coerente ai moduli Compare‑Teams/Analysis: servizi con validazione runtime (Zod) e timeout, orchestrazione con hooks, componenti presentazionali, i18n locale, feature flags, logging e analytics tipizzate.

---

## 2) Scope

**In scope:**

- Servizi: lineups ufficiali/frequenti, player stats on‑demand, indisponibili; Zod + timeout 8s.
- Hooks: `useOfficialFormations`, `useUnavailablePlayers`, `usePlayerStatsModal`.
- Componenti: `OfficialFormationsCard`, `UnavailablePlayersCard`, `PlayerStatsModal`, `LoadingState`, `EmptyState`, `ErrorView`.
- i18n modulo e registrazione risorse.
- Analytics typed: `Match.PreMatch.Officials.*`.
- Barrel ed export schermata `OfficialsTabScreen`.

**Out of scope:**

- Tema centralizzato (rimandato a follow‑up).

---

## 3) Contesto e Problema

Mancava una sezione dedicata agli "Officials" nel pre‑match; l’implementazione doveva seguire i pattern consolidati: validazione runtime, hooks, UI presentazionale, i18n, osservabilità e rollout tramite flag.

---

## 4) Approccio

- Servizi tipizzati con Zod + `AbortController` (timeout 8s) e chiavi di cache (TanStack Query v5).
- Hooks per orchestrazione dati, fallback "frequent lineups" e split indisponibili (home/away).
- Componenti UI leggere, testabili e localizzate (i18n).
- Estensione analytics core con evento namespace dedicato; tracciamento Opened/Disabled/Rendered/Fetch._ e Player._.
- Flag modulo per abilitazione controllata; header/commenti sui file.

---

## 5) Cambiamenti principali

- Nuovo modulo `src/modules/match/upcoming/officials` completo di servizi/hooks/componenti.
- Schemi Zod per risposte Supabase (lineups, player stats, frequent, sidelined).
- Analytics typed estese in `src/core/analytics` e integrate in screen+hooks.
- Test unitari per hooks e servizi; smoke test componenti.
- i18n locale con registrazione risorse e chiavi nuove (titoli, vs, stati UI).
- Barrel `index.ts` ed export `OfficialsTabScreen` per routing/integrazione.

---

## 6) Impatti

**Funzionali:** compatibile; introduce una nuova tab pre‑match.  
**Tecnici:** maggiore robustezza e tracciabilità; codice più modulare.  
**Performance:** invariata/migliore grazie a cache e fetch protette da timeout.  
**Team/Processo:** pattern riusabili; miglior osservabilità tramite analytics typed.

---

## 7) Rischi e Mitigazioni

- **Rischio:** Eventi analytics incoerenti. — **Mitigazione:** namespace typed unico e test su side‑effects.
- **Rischio:** Risposte backend non conformi. — **Mitigazione:** Zod schemas + log errori + fallback.
- **Rischio:** UX tema non allineato. — **Mitigazione:** rinviato a refactor tema centralizzato con plan dedicato.

---

## 8) Dipendenze e Assunzioni

- Dipendenze: TanStack Query v5, i18next, Supabase adapter, Zod.
- Assunzioni: endpoint disponibili e stabili; feature flag configurabile.

---

## 9) Verifica e Qualità

- Code review e test manuali sui casi principali.
- Test automatici: hooks e servizi; smoke componenti.
- Typecheck di modulo dedicato; lint modulo.
- **Esito:** OK (build gates verdi sul modulo).

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno coerente e documentato.
- [x] Build/verifiche verdi (lint modulo, typecheck modulo, test).
- [x] Documentazione aggiornata (ADR, Summary, TODO).
- [x] Rollout dietro feature flag.

---

## 11) Piano di Rilascio (opzionale)

- Strategia: dietro flag + graduale.
- Passi: enable per audience limitata; monitoraggio analytics; estensione audience.
- Backout: disabilitare flag, rollback a comportamento precedente.

---

## 12) Aree/Files toccati

- `src/modules/match/upcoming/officials/**`
- `src/core/analytics/**`
- `src/core/i18n/**`

---

## 13) Decisioni (mini‑ADR)

- Adozione Zod + timeout 8s per tutti i servizi — Motivo: robustezza runtime.
- Analytics typed in core dedicate al modulo — Motivo: coerenza e affidabilità dati.
- Feature flag per modulo — Motivo: rollout sicuro.

---

## 14) Stato e Tracciamento

**Avanzamento:** 100%  
**Prossimi step:**

- [ ] Estrazione tema centralizzato.
- [ ] Cleanup warning RN inline styles (fuori scope modulo).

---

## 15) Link e Riferimenti

- **ADR:** `docs/ADR/ADR-0024-match-prematch-officials.md`
- **TODO:** `docs/TODO/TODO-0024-match-prematch-officials.md`

---

## 16) Changelog sintetico

- 2025‑11‑02 — Creazione modulo, test, analytics typed e documentazione.
