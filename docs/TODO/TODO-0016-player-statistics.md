# Refactor — Extra / Follow‑Up

**Modulo / Area:** Player Statistics
**Refactor principale:** `docs/SUMMARY/SUMM-0016-player-statistics.md`
**Data:** 2025‑10‑25
**Autore/i:** Engineering

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                                                      | Priorità | Stato    | Assegnato a |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------- | -------- | ----------- |
| EX‑001 | Testing             | Eliminare warning di act() nei test hook usando act/waitFor o QueryClient custom                                                           | ⬆️ Media | ✅ Fatto | Copilot     |
| EX‑002 | Architettura        | Valutare wrapper lista condiviso in `src/shared/list`                                                                                      | 🔽 Bassa | ✅ Fatto | Copilot     |
| EX‑003 | DX                  | Documentare policy import (no `app/*` in `src/*`) nelle guidelines                                                                         | 🔼 Alta  | ✅ Fatto | Copilot     |
| EX‑004 | Qualità             | Aggiungere guard Zod opzionale per parametri route `app/player/[id].tsx`                                                                   | 🔽 Bassa | ✅ Fatto | Copilot     |
| EX-005 | Query / Guard       | **usePlayerStatistics** — aggiungere `enabled: !!playerId` per evitare fetch prematuro se l’ID non è ancora disponibile.                   | ⬆️ Media | ✅ Fatto | Copilot     |
| EX-006 | Query / UX          | **usePlayerStatistics** — impostare `refetchOnWindowFocus: false` e `refetchOnReconnect: true` per prevenire flicker al rientro in app.    | ⬆️ Media | ✅ Fatto | Copilot     |
| EX-007 | Query / Safety      | **usePlayerStatistics** — passare `AbortSignal` a `getPlayerStats({ playerId, filter, per90, signal })` per annullare richieste in-flight. | ⬆️ Media | ✅ Fatto | Copilot     |
| EX-008 | Data Shape / Select | **usePlayerStatistics** — usare `select` per normalizzare o ordinare i dati (`PlayerStatsRow`) prima del rendering.                        | ⬆️ Media | ✅ Fatto | Copilot     |
| EX-009 | Analytics / Hygiene | **usePlayerStatistics** — spostare logica `track()` in `onSuccess/onError` per separare fetch e telemetria.                                | ⬆️ Media | ✅ Fatto | Copilot     |
| EX-010 | Validation / Safety | **usePlayerStatistics** — aggiungere validazione runtime con `Zod` sul payload `PlayerStatsRow` (fail-soft con log chiaro).                | ⬆️ Media | ✅ Fatto | Copilot     |
| EX-011 | Cache Strategy      | **usePlayerStatistics** — aumentare `staleTime` a **6 ore** e `gcTime` a 24h dato il basso tasso di aggiornamento (solo post-partita).     | ⬆️ Media | ✅ Fatto | Copilot     |
| EX-012 | Performance / React | **usePlayerStatistics** — rendere stabili le azioni (`setFilter`, `togglePer90`) con `useCallback` per evitare re-render non necessari.    | 🔽 Bassa | ✅ Fatto | Copilot     |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: necessario per chiudere il ciclo del refactor o blocca altre parti.
- ⬆️ Media: migliora stabilità, UX o manutenzione ma non blocca.
- 🔽 Bassa: nice‑to‑have, può essere pianificato in seguito.

---

## 🧩 Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0016-player-statistics.md`
- **ADR:** `docs/ADR/ADR-0016-player-statistics.md`
