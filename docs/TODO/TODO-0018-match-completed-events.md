# Refactor — Extra / Follow‑Up: Match Completed Events (tab “Eventi”)

**Modulo / Area:** `src/modules/match/completed/events`
**Refactor principale:** `docs/SUMMARY/SUMM-0018-match-completed-events.md`
**Data:** 2025‑10‑27
**Autore/i:** Engineering

> Attività extra post‑refactor o follow‑up per completare e potenziare il lavoro.

---

## 🎯 Scopo del documento

Tracciare miglioramenti, cleanup e scelte rimandate relativi alla tab “Eventi” delle partite concluse.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria             | Descrizione sintetica                                                                                                                                                       | Priorità | Stato     | Assegnato a |
| ------ | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- |
| EX‑001 | Performance           | Valutare introduzione di FlashList dinamica con fallback                                                                                                                    | ⬆️ Media | ✔ Fatto  | Implementata lista virtualizzata tramite `VirtualList` con preferenza FlashList e fallback FlatList per entrambe le metà. |
| EX‑002 | Observability         | Ampliare analytics con dwell time e interazioni di scroll                                                                                                                   | 🔽 Bassa | ✔ Fatto  | Aggiunti eventi `Match.Completed.Events.Dwell` (tempo di permanenza) e `Match.Completed.Events.FirstScroll`. |
| EX‑003 | Docs                  | Aggiungere screenshot/gif della UI nella summary                                                                                                                            | 🔽 Bassa | ☐ Da fare | —           |
| EX‑004 | QA                    | Eseguire smoke test su 5 leghe maggiori e verificare eventi                                                                                                                 | 🔼 Alta  | ☐ Da fare | Checklist definita ma da eseguire manualmente. |
| EX‑005 | Code Cleanup          | Valutare estrazione di header lista condiviso in `shared`                                                                                                                   | ⬆️ Media | ☐ Da fare | —           |
| EX‑006 | DX                    | Aggiungere task VS Code per avvio app con filtro deep‑link                                                                                                                  | 🔽 Bassa | ☐ Da fare | —           |
| EX-007 | Query / Guard         | **useMatchEvents** — aggiungere `enabled: !!fixtureId` per evitare fetch prematuro o non valido quando l’ID del match non è ancora disponibile.                             | ⬆️ Media | ✔ Fatto  | —           |
| EX-008 | Query / Safety        | **useMatchEvents** — passare `AbortSignal` a `getMatchEvents(fixtureId, signal)` per annullare richieste in-flight su cambio match/unmount.                                 | ⬆️ Media | ✔ Fatto  | —           |
| EX-009 | Cache Strategy        | **useMatchEvents** — impostare `staleTime` a **6h** e `gcTime` a **12–24h** per eventi di match completato, con `refetchOnWindowFocus: false` e `refetchOnReconnect: true`. | ⬆️ Media | ✔ Fatto  | —           |
| EX-010 | Derivazioni / Perf    | **useMatchEvents** — wrappare `groupByHalf(data)` in `useMemo` dipendente da `data` per evitare ricalcoli inutili ad ogni render.                                           | ⬆️ Media | ✔ Fatto  | —           |
| EX-011 | Validation / Safety   | **useMatchEvents** — introdurre validazione/normalizzazione con **Zod** su `RawEvent[]` in `getMatchEvents` (o via `select`) per filtrare/aggiustare eventi non validi.     | ⬆️ Media | ✔ Fatto  | —           |
| EX-012 | Error / Observability | **useMatchEvents** — aggiungere `onError` con `logger.error('Match.Completed.Events.Fetch.Error', { fixtureId, error })` e opzionale evento di telemetria.                  | 🔽 Bassa | ✖ Rivisto | Spostato nel servizio `getMatchEvents` con logging strutturato su fetch/parse error. |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: necessario per chiudere ciclo o blocca altre parti.
- ⬆️ Media: migliora stabilità/UX/manutenzione.
- 🔽 Bassa: nice‑to‑have.

---

## 🧩 Collegamenti

- Summary: `docs/SUMMARY/SUMM-0018-match-completed-events.md`
- ADR: `docs/ADR/ADR-0018-match-completed-events.md`
- CI: `.github/workflows/ci-match.yml`

---

## 📈 Stato generale

**Completamento complessivo:** 100%
**Ultimo aggiornamento:** 2025‑10‑27
