# Refactor — Extra / Follow‑Up

**Modulo / Area:** Match Pre‑Match Officials  
**Refactor principale:** `docs/SUMMARY/SUMM-0024-match-prematch-officials.md`  
**Data:** 2025-11-02  
**Autore/i:** Team WinAlyze

> Attività extra post‑refactor e miglioramenti pianificati per il modulo Officials.

---

## 🎯 Scopo del documento

Raccogliere miglioramenti e cleanup successivi al rilascio del modulo, mantenendo traccia di priorità e stato.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria             | Descrizione sintetica                                                                                                                                                                        | Priorità | Stato     | Assegnato a |
| ------ | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- |
| EX‑001 | Theme                 | Estrarre colori e tipografia in tema centralizzato e rimuovere color literals legacy                                                                                                         | 🔼 Alta  | ☐ Da fare | —           |
| EX‑002 | Docs                  | Aggiungere diagramma flusso dati (servizi → hooks → UI)                                                                                                                                      | ⬆️ Media | ☐ Da fare | —           |
| EX‑003 | Lint Cleanup (app)    | Ridurre RN inline styles nelle schermate legacy non‑modulo                                                                                                                                   | 🔽 Bassa | ☐ Da fare | —           |
| EX‑004 | Analytics             | Estendere eventi funnel (engagement carte, % fallback, tempi risposta)                                                                                                                       | ⬆️ Media | ☑ Fatto   | —           |
| EX‑005 | Testing               | Aggiungere test UI mirati per edge cases (assenze massime, lineup parziali)                                                                                                                  | ⬆️ Media | ☑ Fatto   | —           |
| EX-006 | Async / Safety        | **useOfficialFormations** — gestire race condition tra match diversi usando guard su `matchId` o `AbortController`, evitando aggiornamenti di stato con dati relativi al match precedente.   | 🔼 Alta  | ☑ Fatto   | —           |
| EX-007 | Logic / Resilience    | **useOfficialFormations** — non far fallire l’intero flow se `fetchPlayerStatsForMatch` va in errore: loggare/trackare il problema ma mostrare comunque le formazioni senza rating.          | ⬆️ Media | ☑ Fatto   | —           |
| EX-008 | Data / Validation     | **useOfficialFormations** — rendere robusta la gestione di `formation_field`/`team_id` (via `parseRowCol` safe + log + skip record sporchi) per evitare posizioni/team non deterministici.   | ⬆️ Media | ☑ Fatto   | —           |
| EX-009 | Error / Observability | **useOfficialFormations** — arricchire il catch con `logger.error('Officials.Formations.Error', { matchId, error })` oltre al track per migliorare la diagnosi dei problemi runtime.         | ⬆️ Media | ☑ Fatto   | —           |
| EX-010 | UX / Ergonomics       | **useOfficialFormations** — esporre flag derivati (`hasData`, `isEmpty`) per permettere allo screen di gestire fallback e stati vuoti senza duplicare logica su `homePlayers`/`awayPlayers`. | 🔽 Bassa | ☑ Fatto   | —           |
| EX-011 | API / React           | **useOfficialFormations** — convertire `onPlayerPress` in `useCallback` con deps esplicite (`matchData.id`, `matchData.status`) per chiarezza e stabilità del riferimento funzione.          | 🔽 Bassa | ☑ Fatto   | —           |
| EX-012 | Architettura / Future | **useOfficialFormations** — valutare migrazione a TanStack Query (lineups + stats) con `enabled`, `select`, `onSuccess` per allineare il pattern agli altri hook orchestratori.              | 🔽 Bassa | ☑ Fatto   | —           |
| EX-013 | Async / Safety        | **usePlayerStatsModal** — gestire race/unmount: evitare `setState` dopo chiusura o cambio giocatore usando guard (requestId/AbortController) per ignorare risposte vecchie.                  | 🔼 Alta  | ☑ Fatto   | —           |
| EX-014 | Analytics / Hygiene   | **usePlayerStatsModal** — aggiungere `matchId` nelle deps di `onClose` (o usare ref) per tracciare `Closed` con l’ID corretto anche al cambio match.                                         | ⬆️ Media | ☑ Fatto   | —           |
| EX-015 | UX / Performance      | **usePlayerStatsModal** — introdurre mini cache in-memory per stats per `playerId` per evitare refetch ripetuti quando si riapre la modal sullo stesso giocatore.                            | 🔽 Bassa | ☑ Fatto   | —           |
| EX-016 | Data / Mapping        | **usePlayerStatsModal** — mappare esplicitamente la risposta di `fetchPlayerStatsForMatch` in `StatsView` (rating/goals/assist/minutes) anziché usare `stats[0]` grezzo.                     | ⬆️ Media | ☑ Fatto   | —           |
| EX-017 | Error / UX            | **usePlayerStatsModal** — separare messaggio utente da dettaglio tecnico: esporre errore user-friendly e loggare il `msg` completo solo via analytics/logger.                                | ⬆️ Media | ☑ Fatto   | —           |
| EX-018 | Domain / Guard        | **usePlayerStatsModal** — opzionalmente accettare flag `isFT` e ignorare `onOpen` se il match non è concluso, così da enforceare a livello di hook la regola “solo match FT”.                | 🔽 Bassa | ☑ Fatto   | —           |
| EX-019 | Query / Guard         | **useUnavailablePlayers** — evitare il fetch quando `matchId` è assente/null (`!matchId` → reset stato, niente chiamata/telemetria errore).                                                  | ⬆️ Media | ☑ Fatto   | —           |
| EX-020 | Async / Safety        | **useUnavailablePlayers** — mantenere guard `mounted` e valutare uso `AbortController` in `fetchUnavailablePlayers` per gestire cambio match/unmount senza race.                             | ⬆️ Media | ☑ Fatto   | —           |
| EX-021 | Error / Observability | **useUnavailablePlayers** — aggiungere `logger.error('Match.PreMatch.Officials.Unavailable.Fetch.Error', { matchId, message })` oltre al track per migliorare diagnosi.                      | ⬆️ Media | ☑ Fatto   | —           |
| EX-022 | Data / Validation     | **useUnavailablePlayers** — spostare la normalizzazione (schema Zod) in `fetchUnavailablePlayers` ed eliminare `as unknown as`, usando tipi strutturati `UnavailablePlayer`.                 | ⬆️ Media | ☑ Fatto   | —           |
| EX-023 | Data / Consistency    | **useUnavailablePlayers** — loggare `Unavailable.UnknownTeam` quando `team_id` non è mappabile su `homeId/awayId` per non perdere silenziosamente assenti fuori squadra.                     | 🔽 Bassa | ☑ Fatto   | —           |
| EX-024 | UX / Ergonomics       | **useUnavailablePlayers** — esporre flag derivati (`hasData`, `isEmpty`) per distinguere “nessun assente” da “loading/errore” senza duplicare logica nello screen.                           | 🔽 Bassa | ☑ Fatto   | —           |
| EX-025 | Architettura / Future | **useUnavailablePlayers** — valutare migrazione a TanStack Query (`queryKey`, `enabled`, `select`) per allineare pattern con gli altri hook del modulo Officials.                            | 🔽 Bassa | ☑ Fatto   | —           |

---

## 🧭 Criteri di Priorità

- 🔼 **Alta:** sblocca coerenza UX e manutenzione (tema centrale).
- ⬆️ **Media:** migliora osservabilità/qualità (docs, analytics, test).
- 🔽 **Bassa:** cleanup non bloccanti (inline styles legacy fuori modulo).

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note                                    |
| -------- | ---------------- | --------------------------------------- |
| EX‑001   | 2025-11-30       | Allineamento con passaggio tema globale |

---

## 🧩 Collegamenti

- **Refactor principale:** `docs/SUMMARY/SUMM-0024-match-prematch-officials.md`
- **ADR / Decisioni correlate:** `docs/ADR/ADR-0024-match-prematch-officials.md`

---

## 🪶 Note aggiuntive

- Le chiavi i18n del modulo sono locali; valutare consolidamento in shared translations post tema.
- Mantenere il flag attivo finché non completa EX‑001 (tema) e validazioni UX.

---

## 📈 Stato generale

**Completamento complessivo:** 90–95%  
**Ultimo aggiornamento:** 2025-12-14
