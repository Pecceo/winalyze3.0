# Refactor Summary — Match PreMatch Compare

**Stato:** Completato  
**Data:** 2025-11-01  
**Autore/i:** WinAlyze Engineering  
**Branch:** `refactor/match-prematch-compare`  
**PR:** TBD

---

## 1) Obiettivo

Modularizzare il confronto pre-partita (PreMatch Compare) mantenendo UI/logic invariati e allineando il modulo agli standard del Handbook: orchestrazione con TanStack Query, validazione Zod, i18n, logging/analytics, tokens UI, ESLint strict, test e CI.

## 2) Scope

- In scope: `src/modules/match/upcoming/compare/**`, screen routing `app/`, setup test/lint/typecheck modulo, workflow CI dedicato.
- Out of scope: refactor di altri sotto-moduli match; convergenza chiavi dominio; E2E.

## 3) Contesto e Problema

Il legacy mescolava UI e logica con fetching non standard, nessuna validazione runtime e valori hard-coded. Difficile testare e manutenere.

## 4) Approccio

- Estrarre modulo in `src/modules/match/upcoming/compare` con schermi magri.
- Introdurre `useCompareStatsQuery` + chiavi locali e servizio `getCompareStats` con timeout, fallback `no-rows` e Zod.
- Centralizzare tokens UI; i18n per stringhe; logging e analytics minimi.
- Aggiungere test unit/UI e override ESLint/typecheck per il modulo.

## 5) Cambiamenti principali

- Servizi: fetch parallelo + timeout + fallback + validazione (`getCompareStats.ts`).
- Query: `useCompareStatsQuery` con chiavi locali (`services/queries.ts`, `services/queryKeys.ts`).
- Schemi: `schemas/teamStats.ts` (Zod) e default di sicurezza.
- Orchestratore: hook e screen aggiornati, import order e header comment.
- UI: componenti presentazionali con `UI_COLORS` e i18n.
- Test: 7 suite verdi (servizi, hook, componenti).
- CI: workflow dedicato presente.

## 6) Impatti

- **Funzionali:** invariati (parità UI/behavior).
- **Tecnici:** codice più modulare, testabile e tipizzato; orchestrazione standard.
- **Performance:** caching/staleTime conservative; nessuna regressione osservata.
- **Sicurezza/Compliance:** validazione runtime e logging centralizzato.

## 7) Rischi e Mitigazioni

- Regressioni comportamento: mitigato da test mirati e parità di UI/logic.
- Divergenza chiavi tra moduli: mitigato da ADR-0022; possibile convergenza futura.

## 8) Dipendenze e Assunzioni

- Supabase (timeout 10s, `no-rows` per nessuna riga), TanStack Query v5, Zod, i18n, logger centralizzato.
- Node 20.x, Expo SDK corrente.

## 9) Verifica e Qualità

- Codice recensito, test unit/UI (7 suite) PASS.
- Typecheck modulo PASS; lint modulo PASS.
- Esito: OK.

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato
- [x] Build/typecheck/lint/test del modulo verdi
- [x] Documentazione aggiornata (ADR + SUMMARY + TODO)

## 11) Piano di Rilascio

Big-bang sul modulo (nessun impatto UI). Flag kill-switch disponibile a livello piattaforma se necessario.

## 12) Aree/Files toccati

- `src/modules/match/upcoming/compare/**`
- `.github/workflows/ci-match-upcoming-compare.yml`

## 13) Decisioni (mini‑ADR)

- Chiavi TanStack Query locali al modulo per ridurre coupling; file di dominio mantenuto come opzione futura.

## 14) Stato e Tracciamento

**Avanzamento:** 100%  
**Prossimi step:**

- [x] (Opzionale) usare direttamente l’hook Query nello Screen semplificando l’orchestratore
- [x] (Opzionale) shared folders per match/upcoming/completed

## 15) Link e Riferimenti

- **ADR:** `docs/ADR/ADR-0022-match-prematch-compare.md`
- **TODO:** `docs/TODO/TODO-0022-match-prematch-compare.md`

## 16) Changelog sintetico

- 2025-11-01 — Creazione modulo standardizzato con Query/Zod/analytics/logger/i18n/tokens/tests
- 2025-12-14 — Kill-switch guard sullo screen, query hook usato direttamente, filtri validati, sanitizzazione TeamStats e scaffold shared match/upcoming/completed
